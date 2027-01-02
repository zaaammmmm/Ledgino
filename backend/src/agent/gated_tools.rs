//! Queues the 3 gated proposals in `pending_approvals` (PRD sections 6.3 group B and 6.5).
//!
//! Nothing here changes stock, claims a payment, or sends a message: the owner decides.
//! Arguments come from the model, so every ID and quantity is checked against PostgreSQL.

use std::collections::HashMap;

use serde::de::DeserializeOwned;
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use sqlx::{FromRow, Postgres, Transaction};
use uuid::Uuid;

use super::gemini::FunctionCall;
use super::read_tools::PENDING_QTY_SQL;

const MAX_TEXT_CHARS: usize = 1_000;

/// Latest `verify_bank_mutation` result for a chat in this run.
#[derive(Clone, Debug, PartialEq)]
pub struct PaymentCheck {
    pub status: String,
    pub mutation_id: Option<Uuid>,
}

#[derive(Debug)]
pub enum ProposeError {
    /// The proposal breaks a rule. The text goes back to the model so it can fix it.
    Rejected(String),
    Database(sqlx::Error),
}

impl From<sqlx::Error> for ProposeError {
    fn from(err: sqlx::Error) -> Self {
        Self::Database(err)
    }
}

fn reject<T>(message: impl Into<String>) -> Result<T, ProposeError> {
    Err(ProposeError::Rejected(message.into()))
}

#[derive(Deserialize, Serialize)]
struct AllocateArgs {
    chat_id: Uuid,
    matched_mutation_id: Uuid,
    target_stock_id: Uuid,
    allocated_qty: i32,
    #[serde(default)]
    kitchen_note: String,
    draft_reply_message: String,
    #[serde(skip_serializing)]
    reasoning: String,
}

#[derive(Deserialize, Serialize)]
struct OfferArgs {
    chat_id: Uuid,
    matched_mutation_id: Uuid,
    /// Only used to check that the requested slot is really full; not part of the payload.
    #[serde(skip_serializing)]
    requested_stock_id: Uuid,
    fallback_stock_id: Uuid,
    offered_qty: i32,
    #[serde(default)]
    offered_slot: String,
    draft_offer_message: String,
    #[serde(skip_serializing)]
    reasoning: String,
}

#[derive(Clone, Copy, Debug, Deserialize, Serialize, PartialEq)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
enum AnomalyCategory {
    UnverifiedMutation,
    AmountDiscrepancy,
    DuplicateClaim,
    SuspectedTampering,
}

#[derive(Deserialize, Serialize)]
struct HoldArgs {
    chat_id: Uuid,
    anomaly_category: AnomalyCategory,
    claimed_amount_idr: i64,
    discrepancy_evidence: String,
    draft_hold_reply: String,
    #[serde(skip_serializing)]
    reasoning: String,
}

/// A validated row, ready for `pending_approvals`.
struct Proposal {
    chat_id: Uuid,
    mutation_id: Option<Uuid>,
    stock_id: Option<Uuid>,
    risk_level: &'static str,
    payload: Value,
    reasoning: String,
}

