use axum::extract::{Path, State};
use axum::Json;
use futures_util::future::join_all;
use serde::{Deserialize, Serialize};
use serde_json::{json, Map, Value};
use sqlx::FromRow;
use std::collections::HashSet;
use uuid::Uuid;

use crate::auth::AuthSession;
use crate::error::{mask_phone, AppError};
use crate::AppState;

#[derive(Deserialize)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum MediumAction {
    Approve,
    Reject,
}

#[derive(Deserialize)]
pub struct MediumApprovalDecisionItem {
    pub approval_id: Uuid,
    pub action: MediumAction,
    pub allocated_qty: Option<i32>,
    pub target_stock_id: Option<Uuid>,
    pub kitchen_note: Option<String>,
    pub draft_reply_message: Option<String>,
}

#[derive(Deserialize)]
pub struct BatchMediumApprovalRequest {
    pub decisions: Vec<MediumApprovalDecisionItem>,
}

#[derive(Debug, Serialize)]
pub struct ProcessedMediumApprovalItem {
    pub approval_id: Uuid,
    pub audit_id: Uuid,
    pub decision_type: String,
    pub outbound_delivery_status: String,
}

#[derive(Debug, Serialize)]
pub struct BatchMediumApprovalResponse {
    pub processed: Vec<ProcessedMediumApprovalItem>,
}

#[derive(Deserialize)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum HighAction {
    ApproveHold,
    Reject,
}

#[derive(Deserialize)]
pub struct HighApprovalDecisionRequest {
    pub action: HighAction,
    pub draft_hold_reply: Option<String>,
}

#[derive(Debug, Serialize)]
pub struct HighApprovalDecisionResponse {
    pub approval_id: Uuid,
    pub audit_id: Uuid,
    pub decision_type: String,
    pub outbound_delivery_status: String,
    pub iasc_pdf_ready: bool,
}

#[derive(FromRow)]
struct LockedApprovalRow {
    id: Uuid,
    agent_run_id: Uuid,
    chat_id: Uuid,
    matched_mutation_id: Option<Uuid>,
    target_stock_id: Option<Uuid>,
    risk_level: String,
    tool_name: String,
    agent_proposed_payload: Value,
    approval_status: String,
}

#[derive(FromRow)]
struct ChatMetaRow {
    source_channel: String,
    sender_phone: String,
    sender_display_name: String,
}

#[derive(FromRow)]
struct LockedStockRow {
    quota_total: i32,
    quota_allocated: i32,
}

fn log_db_internal(msg: &'static str) -> impl FnOnce(sqlx::Error) -> AppError {
    move |err| {
        tracing::error!(error = %err, "{msg}");
        AppError::internal(msg)
    }
}

fn outbound_status_for_channel(source_channel: &str) -> &'static str {
    if source_channel == "META_WA" {
        "PENDING"
    } else {
        "SIMULATOR_LOGGED"
    }
}

fn apply_medium_edits(
    original: &Value,
    item: &MediumApprovalDecisionItem,
    fallback_stock_id: Option<Uuid>,
) -> Result<(Value, Value, &'static str, i32, Uuid, String), AppError> {
    let mut final_map = original.as_object().cloned().unwrap_or_else(Map::new);
    let mut diff_map = Map::new();

    let orig_qty = original
        .get("allocated_qty")
        .or_else(|| original.get("offered_qty"))
        .and_then(|v| v.as_i64())
        .map(|v| v as i32);

    let final_qty = match item.allocated_qty {
        Some(new_qty) => {
            if new_qty <= 0 {
                return Err(AppError::validation("allocated_qty wajib lebih dari 0."));
            }
            if orig_qty != Some(new_qty) {
                diff_map.insert(
                    "allocated_qty".to_string(),
                    json!({ "before": orig_qty, "after": new_qty }),
                );
            }
            final_map.insert("allocated_qty".to_string(), json!(new_qty));
            if final_map.contains_key("offered_qty") {
                final_map.insert("offered_qty".to_string(), json!(new_qty));
            }
            new_qty
        }
        None => orig_qty.ok_or_else(|| {
            AppError::validation("Usulan agen tidak memiliki allocated_qty / offered_qty valid.")
        })?,
    };
    if final_qty <= 0 {
        return Err(AppError::validation("allocated_qty wajib lebih dari 0."));
    }

    let orig_stock_id = original
        .get("target_stock_id")
        .or_else(|| original.get("fallback_stock_id"))
        .and_then(|v| v.as_str())
        .and_then(|s| Uuid::parse_str(s).ok())
        .or(fallback_stock_id);

    let final_stock_id = match item.target_stock_id {
        Some(new_stock) => {
            if orig_stock_id != Some(new_stock) {
                diff_map.insert(
                    "target_stock_id".to_string(),
                    json!({ "before": orig_stock_id, "after": new_stock }),
                );
            }
            final_map.insert("target_stock_id".to_string(), json!(new_stock));
            new_stock
        }
        None => orig_stock_id.ok_or_else(|| {
            AppError::validation("Usulan agen tidak memiliki target_stock_id valid.")
        })?,
    };

    if let Some(note) = item.kitchen_note.as_deref() {
        let orig_note = original
            .get("kitchen_note")
            .and_then(|v| v.as_str())
            .unwrap_or("");
        if orig_note != note {
            diff_map.insert(
                "kitchen_note".to_string(),
                json!({ "before": orig_note, "after": note }),
            );
        }
        final_map.insert("kitchen_note".to_string(), json!(note));
    }

    let orig_reply = original
        .get("draft_reply_message")
        .or_else(|| original.get("draft_offer_message"))
        .and_then(|v| v.as_str())
        .unwrap_or("")
        .to_string();

    let final_reply = match item.draft_reply_message.as_deref() {
        Some(new_reply) => {
            if orig_reply != new_reply {
                diff_map.insert(
                    "draft_reply_message".to_string(),
                    json!({ "before": orig_reply, "after": new_reply }),
                );
            }
            final_map.insert("draft_reply_message".to_string(), json!(new_reply));
            new_reply.to_string()
        }
        None => orig_reply,
    };

    let decision_type = if diff_map.is_empty() {
        "APPROVED_AS_IS"
    } else {
        "APPROVED_WITH_EDIT"
    };

    Ok((
        Value::Object(final_map),
        Value::Object(diff_map),
        decision_type,
        final_qty,
        final_stock_id,
        final_reply,
    ))
}