/// Validates one gated call and queues it. Returns the new approval id. The caller commits `tx`,
/// so all proposals of one turn share it. A rejected call has written nothing.
///
/// `reserved` holds, per stock, the boxes of offers refused earlier in the same turn because the
/// requested slot had room. Those boxes are spoken for, so a later chat may still need its offer.
pub async fn propose(
    tx: &mut Transaction<'_, Postgres>,
    owner_email: &str,
    run_id: Uuid,
    call: &FunctionCall,
    check: Option<&PaymentCheck>,
    reserved: &mut HashMap<Uuid, i32>,
) -> Result<Uuid, ProposeError> {
    let proposal = match call.name.as_str() {
        "propose_confirm_and_allocate" => {
            let mut args: AllocateArgs = parse(&call.args)?;
            args.kitchen_note = clip(&args.kitchen_note);
            args.draft_reply_message = required("draft_reply_message", &args.draft_reply_message)?;
            check_medium(
                tx,
                owner_email,
                args.chat_id,
                args.matched_mutation_id,
                args.target_stock_id,
                args.allocated_qty,
                check,
            )
            .await?;
            Proposal {
                chat_id: args.chat_id,
                mutation_id: Some(args.matched_mutation_id),
                stock_id: Some(args.target_stock_id),
                risk_level: "MEDIUM",
                reasoning: required("reasoning", &args.reasoning)?,
                payload: json!(args),
            }
        }
        "propose_reschedule_offer" => {
            let mut args: OfferArgs = parse(&call.args)?;
            args.draft_offer_message = required("draft_offer_message", &args.draft_offer_message)?;
            // The slot shown to the owner comes from the stock row, not from the model.
            args.offered_slot = check_medium(
                tx,
                owner_email,
                args.chat_id,
                args.matched_mutation_id,
                args.fallback_stock_id,
                args.offered_qty,
                check,
            )
            .await?;
            check_requested_slot_is_full(
                tx,
                owner_email,
                args.requested_stock_id,
                args.fallback_stock_id,
                args.offered_qty,
                reserved,
            )
            .await?;
            Proposal {
                chat_id: args.chat_id,
                mutation_id: Some(args.matched_mutation_id),
                stock_id: Some(args.fallback_stock_id),
                risk_level: "MEDIUM",
                reasoning: required("reasoning", &args.reasoning)?,
                payload: json!(args),
            }
        }
        "propose_fraud_hold_and_report" => {
            let mut args: HoldArgs = parse(&call.args)?;
            if args.claimed_amount_idr < 0 {
                return reject("claimed_amount_idr tidak boleh negatif.");
            }
            args.anomaly_category = hold_category(args.anomaly_category, check)?;
            args.discrepancy_evidence =
                required("discrepancy_evidence", &args.discrepancy_evidence)?;
            args.draft_hold_reply = required("draft_hold_reply", &args.draft_hold_reply)?;
            Proposal {
                chat_id: args.chat_id,
                // Evidence for the PDF bundle; approving a hold never claims the payment.
                mutation_id: check.and_then(|c| c.mutation_id),
                stock_id: None,
                risk_level: "HIGH",
                reasoning: required("reasoning", &args.reasoning)?,
                payload: json!(args),
            }
        }
        other => return reject(format!("Tool {other} tidak dikenal.")),
    };
    insert(tx, owner_email, run_id, &call.name, proposal).await
}

fn parse<T: DeserializeOwned>(args: &Value) -> Result<T, ProposeError> {
    serde_json::from_value(args.clone())
        .map_err(|err| ProposeError::Rejected(format!("Argumen tool tidak valid: {err}")))
}

fn clip(text: &str) -> String {
    text.trim().chars().take(MAX_TEXT_CHARS).collect()
}

fn required(field: &str, text: &str) -> Result<String, ProposeError> {
    let text = clip(text);
    if text.is_empty() {
        return reject(format!("{field} wajib diisi."));
    }
    Ok(text)
}

/// The bank lookup decides the category, not the model.
fn hold_category(
    proposed: AnomalyCategory,
    check: Option<&PaymentCheck>,
) -> Result<AnomalyCategory, ProposeError> {
    let Some(check) = check else {
        return reject(
            "Pembayaran chat ini belum dicek. Panggil verify_bank_mutation dulu. Kalau nominalnya \
             tidak terbaca, pakai jumlah box dikali harga satuan.",
        );
    };
    match check.status.as_str() {
        "UNVERIFIED_MUTATION" => Ok(AnomalyCategory::UnverifiedMutation),
        "AMOUNT_DISCREPANCY" => Ok(AnomalyCategory::AmountDiscrepancy),
        "DUPLICATE_CLAIM" => Ok(AnomalyCategory::DuplicateClaim),
        // Paid, but less than the order costs, or the receipt image looks altered.
        "VERIFIED"
            if !matches!(
                proposed,
                AnomalyCategory::AmountDiscrepancy | AnomalyCategory::SuspectedTampering
            ) =>
        {
            reject("Pembayaran chat ini VERIFIED, jadi kategori penahanan ini tidak sesuai.")
        }
        _ => Ok(proposed),
    }
}

/// The payment and the stock of one proposal, read together to save a round trip.
#[derive(FromRow)]
struct MediumCheck {
    amount_idr: Option<i64>,
    po_slot: Option<String>,
    unit_price_idr: Option<i64>,
    available: Option<i32>,
}

/// Rules shared by both stock-using proposals. Returns the slot of the chosen stock.
async fn check_medium(
    tx: &mut Transaction<'_, Postgres>,
    owner_email: &str,
    chat_id: Uuid,
    mutation_id: Uuid,
    stock_id: Uuid,
    qty: i32,
    check: Option<&PaymentCheck>,
) -> Result<String, ProposeError> {
    if qty <= 0 {
        return reject("Jumlah box wajib lebih dari 0.");
    }
    match check {
        None => return reject("Pembayaran chat ini belum dicek. Panggil verify_bank_mutation dulu."),
        Some(check) if check.status != "VERIFIED" => {
            return reject(format!(
                "Pembayaran chat ini {}, bukan VERIFIED. Pakai propose_fraud_hold_and_report.",
                check.status
            ))
        }
        Some(check) if check.mutation_id != Some(mutation_id) => {
            return reject("matched_mutation_id tidak sama dengan hasil verify_bank_mutation chat ini.")
        }
        Some(_) => {}
    }

    // The payment is still free: not claimed, and not already proposed for another chat.
    let found: MediumCheck = sqlx::query_as(&format!(
        "SELECT (SELECT m.amount_idr FROM bank_mutations m
                 WHERE m.id = $1 AND m.owner_email = $3
                   AND (m.claimed_by_chat_id IS NULL OR m.claimed_by_chat_id = $2)
                   AND NOT EXISTS (SELECT 1 FROM pending_approvals p
                                   WHERE p.owner_email = $3
                                     AND p.matched_mutation_id = m.id AND p.chat_id <> $2
                                     AND p.approval_status = 'PENDING' AND p.risk_level = 'MEDIUM')
                ) AS amount_idr,
                s.po_slot, s.unit_price_idr,
                s.quota_total - s.quota_allocated - {PENDING_QTY_SQL} AS available
         FROM (SELECT 1) one
         LEFT JOIN kitchen_stocks s ON s.id = $4 AND s.owner_email = $3"
    ))
    .persistent(false)
    .bind(mutation_id)
    .bind(chat_id)
    .bind(owner_email)
    .bind(stock_id)
    .fetch_one(&mut **tx)
    .await?;
    let Some(amount) = found.amount_idr else {
        return reject("Mutasi bank ini sudah dipakai chat lain.");
    };
    let (Some(slot), Some(price), Some(available)) =
        (found.po_slot, found.unit_price_idr, found.available)
    else {
        return reject("ID stok tidak ditemukan. Pakai stock_id dari hasil tool.");
    };
    if qty > available {
        return reject(format!(
            "Stok tidak cukup: tersisa {} box untuk diusulkan, diminta {qty} box.",
            available.max(0)
        ));
    }
    let cost = price * i64::from(qty);
    if amount < cost {
        return reject(format!(
            "Uang masuk Rp{amount} kurang dari harga {qty} box, yaitu Rp{cost}."
        ));
    }
    Ok(slot)
}

/// A replacement is only offered when the order no longer fits where the customer asked.
async fn check_requested_slot_is_full(
    tx: &mut Transaction<'_, Postgres>,
    owner_email: &str,
    requested_stock_id: Uuid,
    fallback_stock_id: Uuid,
    qty: i32,
    reserved: &mut HashMap<Uuid, i32>,
) -> Result<(), ProposeError> {
    if requested_stock_id == fallback_stock_id {
        return reject("fallback_stock_id harus berbeda dari requested_stock_id.");
    }
    let requested: Option<(String, i32)> = sqlx::query_as(&format!(
        "SELECT s.po_slot, s.quota_total - s.quota_allocated - {PENDING_QTY_SQL}
         FROM kitchen_stocks s WHERE s.id = $1 AND s.owner_email = $2"
    ))
    .persistent(false)
    .bind(requested_stock_id)
    .bind(owner_email)
    .fetch_optional(&mut **tx)
    .await?;
    let Some((slot, available)) = requested else {
        return reject("requested_stock_id tidak ditemukan. Pakai stock_id dari check_kitchen_inventory.");
    };
    let taken = reserved.entry(requested_stock_id).or_default();
    let available = available - *taken;
    if qty <= available {
        *taken += qty;
        return reject(format!(
            "Belum perlu pengganti: slot {slot} masih tersisa {available} box, cukup untuk {qty} box. \
             Kalau chat VERIFIED yang lebih awal sudah punya usulan, pakai \
             propose_confirm_and_allocate dengan target_stock_id {requested_stock_id}. \
             Kalau belum, ajukan usulan chat yang lebih awal dulu."
        ));
    }
    Ok(())
}