fn apply_high_edits(
    original: &Value,
    draft_hold_reply: Option<&str>,
) -> (Value, Value, &'static str, String) {
    let mut final_map = original.as_object().cloned().unwrap_or_else(Map::new);
    let mut diff_map = Map::new();

    let orig_reply = original
        .get("draft_hold_reply")
        .and_then(|v| v.as_str())
        .unwrap_or("")
        .to_string();

    let final_reply = match draft_hold_reply {
        Some(new_reply) => {
            if orig_reply != new_reply {
                diff_map.insert(
                    "draft_hold_reply".to_string(),
                    json!({ "before": orig_reply, "after": new_reply }),
                );
            }
            final_map.insert("draft_hold_reply".to_string(), json!(new_reply));
            new_reply.to_string()
        }
        None => orig_reply,
    };

    let decision_type = if diff_map.is_empty() {
        "APPROVED_AS_IS"
    } else {
        "APPROVED_WITH_EDIT"
    };

    (
        Value::Object(final_map),
        Value::Object(diff_map),
        decision_type,
        final_reply,
    )
}

/// POST /api/approvals/batch-medium
/// Executes all Medium-Risk decisions inside a single ACID SQLx transaction.
pub async fn batch_medium(
    session: AuthSession,
    State(state): State<AppState>,
    Json(req): Json<BatchMediumApprovalRequest>,
) -> Result<Json<BatchMediumApprovalResponse>, AppError> {
    let owner_email = session.owner_email();
    if req.decisions.is_empty() {
        return Err(AppError::validation(
            "Daftar decisions tidak boleh kosong.",
        ));
    }

    let mut seen = HashSet::with_capacity(req.decisions.len());
    for item in &req.decisions {
        if !seen.insert(item.approval_id) {
            return Err(AppError::validation(
                "Terdapat approval_id duplikat di dalam satu batch.",
            ));
        }
    }

    let mut decisions = req.decisions;
    // REL-05: deterministic lock ordering by approval_id prevents PostgreSQL lock-order deadlocks.
    decisions.sort_by_key(|d| d.approval_id);

    let mut tx = state.db.begin().await.map_err(|err| {
        tracing::error!(error = %err, "failed to begin batch_medium transaction");
        AppError::internal("gagal memulai transaksi persetujuan batch")
    })?;

    // REL-05: pre-lock all referenced kitchen_stocks in deterministic UUID order to prevent cross-batch deadlocks.
    let approval_ids: Vec<Uuid> = decisions.iter().map(|d| d.approval_id).collect();
    let override_stock_ids: Vec<Uuid> = decisions.iter().filter_map(|d| d.target_stock_id).collect();
    sqlx::query(
        "SELECT id FROM kitchen_stocks
         WHERE owner_email = $1
           AND id IN (
               SELECT unnest($2::uuid[])
               UNION
               SELECT target_stock_id FROM pending_approvals
               WHERE owner_email = $1 AND id = ANY($3) AND target_stock_id IS NOT NULL
           )
         ORDER BY id ASC
         FOR UPDATE",
    )
    .persistent(false)
    .bind(&owner_email)
    .bind(&override_stock_ids)
    .bind(&approval_ids)
    .execute(&mut *tx)
    .await
    .map_err(log_db_internal("gagal mengunci stok dapur untuk batch"))?;

    let mut processed = Vec::with_capacity(decisions.len());

    for item in &decisions {
        let approval: Option<LockedApprovalRow> = sqlx::query_as(
            "SELECT id, agent_run_id, chat_id, matched_mutation_id, target_stock_id,
                    risk_level, tool_name, agent_proposed_payload, approval_status
             FROM pending_approvals
             WHERE id = $1 AND owner_email = $2
             FOR UPDATE",
        )
        .persistent(false)
        .bind(item.approval_id)
        .bind(&owner_email)
        .fetch_optional(&mut *tx)
        .await
        .map_err(|err| {
            tracing::error!(error = %err, approval_id = %item.approval_id, "failed to lock pending_approval");
            AppError::internal("gagal mengunci data persetujuan")
        })?;

        let approval = approval.ok_or_else(|| {
            AppError::not_found(format!(
                "Usulan persetujuan {} tidak ditemukan.",
                item.approval_id
            ))
        })?;

        if approval.approval_status != "PENDING" {
            return Err(AppError::conflict(format!(
                "Usulan {} sudah diputuskan sebelumnya ({}).",
                approval.id, approval.approval_status
            )));
        }

        if approval.risk_level != "MEDIUM" {
            return Err(AppError::validation(
                "Usulan risiko tinggi (HIGH) dilarang diproses via batch; gunakan keputusan 1-per-1.",
            ));
        }

        let chat: ChatMetaRow = sqlx::query_as(
            "SELECT source_channel, sender_phone, sender_display_name
             FROM incoming_chats
             WHERE id = $1 AND owner_email = $2",
        )
        .persistent(false)
        .bind(approval.chat_id)
        .bind(&owner_email)
        .fetch_one(&mut *tx)
        .await
        .map_err(|err| {
            tracing::error!(error = %err, chat_id = %approval.chat_id, "failed to read chat metadata");
            AppError::internal("gagal membaca metadata chat terkait")
        })?;

        match item.action {
            MediumAction::Reject => {
                sqlx::query(
                    "UPDATE pending_approvals
                     SET approval_status = 'REJECTED', decided_at = NOW()
                     WHERE id = $1",
                )
                .persistent(false)
                .bind(approval.id)
                .execute(&mut *tx)
                .await
                .map_err(log_db_internal("gagal menolak pending_approvals"))?;

                sqlx::query(
                    "UPDATE incoming_chats
                     SET processing_status = 'REJECTED'
                     WHERE id = $1",
                )
                .persistent(false)
                .bind(approval.chat_id)
                .execute(&mut *tx)
                .await
                .map_err(log_db_internal("gagal memperbarui status chat REJECTED"))?;

                let audit_id: Uuid = sqlx::query_scalar(
                    "INSERT INTO executed_orders_audit (
                        owner_email, approval_id, agent_run_id, chat_id, decision_type,
                        agent_original_payload, human_final_payload, human_edit_diff,
                        outbound_channel, outbound_delivery_status, outbound_payload_log,
                        iasc_pdf_ready
                     ) VALUES ($1, $2, $3, $4, 'REJECTED_BY_HUMAN', $5, $6, '{}'::jsonb, $7, 'NOT_APPLICABLE', $8, FALSE)
                     RETURNING id",
                )
                .persistent(false)
                .bind(&owner_email)
                .bind(approval.id)
                .bind(approval.agent_run_id)
                .bind(approval.chat_id)
                .bind(&approval.agent_proposed_payload)
                .bind(json!({ "action": "REJECT" }))
                .bind(&chat.source_channel)
                .bind(json!({ "skipped": true, "reason": "REJECTED_BY_HUMAN" }))
                .fetch_one(&mut *tx)
                .await
                .map_err(log_db_internal("gagal mencatat audit penolakan"))?;

                processed.push(ProcessedMediumApprovalItem {
                    approval_id: approval.id,
                    audit_id,
                    decision_type: "REJECTED_BY_HUMAN".to_string(),
                    outbound_delivery_status: "NOT_APPLICABLE".to_string(),
                });
            }
            MediumAction::Approve => {
                let (
                    human_final_payload,
                    human_edit_diff,
                    decision_type,
                    final_qty,
                    final_stock_id,
                    final_reply,
                ) = apply_medium_edits(&approval.agent_proposed_payload, item, approval.target_stock_id)?;

                let stock: Option<LockedStockRow> = sqlx::query_as(
                    "SELECT quota_total, quota_allocated
                     FROM kitchen_stocks
                     WHERE id = $1 AND owner_email = $2
                     FOR UPDATE",
                )
                .persistent(false)
                .bind(final_stock_id)
                .bind(&owner_email)
                .fetch_optional(&mut *tx)
                .await
                .map_err(log_db_internal("gagal mengunci stok dapur"))?;

                let stock = stock.ok_or_else(|| {
                    AppError::validation(format!(
                        "Stok dapur target {final_stock_id} tidak ditemukan."
                    ))
                })?;

                let remaining = stock.quota_total - stock.quota_allocated;
                if final_qty > remaining {
                    return Err(AppError::conflict(format!(
                        "Kuota stok dapur tidak mencukupi (tersisa {remaining} box, diminta {final_qty} box)."
                    )));
                }

                sqlx::query(
                    "UPDATE kitchen_stocks
                     SET quota_allocated = quota_allocated + $1, updated_at = NOW()
                     WHERE id = $2",
                )
                .persistent(false)
                .bind(final_qty)
                .bind(final_stock_id)
                .execute(&mut *tx)
                .await
                .map_err(|err| {
                    tracing::error!(error = %err, "failed to allocate kitchen_stocks");
                    AppError::conflict("gagal memotong kuota stok dapur (constraint kuota terlampaui)")
                })?;

                if let Some(mutation_id) = approval.matched_mutation_id {
                    let claim_res = sqlx::query(
                        "UPDATE bank_mutations
                         SET claimed_by_chat_id = $1
                         WHERE id = $2 AND owner_email = $3 AND (claimed_by_chat_id IS NULL OR claimed_by_chat_id = $1)",
                    )
                    .persistent(false)
                    .bind(approval.chat_id)
                    .bind(mutation_id)
                    .bind(&owner_email)
                    .execute(&mut *tx)
                    .await
                    .map_err(|err| {
                        tracing::error!(error = %err, "failed to claim bank_mutation");
                        AppError::conflict("Mutasi bank sudah diklaim oleh pesanan lain.")
                    })?;

                    if claim_res.rows_affected() == 0 {
                        return Err(AppError::conflict(
                            "Mutasi bank tidak ditemukan atau sudah diklaim oleh pesanan lain.",
                        ));
                    }
                }

                let next_chat_status = if approval.tool_name == "propose_reschedule_offer" {
                    "RESCHEDULE_OFFERED"
                } else {
                    "ALLOCATED"
                };

                sqlx::query(
                    "UPDATE incoming_chats
                     SET processing_status = $1
                     WHERE id = $2",
                )
                .persistent(false)
                .bind(next_chat_status)
                .bind(approval.chat_id)
                .execute(&mut *tx)
                .await
                .map_err(log_db_internal("gagal memperbarui status chat"))?;

                sqlx::query(
                    "UPDATE pending_approvals
                     SET approval_status = 'APPROVED', decided_at = NOW()
                     WHERE id = $1",
                )
                .persistent(false)
                .bind(approval.id)
                .execute(&mut *tx)
                .await
                .map_err(log_db_internal("gagal memperbarui pending_approvals"))?;

                let outbound_status = outbound_status_for_channel(&chat.source_channel);
                let outbound_log = json!({
                    "channel": chat.source_channel,
                    "to_masked": mask_phone(&chat.sender_phone),
                    "recipient_name": chat.sender_display_name,
                    "body": final_reply,
                    "message_body": final_reply,
                });

                let audit_id: Uuid = sqlx::query_scalar(
                    "INSERT INTO executed_orders_audit (
                        owner_email, approval_id, agent_run_id, chat_id, decision_type,
                        agent_original_payload, human_final_payload, human_edit_diff,
                        outbound_channel, outbound_delivery_status, outbound_payload_log,
                        iasc_pdf_ready
                     ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, FALSE)
                     RETURNING id",
                )
                .persistent(false)
                .bind(&owner_email)
                .bind(approval.id)
                .bind(approval.agent_run_id)
                .bind(approval.chat_id)
                .bind(decision_type)
                .bind(&approval.agent_proposed_payload)
                .bind(&human_final_payload)
                .bind(&human_edit_diff)
                .bind(&chat.source_channel)
                .bind(outbound_status)
                .bind(&outbound_log)
                .fetch_one(&mut *tx)
                .await
                .map_err(|err| {
                    tracing::error!(error = %err, "failed to insert executed_orders_audit");
                    AppError::internal("gagal mencatat audit eksekusi")
                })?;

                processed.push(ProcessedMediumApprovalItem {
                    approval_id: approval.id,
                    audit_id,
                    decision_type: decision_type.to_string(),
                    outbound_delivery_status: outbound_status.to_string(),
                });
            }
        }
    }

    tx.commit().await.map_err(|err| {
        tracing::error!(error = %err, "failed to commit batch_medium transaction");
        AppError::internal("gagal melakukan COMMIT transaksi persetujuan batch")
    })?;

    // REL-05: dispatch post-COMMIT Meta WA outbox concurrently so N items do not block sequentially.
    let pending_indices: Vec<usize> = processed
        .iter()
        .enumerate()
        .filter_map(|(idx, item)| (item.outbound_delivery_status == "PENDING").then_some(idx))
        .collect();
    if !pending_indices.is_empty() {
        let dispatches = pending_indices.iter().map(|&idx| {
            let state_ref = &state;
            let audit_id = processed[idx].audit_id;
            async move { (idx, crate::outbox::dispatch_audit_outbox(state_ref, audit_id).await) }
        });
        for (idx, final_status) in join_all(dispatches).await {
            processed[idx].outbound_delivery_status = final_status;
        }
    }

    Ok(Json(BatchMediumApprovalResponse { processed }))
}