async fn insert(
    tx: &mut Transaction<'_, Postgres>,
    owner_email: &str,
    run_id: Uuid,
    tool_name: &str,
    proposal: Proposal,
) -> Result<Uuid, ProposeError> {
    // Also locks the chat row and refuses chats that already have a proposal or a decision.
    let approval_id: Option<Uuid> = sqlx::query_scalar(
        "WITH chat AS (
             UPDATE incoming_chats SET processing_status = 'AWAITING_APPROVAL'
             WHERE id = $3 AND owner_email = $1
               AND processing_status IN ('UNPROCESSED', 'PROCESSING')
             RETURNING id)
         INSERT INTO pending_approvals (owner_email, agent_run_id, chat_id, matched_mutation_id,
             target_stock_id, risk_level, tool_name, agent_proposed_payload, agent_reasoning)
         SELECT $1, $2, chat.id, $4, $5, $6, $7, $8, $9 FROM chat RETURNING id",
    )
    .persistent(false)
    .bind(owner_email)
    .bind(run_id)
    .bind(proposal.chat_id)
    .bind(proposal.mutation_id)
    .bind(proposal.stock_id)
    .bind(proposal.risk_level)
    .bind(tool_name)
    .bind(proposal.payload)
    .bind(proposal.reasoning)
    .fetch_optional(&mut **tx)
    .await?;
    approval_id.ok_or_else(|| {
        ProposeError::Rejected("chat_id tidak ditemukan atau sudah punya usulan.".to_string())
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::agent::test_support::{reset, test_state};
    use crate::demo::ScenarioTag;

    fn check(status: &str, mutation_id: Option<Uuid>) -> PaymentCheck {
        PaymentCheck { status: status.to_string(), mutation_id }
    }

    /// One proposal in its own transaction.
    async fn propose_alone(
        db: &sqlx::PgPool,
        run_id: Uuid,
        call: &FunctionCall,
        check: Option<&PaymentCheck>,
        reserved: &mut HashMap<Uuid, i32>,
    ) -> Result<Uuid, ProposeError> {
        let mut tx = db.begin().await?;
        let result = propose(&mut tx, "demo-juri@ledgino", run_id, call, check, reserved).await;
        tx.commit().await?;
        result
    }

    #[test]
    fn bank_lookup_overrides_the_hold_category() {
        let tampering = AnomalyCategory::SuspectedTampering;
        let category = hold_category(tampering, Some(&check("DUPLICATE_CLAIM", None))).unwrap();
        assert_eq!(category, AnomalyCategory::DuplicateClaim);
        let verified = check("VERIFIED", None);
        assert!(hold_category(tampering, Some(&verified)).is_ok());
        assert!(hold_category(AnomalyCategory::UnverifiedMutation, Some(&verified)).is_err());
    }

    /// AI-03: an order is never held on the model's word alone, whatever category it picks.
    #[test]
    fn a_hold_needs_a_bank_lookup_first() {
        for category in [
            AnomalyCategory::UnverifiedMutation,
            AnomalyCategory::AmountDiscrepancy,
            AnomalyCategory::DuplicateClaim,
            AnomalyCategory::SuspectedTampering,
        ] {
            let result = hold_category(category, None);
            assert!(matches!(result, Err(ProposeError::Rejected(m)) if m.contains("belum dicek")));
        }
    }

    /// T-08: whatever the model was talked into, bad proposals never reach the queue.
    /// Run with: `cargo test gated_tools_reject -- --ignored` (needs AGENT_TEST_DATABASE_URL)
    #[tokio::test]
    #[ignore]
    async fn gated_tools_reject_invalid_proposals() {
        let (_guard, state) = test_state().await;
        reset(&state, ScenarioTag::ScenarioA).await;
        let db = &state.db;
        let run_id: Uuid = sqlx::query_scalar("INSERT INTO agent_runs (goal_prompt) VALUES ('tes') RETURNING id")
            .persistent(false)
            .fetch_one(db).await.unwrap();
        let id = |sql: &'static str| async move { sqlx::query_scalar::<_, Uuid>(sql).persistent(false).fetch_one(db).await.unwrap() };
        let rina = id("SELECT id FROM incoming_chats WHERE external_message_id = 'wamid.demo.a2'").await;
        let hendra = id("SELECT id FROM incoming_chats WHERE external_message_id = 'wamid.demo.a1'").await;
        let paid = id("SELECT id FROM bank_mutations WHERE reference_code = 'GPY-2027-OK01'").await;
        let other = id("SELECT id FROM bank_mutations WHERE reference_code = 'SPY-2027-OK02'").await;
        let stock = id("SELECT id FROM kitchen_stocks WHERE po_slot = 'SABTU_PAGI'").await;
        let allocate = |chat: Uuid, mutation: Uuid, stock: Uuid, qty: i64| FunctionCall {
            id: None,
            name: "propose_confirm_and_allocate".to_string(),
            args: json!({ "chat_id": chat, "matched_mutation_id": mutation, "target_stock_id": stock,
                "allocated_qty": qty, "kitchen_note": "", "draft_reply_message": "Oke", "reasoning": "tes" }),
        };
        let verified = check("VERIFIED", Some(paid));

        let mut wrong_id = allocate(rina, paid, stock, 6);
        wrong_id.args["target_stock_id"] = json!("stock-1");
        for (call, payment, expected) in [
            (allocate(hendra, paid, stock, 8), None, "belum dicek"),
            (allocate(hendra, paid, stock, 8), Some(check("UNVERIFIED_MUTATION", None)), "bukan VERIFIED"),
            (allocate(rina, other, stock, 5), Some(verified.clone()), "tidak sama"),
            (allocate(rina, paid, Uuid::nil(), 6), Some(verified.clone()), "ID stok"),
            (allocate(rina, paid, stock, 0), Some(verified.clone()), "lebih dari 0"),
            (allocate(rina, paid, stock, 100), Some(verified.clone()), "Stok tidak cukup"),
            (allocate(rina, paid, stock, 7), Some(verified.clone()), "kurang dari harga"),
            (wrong_id, Some(verified.clone()), "tidak valid"),
        ] {
            match propose_alone(db, run_id, &call, payment.as_ref(), &mut HashMap::new()).await {
                Err(ProposeError::Rejected(message)) => assert!(message.contains(expected), "{message}"),
                other => panic!("expected rejection with {expected:?}, got {other:?}"),
            }
        }
        let queued = || async {
            sqlx::query_scalar::<_, i64>("SELECT COUNT(*) FROM pending_approvals").persistent(false).fetch_one(db).await.unwrap()
        };
        assert_eq!(queued().await, 0);

        // The valid one is queued once, and neither stock nor the payment is touched.
        propose_alone(db, run_id, &allocate(rina, paid, stock, 6), Some(&verified), &mut HashMap::new()).await.unwrap();
        assert!(propose_alone(db, run_id, &allocate(rina, paid, stock, 6), Some(&verified), &mut HashMap::new()).await.is_err());
        assert_eq!(queued().await, 1);
        let untouched: bool = sqlx::query_scalar(
            "SELECT (SELECT SUM(quota_allocated) FROM kitchen_stocks) = 0
                AND NOT EXISTS (SELECT 1 FROM bank_mutations WHERE claimed_by_chat_id IS NOT NULL)",
        )
        .persistent(false)
        .fetch_one(db).await.unwrap();
        assert!(untouched);
        // Queued boxes count against the next proposal: 18 - 6 leaves 12.
        let call = allocate(hendra, other, stock, 13);
        let result = propose_alone(db, run_id, &call, Some(&check("VERIFIED", Some(other))), &mut HashMap::new()).await;
        assert!(matches!(result, Err(ProposeError::Rejected(m)) if m.contains("tersisa 12")));

        // A replacement is refused while the requested slot has room, and allowed once it is full.
        let evening = id("SELECT id FROM kitchen_stocks WHERE po_slot = 'SABTU_SORE'").await;
        let offer = |requested: Uuid| FunctionCall {
            id: None,
            name: "propose_reschedule_offer".to_string(),
            args: json!({ "chat_id": hendra, "matched_mutation_id": other, "requested_stock_id": requested,
                "fallback_stock_id": evening, "offered_qty": 6, "offered_slot": "SABTU_SORE",
                "draft_offer_message": "Oke", "reasoning": "tes" }),
        };
        let paid_hendra = check("VERIFIED", Some(other));
        for (requested, expected) in [(stock, "masih tersisa 12"), (evening, "berbeda"), (Uuid::nil(), "tidak ditemukan")] {
            match propose_alone(db, run_id, &offer(requested), Some(&paid_hendra), &mut HashMap::new()).await {
                Err(ProposeError::Rejected(message)) => assert!(message.contains(expected), "{message}"),
                other => panic!("expected rejection with {expected:?}, got {other:?}"),
            }
        }
        // 12 boxes left: two refused offers of 6 use them up, so the third one is allowed.
        let mut reserved = HashMap::new();
        for _ in 0..2 {
            let result = propose_alone(db, run_id, &offer(stock), Some(&paid_hendra), &mut reserved).await;
            assert!(matches!(result, Err(ProposeError::Rejected(_))));
        }
        propose_alone(db, run_id, &offer(stock), Some(&paid_hendra), &mut reserved).await.unwrap();
        let payload: Value = sqlx::query_scalar("SELECT agent_proposed_payload FROM pending_approvals WHERE chat_id = $1")
            .persistent(false).bind(hendra).fetch_one(db).await.unwrap();
        assert!(payload.get("requested_stock_id").is_none(), "payload contract is unchanged");
    }
}