/// POST /api/approvals/{id}/decide-high
/// Individual 1-by-1 High-Risk decision inside a single ACID SQLx transaction.
pub async fn decide_high(
    session: AuthSession,
    State(state): State<AppState>,
    Path(approval_id): Path<Uuid>,
    Json(req): Json<HighApprovalDecisionRequest>,
) -> Result<Json<HighApprovalDecisionResponse>, AppError> {
    let owner_email = session.owner_email();
    let mut tx = state.db.begin().await.map_err(|err| {
        tracing::error!(error = %err, %approval_id, "failed to begin decide_high transaction");
        AppError::internal("gagal memulai transaksi persetujuan risiko tinggi")
    })?;

    let approval: Option<LockedApprovalRow> = sqlx::query_as(
        "SELECT id, agent_run_id, chat_id, matched_mutation_id, target_stock_id,
                risk_level, tool_name, agent_proposed_payload, approval_status
         FROM pending_approvals
         WHERE id = $1 AND owner_email = $2
         FOR UPDATE",
    )
    .persistent(false)
    .bind(approval_id)
    .bind(&owner_email)
    .fetch_optional(&mut *tx)
    .await
    .map_err(|err| {
        tracing::error!(error = %err, %approval_id, "failed to lock high-risk approval");
        AppError::internal("gagal mengunci usulan risiko tinggi")
    })?;

    let approval = approval
        .ok_or_else(|| AppError::not_found("Usulan persetujuan risiko tinggi tidak ditemukan."))?;

    if approval.approval_status != "PENDING" {
        return Err(AppError::conflict(format!(
            "Usulan {} sudah diputuskan sebelumnya ({}).",
            approval.id, approval.approval_status
        )));
    }

    if approval.risk_level != "HIGH" {
        return Err(AppError::validation(
            "Endpoint decide-high khusus untuk usulan berisiko HIGH.",
        ));
    }

    let chat: ChatMetaRow = sqlx::query_as(
        "SELECT source_channel, sender_phone, sender_display_name
         FROM incoming_chats
         WHERE id = $1 AND owner_email = $2",
    )
    .persistent(false)
    .bind(approval.chat_id)
    .bind(&owner_email)
    .fetch_one(&mut *tx)
    .await
    .map_err(log_db_internal("gagal membaca metadata chat terkait"))?;

    let (audit_id, decision_type, outbound_status, iasc_pdf_ready) = match req.action {
        HighAction::Reject => {
            sqlx::query(
                "UPDATE pending_approvals
                 SET approval_status = 'REJECTED', decided_at = NOW()
                 WHERE id = $1",
            )
            .persistent(false)
            .bind(approval.id)
            .execute(&mut *tx)
            .await
            .map_err(log_db_internal("gagal menolak usulan risiko tinggi"))?;

            sqlx::query(
                "UPDATE incoming_chats
                 SET processing_status = 'REJECTED'
                 WHERE id = $1",
            )
            .persistent(false)
            .bind(approval.chat_id)
            .execute(&mut *tx)
            .await
            .map_err(log_db_internal("gagal memperbarui status chat REJECTED"))?;

            let audit_id: Uuid = sqlx::query_scalar(
                "INSERT INTO executed_orders_audit (
                    owner_email, approval_id, agent_run_id, chat_id, decision_type,
                    agent_original_payload, human_final_payload, human_edit_diff,
                    outbound_channel, outbound_delivery_status, outbound_payload_log,
                    iasc_pdf_ready
                 ) VALUES ($1, $2, $3, $4, 'REJECTED_BY_HUMAN', $5, $6, '{}'::jsonb, $7, 'NOT_APPLICABLE', $8, FALSE)
                 RETURNING id",
            )
            .persistent(false)
            .bind(&owner_email)
            .bind(approval.id)
            .bind(approval.agent_run_id)
            .bind(approval.chat_id)
            .bind(&approval.agent_proposed_payload)
            .bind(json!({ "action": "REJECT" }))
            .bind(&chat.source_channel)
            .bind(json!({ "skipped": true, "reason": "REJECTED_BY_HUMAN" }))
            .fetch_one(&mut *tx)
            .await
            .map_err(log_db_internal("gagal mencatat audit penolakan risiko tinggi"))?;

            (audit_id, "REJECTED_BY_HUMAN", "NOT_APPLICABLE", false)
        }
        HighAction::ApproveHold => {
            let (human_final_payload, human_edit_diff, decision_type, final_reply) =
                apply_high_edits(&approval.agent_proposed_payload, req.draft_hold_reply.as_deref());

            sqlx::query(
                "UPDATE pending_approvals
                 SET approval_status = 'APPROVED', decided_at = NOW()
                 WHERE id = $1",
            )
            .persistent(false)
            .bind(approval.id)
            .execute(&mut *tx)
            .await
            .map_err(log_db_internal("gagal menyetujui penahanan pesanan"))?;

            sqlx::query(
                "UPDATE incoming_chats
                 SET processing_status = 'HOLD_VERIFICATION'
                 WHERE id = $1",
            )
            .persistent(false)
            .bind(approval.chat_id)
            .execute(&mut *tx)
            .await
            .map_err(log_db_internal("gagal memperbarui status chat HOLD_VERIFICATION"))?;

            let outbound_status = outbound_status_for_channel(&chat.source_channel);
            let outbound_log = json!({
                "channel": chat.source_channel,
                "to_masked": mask_phone(&chat.sender_phone),
                "recipient_name": chat.sender_display_name,
                "body": final_reply,
                "message_body": final_reply,
            });

            let audit_id: Uuid = sqlx::query_scalar(
                "INSERT INTO executed_orders_audit (
                    owner_email, approval_id, agent_run_id, chat_id, decision_type,
                    agent_original_payload, human_final_payload, human_edit_diff,
                    outbound_channel, outbound_delivery_status, outbound_payload_log,
                    iasc_pdf_ready
                 ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, TRUE)
                 RETURNING id",
            )
            .persistent(false)
            .bind(&owner_email)
            .bind(approval.id)
            .bind(approval.agent_run_id)
            .bind(approval.chat_id)
            .bind(decision_type)
            .bind(&approval.agent_proposed_payload)
            .bind(&human_final_payload)
            .bind(&human_edit_diff)
            .bind(&chat.source_channel)
            .bind(outbound_status)
            .bind(&outbound_log)
            .fetch_one(&mut *tx)
            .await
            .map_err(log_db_internal("gagal mencatat audit penahanan risiko tinggi"))?;

            (audit_id, decision_type, outbound_status, true)
        }
    };

    tx.commit()
        .await
        .map_err(log_db_internal("gagal melakukan COMMIT transaksi risiko tinggi"))?;

    let final_outbound_status = if outbound_status == "PENDING" {
        crate::outbox::dispatch_audit_outbox(&state, audit_id).await
    } else {
        outbound_status.to_string()
    };

    Ok(Json(HighApprovalDecisionResponse {
        approval_id: approval.id,
        audit_id,
        decision_type: decision_type.to_string(),
        outbound_delivery_status: final_outbound_status,
        iasc_pdf_ready,
    }))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn computes_medium_edit_diff_and_preserves_as_is() {
        let stock_id = Uuid::new_v4();
        let orig = json!({
            "allocated_qty": 5,
            "target_stock_id": stock_id,
            "kitchen_note": "Tanpa acar",
            "draft_reply_message": "Pesanan 5 box dikonfirmasi."
        });

        let as_is_item = MediumApprovalDecisionItem {
            approval_id: Uuid::new_v4(),
            action: MediumAction::Approve,
            allocated_qty: None,
            target_stock_id: None,
            kitchen_note: None,
            draft_reply_message: None,
        };
        let (_, diff, decision, qty, st, _) =
            apply_medium_edits(&orig, &as_is_item, Some(stock_id)).unwrap();
        assert_eq!(decision, "APPROVED_AS_IS");
        assert_eq!(diff, json!({}));
        assert_eq!(qty, 5);
        assert_eq!(st, stock_id);

        let edited_item = MediumApprovalDecisionItem {
            approval_id: Uuid::new_v4(),
            action: MediumAction::Approve,
            allocated_qty: Some(4),
            target_stock_id: None,
            kitchen_note: Some("Tanpa acar, sambal pisah".to_string()),
            draft_reply_message: None,
        };
        let (final_payload, diff, decision, qty, _, _) =
            apply_medium_edits(&orig, &edited_item, Some(stock_id)).unwrap();
        assert_eq!(decision, "APPROVED_WITH_EDIT");
        assert_eq!(qty, 4);
        assert_eq!(final_payload["allocated_qty"], json!(4));
        assert_eq!(diff["allocated_qty"], json!({ "before": 5, "after": 4 }));
        assert_eq!(
            diff["kitchen_note"],
            json!({ "before": "Tanpa acar", "after": "Tanpa acar, sambal pisah" })
        );
    }

    #[test]
    fn computes_high_risk_reply_edit_diff() {
        let orig = json!({
            "anomaly_category": "UNVERIFIED_MUTATION",
            "draft_hold_reply": "Mohon tunggu verifikasi mutasi."
        });

        let (_, diff, decision, reply) = apply_high_edits(&orig, None);
        assert_eq!(decision, "APPROVED_AS_IS");
        assert_eq!(diff, json!({}));
        assert_eq!(reply, "Mohon tunggu verifikasi mutasi.");

        let (_, diff, decision, reply) =
            apply_high_edits(&orig, Some("Mohon kirim ulang foto mutasi asli."));
        assert_eq!(decision, "APPROVED_WITH_EDIT");
        assert_eq!(reply, "Mohon kirim ulang foto mutasi asli.");
        assert_eq!(
            diff["draft_hold_reply"],
            json!({
                "before": "Mohon tunggu verifikasi mutasi.",
                "after": "Mohon kirim ulang foto mutasi asli."
            })
        );
    }

    #[test]
    fn rejects_non_positive_qty_override() {
        let stock_id = Uuid::new_v4();
        let orig = json!({ "allocated_qty": 3, "target_stock_id": stock_id });
        let bad = MediumApprovalDecisionItem {
            approval_id: Uuid::new_v4(),
            action: MediumAction::Approve,
            allocated_qty: Some(0),
            target_stock_id: None,
            kitchen_note: None,
            draft_reply_message: None,
        };
        let err = apply_medium_edits(&orig, &bad, Some(stock_id)).unwrap_err();
        assert_eq!(err.code, "VALIDATION_ERROR");
    }

    /// Live DB ACID integration test covering T-07 (concurrent FOR UPDATE stock guard),
    /// T-09 (human rejection preserves stock/mutations), and High-Risk 1-by-1 hold.
    /// Run with: `cargo test --manifest-path backend/Cargo.toml acid_approvals_t07_and_t09 -- --ignored --nocapture`
    #[tokio::test]
    #[ignore]
    async fn acid_approvals_t07_and_t09() {
        let _ = dotenvy::from_filename("../.env");
        let _ = dotenvy::dotenv();
        let config = crate::config::Config::from_env().expect("env required for DB test");
        let db = crate::db::connect(&config.database_url)
            .await
            .expect("db connect");
        let state = AppState {
            db: db.clone(),
            config: std::sync::Arc::new(config),
            http: reqwest::Client::new(),
            login_limiter: std::sync::Arc::new(crate::rate_limit::RateLimiter::new(
                10,
                std::time::Duration::from_secs(60),
            )),
            agent_limiter: std::sync::Arc::new(crate::rate_limit::RateLimiter::new(
                10,
                std::time::Duration::from_secs(60),
            )),
        };
        let session = AuthSession {
            email: state.config.demo_owner_email.clone(),
            expires_at: chrono::Utc::now() + chrono::Duration::hours(1),
        };

        // 1. Reset to clean SCENARIO_A (stock quota_total = 18)
        let _ = crate::demo::reset(
            session.clone(),
            State(state.clone()),
            Json(crate::demo::DemoResetRequest {
                scenario: crate::demo::ScenarioTag::ScenarioA,
            }),
        )
        .await
        .expect("demo reset SCENARIO_A");

        let stock_id: Uuid = sqlx::query_scalar(
            "SELECT id FROM kitchen_stocks WHERE po_slot = 'SABTU_PAGI' LIMIT 1",
        )
        .persistent(false)
        .fetch_one(&db)
        .await
        .unwrap();

        let chat_ids: Vec<Uuid> =
            sqlx::query_scalar("SELECT id FROM incoming_chats ORDER BY received_at ASC")
                .persistent(false)
                .fetch_all(&db)
                .await
                .unwrap();
        assert!(chat_ids.len() >= 4);

        let mut_ids: Vec<Uuid> =
            sqlx::query_scalar("SELECT id FROM bank_mutations ORDER BY mutation_time ASC")
                .persistent(false)
                .fetch_all(&db)
                .await
                .unwrap();
        assert!(mut_ids.len() >= 2);

        let run_id: Uuid = sqlx::query_scalar(
            "INSERT INTO agent_runs (goal_prompt, scenario_tag, run_status)
             VALUES ('ACID test run', 'SCENARIO_A', 'AWAITING_HUMAN')
             RETURNING id",
        )
        .persistent(false)
        .fetch_one(&db)
        .await
        .unwrap();

        // Create 2 MEDIUM approvals whose combined qty (10 + 10 = 20) exceeds quota_total (18)
        let ap_med_1: Uuid = sqlx::query_scalar(
            "INSERT INTO pending_approvals (
                agent_run_id, chat_id, matched_mutation_id, target_stock_id,
                risk_level, tool_name, agent_proposed_payload, agent_reasoning
             ) VALUES ($1, $2, $3, $4, 'MEDIUM', 'propose_confirm_and_allocate', $5, 'test med 1')
             RETURNING id",
        )
        .persistent(false)
        .bind(run_id)
        .bind(chat_ids[0])
        .bind(mut_ids[0])
        .bind(stock_id)
        .bind(json!({
            "allocated_qty": 10,
            "target_stock_id": stock_id,
            "kitchen_note": "Original note",
            "draft_reply_message": "Konfirmasi 10 box"
        }))
        .fetch_one(&db)
        .await
        .unwrap();

        let ap_med_2: Uuid = sqlx::query_scalar(
            "INSERT INTO pending_approvals (
                agent_run_id, chat_id, matched_mutation_id, target_stock_id,
                risk_level, tool_name, agent_proposed_payload, agent_reasoning
             ) VALUES ($1, $2, $3, $4, 'MEDIUM', 'propose_confirm_and_allocate', $5, 'test med 2')
             RETURNING id",
        )
        .persistent(false)
        .bind(run_id)
        .bind(chat_ids[1])
        .bind(mut_ids[1])
        .bind(stock_id)
        .bind(json!({
            "allocated_qty": 10,
            "target_stock_id": stock_id,
            "kitchen_note": "",
            "draft_reply_message": "Konfirmasi 10 box"
        }))
        .fetch_one(&db)
        .await
        .unwrap();

        let ap_high_hold: Uuid = sqlx::query_scalar(
            "INSERT INTO pending_approvals (
                agent_run_id, chat_id, risk_level, tool_name, agent_proposed_payload, agent_reasoning
             ) VALUES ($1, $2, 'HIGH', 'propose_fraud_hold_and_report', $3, 'test high hold')
             RETURNING id",
        )
        .persistent(false)
        .bind(run_id)
        .bind(chat_ids[2])
        .bind(json!({
            "anomaly_category": "UNVERIFIED_MUTATION",
            "claimed_amount_idr": 360000,
            "draft_hold_reply": "Pesanan ditahan untuk verifikasi."
        }))
        .fetch_one(&db)
        .await
        .unwrap();

        let ap_high_reject: Uuid = sqlx::query_scalar(
            "INSERT INTO pending_approvals (
                agent_run_id, chat_id, risk_level, tool_name, agent_proposed_payload, agent_reasoning
             ) VALUES ($1, $2, 'HIGH', 'propose_fraud_hold_and_report', $3, 'test high reject')
             RETURNING id",
        )
        .persistent(false)
        .bind(run_id)
        .bind(chat_ids[3])
        .bind(json!({
            "anomaly_category": "UNVERIFIED_MUTATION",
            "claimed_amount_idr": 180000,
            "draft_hold_reply": "Pesanan ditahan."
        }))
        .fetch_one(&db)
        .await
        .unwrap();

        // Guard: HIGH risk cannot go through batch-medium
        let bad_batch = batch_medium(
            session.clone(),
            State(state.clone()),
            Json(BatchMediumApprovalRequest {
                decisions: vec![MediumApprovalDecisionItem {
                    approval_id: ap_high_hold,
                    action: MediumAction::Approve,
                    allocated_qty: None,
                    target_stock_id: None,
                    kitchen_note: None,
                    draft_reply_message: None,
                }],
            }),
        )
        .await;
        assert_eq!(bad_batch.unwrap_err().code, "VALIDATION_ERROR");

        // T-07: Two concurrent approvals totaling 20 > 18 quota -> exactly 1 succeeds, 1 gets CONFLICT
        let req1 = batch_medium(
            session.clone(),
            State(state.clone()),
            Json(BatchMediumApprovalRequest {
                decisions: vec![MediumApprovalDecisionItem {
                    approval_id: ap_med_1,
                    action: MediumAction::Approve,
                    allocated_qty: None,
                    target_stock_id: None,
                    kitchen_note: Some("Edited note".to_string()),
                    draft_reply_message: None,
                }],
            }),
        );
        let req2 = batch_medium(
            session.clone(),
            State(state.clone()),
            Json(BatchMediumApprovalRequest {
                decisions: vec![MediumApprovalDecisionItem {
                    approval_id: ap_med_2,
                    action: MediumAction::Approve,
                    allocated_qty: None,
                    target_stock_id: None,
                    kitchen_note: None,
                    draft_reply_message: None,
                }],
            }),
        );
        let (r1, r2) = tokio::join!(req1, req2);
        let ok_count = usize::from(r1.is_ok()) + usize::from(r2.is_ok());
        assert_eq!(ok_count, 1, "T-07 failed: exactly one concurrent approval must succeed");
        let err = r1.err().or_else(|| r2.err()).unwrap();
        assert_eq!(err.code, "CONFLICT");

        let allocated_after_t07: i32 = sqlx::query_scalar(
            "SELECT quota_allocated FROM kitchen_stocks WHERE id = $1",
        )
        .persistent(false)
        .bind(stock_id)
        .fetch_one(&db)
        .await
        .unwrap();
        assert_eq!(allocated_after_t07, 10);

        // High-Risk APPROVE_HOLD -> HOLD_VERIFICATION + iasc_pdf_ready = true + stock untouched
        let hold_res = decide_high(
            session.clone(),
            State(state.clone()),
            Path(ap_high_hold),
            Json(HighApprovalDecisionRequest {
                action: HighAction::ApproveHold,
                draft_hold_reply: Some("Mohon kirim ulang bukti mutasi asli.".to_string()),
            }),
        )
        .await
        .expect("decide_high approve_hold")
        .0;
        assert!(hold_res.iasc_pdf_ready);
        assert_eq!(hold_res.decision_type, "APPROVED_WITH_EDIT");
        assert_eq!(hold_res.outbound_delivery_status, "SIMULATOR_LOGGED");

        // Double-click guard -> 409 CONFLICT
        let dup_hold = decide_high(
            session.clone(),
            State(state.clone()),
            Path(ap_high_hold),
            Json(HighApprovalDecisionRequest {
                action: HighAction::ApproveHold,
                draft_hold_reply: None,
            }),
        )
        .await;
        assert_eq!(dup_hold.unwrap_err().code, "CONFLICT");

        // T-09: High-Risk REJECT -> REJECTED_BY_HUMAN, NOT_APPLICABLE, stock untouched
        let rej_res = decide_high(
            session.clone(),
            State(state.clone()),
            Path(ap_high_reject),
            Json(HighApprovalDecisionRequest {
                action: HighAction::Reject,
                draft_hold_reply: None,
            }),
        )
        .await
        .expect("decide_high reject")
        .0;
        assert_eq!(rej_res.decision_type, "REJECTED_BY_HUMAN");
        assert_eq!(rej_res.outbound_delivery_status, "NOT_APPLICABLE");
        assert!(!rej_res.iasc_pdf_ready);

        let allocated_final: i32 = sqlx::query_scalar(
            "SELECT quota_allocated FROM kitchen_stocks WHERE id = $1",
        )
        .persistent(false)
        .bind(stock_id)
        .fetch_one(&db)
        .await
        .unwrap();
        assert_eq!(allocated_final, 10);

        // Clean up back to SCENARIO_A
        let _ = crate::demo::reset(
            session,
            State(state),
            Json(crate::demo::DemoResetRequest {
                scenario: crate::demo::ScenarioTag::ScenarioA,
            }),
        )
        .await
        .expect("final demo reset SCENARIO_A");
    }
}
