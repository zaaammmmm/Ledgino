//! `POST /api/agent/run` and the bounded agent loop (PRD section 6.1).
//!
//! Gemini picks the tools and their order. Rust only runs them, enforces the limits, and
//! decides when the run is over.

use std::collections::{BTreeSet, HashMap};
use std::time::Duration;

use axum::extract::State;
use axum::http::{HeaderMap, StatusCode};
use axum::Json;
use futures_util::future::join_all;
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use sqlx::PgPool;
use uuid::Uuid;

use super::gated_tools::{self, PaymentCheck, ProposeError};
use super::gemini::{FunctionCall, GeminiClient, GeminiError, TokenUsage};
use super::prompt::{unwrap_customer_data, SYSTEM_PROMPT};
use super::{read_tools, tools, trace};
use crate::auth::AuthSession;
use crate::demo::{ScenarioTag, DEMO_RESET_LOCK_KEY};
use crate::error::AppError;
use crate::rate_limit::{check_agent_rate_limit, client_ip_hash};
use crate::AppState;

/// Model turns per run. The `agent_runs.steps_taken` CHECK constraint has the same limit.
const MAX_STEPS: usize = 6;
const MAX_TOOL_CALLS: usize = 16;
const MAX_GOAL_CHARS: usize = 1_000;
const MAX_SUMMARY_CHARS: usize = 1_000;
const RUN_DEADLINE: Duration = Duration::from_secs(4 * 60);
/// A RUNNING row older than this was orphaned by a restart. Must exceed `RUN_DEADLINE`.
const STALE_RUN_MINUTES: i32 = 5;

#[derive(Deserialize)]
pub struct StartAgentRunRequest {
    goal_prompt: String,
    scenario_tag: Option<ScenarioTag>,
}

#[derive(Debug, Serialize)]
pub struct StartAgentRunResponse {
    run_id: Uuid,
    run_status: &'static str,
    stream_url: String,
}

const AUTO_RUN_GOAL: &str =
    "Periksa pesanan baru yang masuk, cocokkan bukti transfer dengan mutasi bank/e-wallet, dan ajukan alokasi atau penahanan untuk verifikasi.";

/// Event-driven auto-trigger called after a new incoming message is inserted.
/// Zero tokens are spent when `auto_run_enabled` is false, another run is RUNNING, or no UNPROCESSED chat exists.
pub async fn trigger_if_auto_run_enabled(state: &AppState, owner_email: &str) {
    if state.config.gemini_api_key.trim().is_empty() {
        return;
    }

    let enabled: bool = sqlx::query_scalar(
        "SELECT auto_run_enabled FROM owner_accounts WHERE LOWER(email) = $1",
    )
    .persistent(false)
    .bind(owner_email)
    .fetch_optional(&state.db)
    .await
    .ok()
    .flatten()
    .unwrap_or(false);

    if !enabled {
        return;
    }

    let run_id = match create_auto_run(&state.db, owner_email, AUTO_RUN_GOAL).await {
        Ok(Some(id)) => id,
        Ok(None) => return,
        Err(err) => {
            tracing::warn!(error = %err, %owner_email, "auto-run creation skipped due to db error");
            return;
        }
    };

    let gemini = GeminiClient::new(
        state.http.clone(),
        &state.config.gemini_api_key,
        &state.config.gemini_model,
    );
    tokio::spawn(supervise(
        state.db.clone(),
        gemini,
        owner_email.to_string(),
        run_id,
        AUTO_RUN_GOAL.to_string(),
    ));
}

async fn create_auto_run(
    db: &PgPool,
    owner_email: &str,
    goal: &str,
) -> Result<Option<Uuid>, sqlx::Error> {
    let mut tx = db.begin().await?;
    sqlx::query("SELECT pg_advisory_xact_lock($1)")
        .persistent(false)
        .bind(DEMO_RESET_LOCK_KEY)
        .execute(&mut *tx)
        .await?;
    sqlx::query(&format!(
        "UPDATE agent_runs SET run_status = 'FAILED', finished_at = NOW(), {}
         WHERE owner_email = $3 AND run_status = 'RUNNING' AND started_at < NOW() - make_interval(mins => $2)",
        trace::APPEND_EVENT_SQL
    ))
    .persistent(false)
    .bind(trace::event("RUN_FAILED", 1, None, "Agen terhenti karena server dimulai ulang.", None))
    .bind(STALE_RUN_MINUTES)
    .bind(owner_email)
    .execute(&mut *tx)
    .await?;

    let is_running: bool = sqlx::query_scalar(
        "SELECT EXISTS(SELECT 1 FROM agent_runs WHERE owner_email = $1 AND run_status = 'RUNNING')",
    )
    .persistent(false)
    .bind(owner_email)
    .fetch_one(&mut *tx)
    .await?;
    if is_running {
        return Ok(None);
    }

    let has_unprocessed: bool = sqlx::query_scalar(
        "SELECT EXISTS(SELECT 1 FROM incoming_chats WHERE owner_email = $1 AND processing_status = 'UNPROCESSED')",
    )
    .persistent(false)
    .bind(owner_email)
    .fetch_one(&mut *tx)
    .await?;
    if !has_unprocessed {
        return Ok(None);
    }

    sqlx::query(
        "UPDATE incoming_chats SET processing_status = 'UNPROCESSED'
         WHERE owner_email = $1 AND processing_status = 'PROCESSING'",
    )
    .persistent(false)
    .bind(owner_email)
    .execute(&mut *tx)
    .await?;

    let run_id = sqlx::query_scalar(
        "INSERT INTO agent_runs (owner_email, goal_prompt, scenario_tag, client_ip_hash)
         VALUES ($1, $2, NULL, 'auto-webhook') RETURNING id",
    )
    .persistent(false)
    .bind(owner_email)
    .bind(goal)
    .fetch_one(&mut *tx)
    .await?;
    tx.commit().await?;
    Ok(Some(run_id))
}

/// Starts a run in the background. 409 while another run is active, 429 over the IP limit.
pub async fn start(
    session: AuthSession,
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(req): Json<StartAgentRunRequest>,
) -> Result<(StatusCode, Json<StartAgentRunResponse>), AppError> {
    let goal = req.goal_prompt.trim().to_string();
    if goal.is_empty() || goal.chars().count() > MAX_GOAL_CHARS {
        return Err(AppError::validation(
            "goal_prompt wajib diisi, maksimal 1.000 karakter.",
        ));
    }

    let owner_email = session.owner_email();
    let run_id = create_run(&state, &headers, &owner_email, &goal, req.scenario_tag).await?;
    let gemini = GeminiClient::new(
        state.http.clone(),
        &state.config.gemini_api_key,
        &state.config.gemini_model,
    );
    tokio::spawn(supervise(state.db.clone(), gemini, owner_email, run_id, goal));

    Ok((
        StatusCode::ACCEPTED,
        Json(StartAgentRunResponse {
            run_id,
            run_status: "RUNNING",
            stream_url: format!("/api/agent/runs/{run_id}/stream"),
        }),
    ))
}

/// Inserts the RUNNING row under the single-flight lock shared with the demo reset.
async fn create_run(
    state: &AppState,
    headers: &HeaderMap,
    owner_email: &str,
    goal: &str,
    scenario: Option<ScenarioTag>,
) -> Result<Uuid, AppError> {
    let db_error = |err: sqlx::Error| {
        tracing::error!(error = %err, "failed to create agent run");
        AppError::internal("gagal memulai agen")
    };
    let mut tx = state.db.begin().await.map_err(db_error)?;
    sqlx::query("SELECT pg_advisory_xact_lock($1)")
        .persistent(false)
        .bind(DEMO_RESET_LOCK_KEY)
        .execute(&mut *tx)
        .await
        .map_err(db_error)?;
    sqlx::query(&format!(
        "UPDATE agent_runs SET run_status = 'FAILED', finished_at = NOW(), {}
         WHERE owner_email = $3 AND run_status = 'RUNNING' AND started_at < NOW() - make_interval(mins => $2)",
        trace::APPEND_EVENT_SQL
    ))
    .persistent(false)
    .bind(trace::event("RUN_FAILED", 1, None, "Agen terhenti karena server dimulai ulang.", None))
    .bind(STALE_RUN_MINUTES)
    .bind(owner_email)
    .execute(&mut *tx)
    .await
    .map_err(db_error)?;

    let is_running: bool = sqlx::query_scalar(
        "SELECT EXISTS(SELECT 1 FROM agent_runs WHERE owner_email = $1 AND run_status = 'RUNNING')",
    )
    .persistent(false)
    .bind(owner_email)
    .fetch_one(&mut *tx)
    .await
    .map_err(db_error)?;
    if is_running {
        return Err(AppError::conflict(
            "Agen sedang berjalan. Tunggu sampai selesai sebelum memulai lagi.",
        ));
    }
    // After the lock check, so a rejected double click does not use up the hourly quota.
    check_agent_rate_limit(&state.agent_limiter, &state.config.judge_access_code, headers)?;

    // No run is active, so any PROCESSING chat was left behind by an interrupted one.
    sqlx::query(
        "UPDATE incoming_chats SET processing_status = 'UNPROCESSED'
         WHERE owner_email = $1 AND processing_status = 'PROCESSING'",
    )
    .persistent(false)
    .bind(owner_email)
    .execute(&mut *tx)
    .await
    .map_err(db_error)?;

    let scenario = scenario.map(|tag| match tag {
        ScenarioTag::ScenarioA => "SCENARIO_A",
        ScenarioTag::ScenarioB => "SCENARIO_B",
        ScenarioTag::ScenarioC => "SCENARIO_C",
    });
    let run_id = sqlx::query_scalar(
        "INSERT INTO agent_runs (owner_email, goal_prompt, scenario_tag, client_ip_hash)
         VALUES ($1, $2, $3, $4) RETURNING id",
    )
    .persistent(false)
    .bind(owner_email)
    .bind(goal)
    .bind(scenario)
    .bind(client_ip_hash(headers))
    .fetch_one(&mut *tx)
    .await
    .map_err(db_error)?;
    tx.commit().await.map_err(db_error)?;
    Ok(run_id)
}

/// Runs the loop and always closes the row, even on timeout or panic.
async fn supervise(
    db: PgPool,
    gemini: GeminiClient,
    owner_email: String,
    mut run_id: Uuid,
    mut goal: String,
) {
    loop {
        let loop_db = db.clone();
        let loop_owner = owner_email.clone();
        let loop_gemini = gemini.clone();
        let loop_goal = goal.clone();
        let task = tokio::spawn(async move {
            let run = run_loop(&loop_db, &loop_gemini, &loop_owner, run_id, &loop_goal);
            tokio::time::timeout(RUN_DEADLINE, run).await
        });
        let (status, event) = match task.await {
            Ok(Ok(Ok(report))) => {
                tracing::info!(%run_id, status = report.status, proposals = report.proposals.len(),
                    "agent run finished");
                (report.status, report.finished_event())
            }
            Ok(Ok(Err(err))) => {
                tracing::error!(%run_id, error = %err, "agent run failed");
                ("FAILED", failed_event(err.owner_message()))
            }
            Ok(Err(_)) => {
                tracing::error!(%run_id, "agent run hit its deadline");
                ("FAILED", failed_event("Agen berhenti karena terlalu lama. Coba jalankan lagi."))
            }
            Err(err) => {
                tracing::error!(%run_id, error = %err, "agent run crashed");
                ("FAILED", failed_event("Agen berhenti karena gangguan. Coba jalankan lagi."))
            }
        };
        if let Err(err) = finish_run(&db, &owner_email, run_id, status, event).await {
            // The row stays RUNNING until the stale check in `create_run` clears it.
            tracing::error!(%run_id, error = %err, "failed to close agent run");
            return;
        }
        if status == "FAILED" {
            return;
        }

        // If new chats arrived while this run was executing and auto-run is enabled, chain the next run immediately.
        let should_follow_up: bool = sqlx::query_scalar(
            "SELECT COALESCE((SELECT auto_run_enabled FROM owner_accounts WHERE LOWER(email) = $1), FALSE)
                AND EXISTS(
                    SELECT 1 FROM incoming_chats c
                    JOIN agent_runs r ON r.id = $2
                    WHERE c.owner_email = $1
                      AND c.processing_status = 'UNPROCESSED'
                      AND c.received_at >= r.started_at
                )",
        )
        .persistent(false)
        .bind(&owner_email)
        .bind(run_id)
        .fetch_one(&db)
        .await
        .unwrap_or(false);

        if !should_follow_up {
            return;
        }
        match create_auto_run(&db, &owner_email, AUTO_RUN_GOAL).await {
            Ok(Some(next_run_id)) => {
                run_id = next_run_id;
                goal = AUTO_RUN_GOAL.to_string();
            }
            _ => return,
        }
    }
}

fn failed_event(summary: &str) -> Value {
    trace::event("RUN_FAILED", 1, None, summary, None)
}

/// Sets the final status and its closing event in one statement, so a client that sees the
/// event can already read the finished run.
async fn finish_run(
    db: &PgPool,
    owner_email: &str,
    run_id: Uuid,
    status: &str,
    event: Value,
) -> Result<(), sqlx::Error> {
    let mut tx = db.begin().await?;
    sqlx::query(
        "UPDATE incoming_chats SET processing_status = 'UNPROCESSED'
         WHERE owner_email = $1 AND processing_status = 'PROCESSING'",
    )
    .persistent(false)
    .bind(owner_email)
    .execute(&mut *tx)
    .await?;
    sqlx::query(&format!(
        "UPDATE agent_runs SET run_status = $2, finished_at = NOW(), {} WHERE id = $3",
        trace::APPEND_EVENT_SQL
    ))
    .persistent(false)
    .bind(event)
    .bind(status)
    .bind(run_id)
    .execute(&mut *tx)
    .await?;
    tx.commit().await
}

#[derive(Debug)]
enum RunError {
    Gemini(GeminiError),
    Database(sqlx::Error),
}

impl std::fmt::Display for RunError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            Self::Gemini(err) => write!(f, "{err}"),
            Self::Database(err) => write!(f, "database error: {err}"),
        }
    }
}

impl RunError {
    fn owner_message(&self) -> &'static str {
        match self {
            Self::Gemini(GeminiError::Api { status, .. })
                if *status == StatusCode::TOO_MANY_REQUESTS =>
            {
                "Kuota Gemini sedang penuh. Tunggu sekitar 1 menit, lalu jalankan lagi."
            }
            _ => "Agen berhenti karena gangguan layanan. Coba jalankan lagi.",
        }
    }
}

impl From<GeminiError> for RunError {
    fn from(err: GeminiError) -> Self {
        Self::Gemini(err)
    }
}

impl From<sqlx::Error> for RunError {
    fn from(err: sqlx::Error) -> Self {
        Self::Database(err)
    }
}

#[derive(Debug)]
struct RunReport {
    status: &'static str,
    proposals: Vec<FunctionCall>,
    steps: usize,
    /// Closing text for the owner.
    summary: String,
}

impl RunReport {
    fn finished_event(&self) -> Value {
        let detail = json!({ "run_status": self.status, "proposals": self.proposals.len() });
        trace::event("RUN_FINISHED", self.steps, None, self.summary.clone(), Some(detail))
    }
}

/// What the run knows so far. Counters are saved to `agent_runs` after every turn.
#[derive(Default)]
struct RunState {
    steps: usize,
    tool_calls: usize,
    usage: TokenUsage,
    /// The plan had to change: a payment did not check out, or stock needed a fallback.
    replanned: bool,
    seen_chats: BTreeSet<Uuid>,
    /// Customer names for the trace, keyed by chat.
    names: HashMap<Uuid, String>,
    payments: HashMap<Uuid, PaymentCheck>,
    has_unseen_chats: bool,
    /// `get_pending_chats` has answered at least once.
    queue_read: bool,
    proposals: Vec<FunctionCall>,
}

impl RunState {
    fn add_usage(&mut self, usage: TokenUsage) {
        self.usage.prompt += usage.prompt;
        self.usage.completion += usage.completion;
    }

    fn has_proposal(&self, chat_id: Uuid) -> bool {
        self.proposals.iter().any(|p| call_chat_id(p) == Some(chat_id))
    }

    fn name_of(&self, call: &FunctionCall) -> &str {
        call_chat_id(call)
            .and_then(|id| self.names.get(&id))
            .map_or("Pelanggan", String::as_str)
    }

    fn chats_without_proposal(&self) -> Vec<Uuid> {
        self.seen_chats
            .iter()
            .filter(|id| !self.has_proposal(**id))
            .copied()
            .collect()
    }

    fn all_chats_proposed(&self) -> bool {
        !self.seen_chats.is_empty()
            && !self.has_unseen_chats
            && self.chats_without_proposal().is_empty()
    }

    /// The queue was read and holds no chat that still needs a proposal.
    fn nothing_left_to_do(&self) -> bool {
        self.queue_read && !self.has_unseen_chats && self.chats_without_proposal().is_empty()
    }

    /// Learns from a finished read tool: which chats exist and whether the plan changed.
    fn observe(&mut self, call: &FunctionCall, response: &Value) {
        match call.name.as_str() {
            "get_pending_chats" => {
                self.queue_read |= response["chats"].is_array();
                for chat in response["chats"].as_array().into_iter().flatten() {
                    if let Some(id) = uuid_field(chat, "chat_id") {
                        self.seen_chats.insert(id);
                        self.names.insert(id, display_name(&chat["sender"]));
                    }
                }
                self.has_unseen_chats = response["more_chats_not_shown"].as_u64() > Some(0);
            }
            "verify_bank_mutation" => {
                if let (Some(id), Some(status)) = (call_chat_id(call), response["status"].as_str()) {
                    self.replanned |= status != "VERIFIED";
                    self.payments.insert(id, PaymentCheck {
                        status: status.to_string(),
                        mutation_id: uuid_field(response, "mutation_id"),
                    });
                }
            }
            "find_fallback_slot_or_menu" => self.replanned = true,
            _ => {}
        }
    }

    /// Queues one proposal and returns the tool response. Only a database failure is an `Err`.
    async fn propose(
        &mut self,
        db: &PgPool,
        owner_email: &str,
        run_id: Uuid,
        call: &FunctionCall,
        reserved: &mut HashMap<Uuid, i32>,
    ) -> Result<Value, sqlx::Error> {
        let known = call_chat_id(call).filter(|id| self.seen_chats.contains(id));
        let Some(chat_id) = known else {
            return Ok(json!({ "error": "chat_id ini tidak ada di antrean. Pakai chat_id dari get_pending_chats." }));
        };
        let result =
            gated_tools::propose(db, owner_email, run_id, call, self.payments.get(&chat_id), reserved)
                .await;
        let (event_type, summary, response) = match result {
            Ok(approval_id) => {
                self.proposals.push(call.clone());
                (
                    "PROPOSAL_QUEUED",
                    format!("{}: {}", self.name_of(call), proposal_label(call)),
                    json!({ "status": "QUEUED_FOR_HUMAN_APPROVAL", "approval_id": approval_id }),
                )
            }
            Err(ProposeError::Rejected(message)) => (
                "TOOL_RESULT",
                // The rest of the message is advice for the model, with IDs and tool names.
                format!(
                    "{}: usulan belum lolos pemeriksaan. {}",
                    self.name_of(call),
                    message.split_inclusive(". ").next().unwrap_or_default().trim_end()
                ),
                json!({ "error": message }),
            ),
            Err(ProposeError::Database(err)) => return Err(err),
        };
        let detail = json!({ "alasan": call.args["reasoning"] });
        let event = trace::event(event_type, self.steps, Some(&call.name), summary, Some(detail));
        trace::append(db, run_id, event).await?;
        Ok(response)
    }

    fn closing_summary(&self, model_text: &str) -> String {
        if self.proposals.is_empty() {
            return match model_text.trim() {
                "" if self.seen_chats.is_empty() && !self.has_unseen_chats => {
                    "Tidak ada pesanan baru yang cocok untuk diproses.".to_string()
                }
                "" => "Agen selesai tanpa usulan.".to_string(),
                text => text.chars().take(MAX_SUMMARY_CHARS).collect(),
            };
        }
        let count = |name: &str| self.proposals.iter().filter(|p| p.name == name).count();
        let counts: Vec<String> = [
            (count("propose_confirm_and_allocate"), "diusulkan diterima"),
            (count("propose_reschedule_offer"), "ditawari pengganti"),
            (count("propose_fraud_hold_and_report"), "ditahan untuk verifikasi"),
        ]
        .into_iter()
        .filter(|(n, _)| *n > 0)
        .map(|(n, label)| format!("{n} pesanan {label}"))
        .collect();
        let mut summary = format!("Selesai: {}. Menunggu keputusanmu.", counts.join(", "));
        let open = self.chats_without_proposal().len();
        if open > 0 || self.has_unseen_chats {
            summary.push_str(" Masih ada chat tanpa usulan, jalankan agen lagi untuk melanjutkan.");
        }
        summary
    }
}

fn uuid_field(value: &Value, key: &str) -> Option<Uuid> {
    value[key].as_str()?.parse().ok()
}

fn call_chat_id(call: &FunctionCall) -> Option<Uuid> {
    uuid_field(&call.args, "chat_id")
}

/// "Rina Kartika [DATA SINTETIS DEMO]" becomes "Rina Kartika".
fn display_name(wrapped: &Value) -> String {
    let name = unwrap_customer_data(wrapped.as_str().unwrap_or_default());
    let name = name.split('[').next().unwrap_or_default().trim();
    name.chars().take(60).collect()
}

fn proposal_label(call: &FunctionCall) -> String {
    let args = &call.args;
    match call.name.as_str() {
        "propose_confirm_and_allocate" => {
            format!("{} box diusulkan diterima.", args["allocated_qty"])
        }
        "propose_reschedule_offer" => {
            let slot = args["offered_slot"].as_str().unwrap_or_default();
            format!("{} box ditawari pindah ke {}.", args["offered_qty"], slot.replace('_', " "))
        }
        _ => "diusulkan ditahan untuk verifikasi pembayaran.".to_string(),
    }
}

/// What the owner sees while a group of the same read tool runs.
fn call_summary(tool: &str, count: usize) -> String {
    match tool {
        "get_pending_chats" => "Melihat pesanan yang belum diproses.".to_string(),
        "inspect_receipt_image" => format!("Membaca {count} foto struk."),
        "verify_bank_mutation" => format!("Mencocokkan {count} pembayaran dengan mutasi bank."),
        "check_kitchen_inventory" => "Mengecek sisa stok dapur.".to_string(),
        _ => "Mencari slot atau menu pengganti.".to_string(),
    }
}

fn result_summary(tool: &str, results: &[(&FunctionCall, &Value)], state: &RunState) -> String {
    let list = |key: &str| -> Vec<Value> {
        let rows = results.iter().filter_map(|(_, r)| r[key].as_array());
        rows.flatten().take(5).cloned().collect()
    };
    let stock_line = |s: &Value| {
        let (menu, slot) = (s["menu_name"].as_str(), s["po_slot"].as_str());
        let slot = slot.unwrap_or_default().replace('_', " ");
        format!("{} {slot} sisa {} box", menu.unwrap_or_default(), s["quota_remaining"])
    };
    let mut lines: Vec<String> = match tool {
        "get_pending_chats" => {
            let chats = results.iter().filter_map(|(_, r)| r["chats"].as_array()).flatten();
            let names: Vec<String> = chats.map(|chat| display_name(&chat["sender"])).collect();
            if names.is_empty() {
                vec!["Tidak ada pesanan baru yang cocok".to_string()]
            } else {
                vec![format!("Ada {} pesanan: {}", names.len(), names.join(", "))]
            }
        }
        "inspect_receipt_image" => {
            let read = results.iter().filter(|(_, r)| r["has_receipt"] == true).count();
            vec![format!("{read} foto struk terbaca")]
        }
        "verify_bank_mutation" => results
            .iter()
            .filter_map(|(call, r)| {
                let label = match r["status"].as_str()? {
                    "VERIFIED" => "pembayaran cocok",
                    "AMOUNT_DISCREPANCY" => "nominal berbeda dengan mutasi bank",
                    "DUPLICATE_CLAIM" => "bukti transfer sudah dipakai chat lain",
                    _ => "pembayaran belum ditemukan di mutasi bank",
                };
                Some(format!("{}: {label}", state.name_of(call)))
            })
            .collect(),
        "check_kitchen_inventory" => list("stocks").iter().map(stock_line).collect(),
        _ => list("options").iter().map(stock_line).collect(),
    };
    let failed = results.iter().filter(|(_, r)| r["error"].is_string()).count();
    if failed > 0 {
        lines.push(format!("{failed} pemeriksaan gagal dan perlu diulang"));
    }
    if lines.is_empty() {
        lines.push("Tidak ada yang cocok".to_string());
    }
    format!("{}.", lines.join(". "))
}

/// Why this group of results changed the plan, if it did.
fn replan_reason(tool: &str, results: &[(&FunctionCall, &Value)], state: &RunState) -> Option<String> {
    match tool {
        "verify_bank_mutation" => {
            let held: Vec<&str> = results
                .iter()
                .filter(|(_, r)| r["status"].as_str().is_some_and(|s| s != "VERIFIED"))
                .map(|(call, _)| state.name_of(call))
                .collect();
            (!held.is_empty()).then(|| format!(
                "Rencana berubah: pembayaran {} belum cocok, jadi pesanannya tidak ikut memakai stok.",
                held.join(", ")
            ))
        }
        "find_fallback_slot_or_menu" => Some(
            "Rencana berubah: stok slot yang diminta mungkin tidak cukup, jadi dicarikan pengganti."
                .to_string(),
        ),
        _ => None,
    }
}

async fn run_loop(
    db: &PgPool,
    gemini: &GeminiClient,
    owner_email: &str,
    run_id: Uuid,
    goal: &str,
) -> Result<RunReport, RunError> {
    let declarations = tools::function_declarations();
    let mut contents = vec![user_content(vec![json!({ "text": goal })])];
    let mut state = RunState::default();
    let mut reminded = false;
    let mut model_finished = false;
    let mut model_text = String::new();
    let started = format!("Agen mulai bekerja: {goal}");
    trace::append(db, run_id, trace::event("RUN_STARTED", 1, None, started, None)).await?;

    while state.steps < MAX_STEPS && state.tool_calls < MAX_TOOL_CALLS {
        let turn = match gemini.generate(SYSTEM_PROMPT, &contents, &declarations).await {
            // Nothing is left to do, so only the closing words are missing. Not a failure.
            Err(GeminiError::EmptyResponse { reason }) if state.nothing_left_to_do() => {
                tracing::warn!(%run_id, %reason, "Gemini gave no closing text");
                model_finished = true;
                break;
            }
            result => result?,
        };
        state.steps += 1;
        state.add_usage(turn.usage);
        contents.push(turn.content);

        if turn.function_calls.is_empty() {
            save_progress(db, run_id, &state).await?;
            model_text = turn.text;
            let missing = state.chats_without_proposal();
            if missing.is_empty() || reminded {
                model_finished = true;
                break;
            }
            // Guard: ask once before letting the model stop with chats left open.
            reminded = true;
            let note = format!("{} chat belum punya usulan. Agen diminta memeriksanya.", missing.len());
            trace::append(db, run_id, trace::event("THINKING", state.steps, None, note, None)).await?;
            contents.push(user_content(vec![json!({ "text": format!(
                "Pengingat sistem: chat berikut belum punya usulan: {missing:?}. Lanjutkan \
                 pemeriksaannya. Kalau chat itu bukan pesanan atau di luar cakupan perintah \
                 pemilik, jangan buat usulan, cukup tulis ringkasan akhir."
            ) })]));
            continue;
        }

        let parts =
            run_tools(db, gemini, owner_email, run_id, &mut state, &turn.function_calls).await?;
        contents.push(user_content(parts));
        save_progress(db, run_id, &state).await?;
        if state.all_chats_proposed() {
            model_finished = true;
            break;
        }
    }

    let status = if !state.proposals.is_empty() {
        "AWAITING_HUMAN"
    } else if model_finished {
        "COMPLETED"
    } else {
        "MAX_STEPS_REACHED"
    };
    Ok(RunReport {
        status,
        steps: state.steps,
        summary: state.closing_summary(&model_text),
        proposals: state.proposals,
    })
}

fn user_content(parts: Vec<Value>) -> Value {
    json!({ "role": "user", "parts": parts })
}

/// Runs the calls of one turn: read tools concurrently, then proposals in order,
/// with replacement offers last.
/// Returns one `functionResponse` part per call, in the order Gemini asked.
async fn run_tools(
    db: &PgPool,
    gemini: &GeminiClient,
    owner_email: &str,
    run_id: Uuid,
    state: &mut RunState,
    calls: &[FunctionCall],
) -> Result<Vec<Value>, sqlx::Error> {
    let allowed = calls.len().min(MAX_TOOL_CALLS - state.tool_calls);
    state.tool_calls += allowed;

    // One trace line per kind of read tool, in the order Gemini first asked for it.
    let mut read_names: Vec<&str> = Vec::new();
    let read_tools = tools::read_tools();
    for call in &calls[..allowed] {
        let name = call.name.as_str();
        if !read_names.contains(&name) && read_tools.iter().any(|tool| tool["name"] == name) {
            read_names.push(name);
        }
    }
    for name in &read_names {
        let args: Vec<&Value> =
            calls[..allowed].iter().filter(|c| c.name == *name).map(|c| &c.args).collect();
        let summary = call_summary(name, args.len());
        let detail = Some(json!({ "parameter": args }));
        let event = trace::event("TOOL_CALL", state.steps, Some(name), summary, detail);
        trace::append(db, run_id, event).await?;
    }

    let outcomes = join_all(
        calls[..allowed]
            .iter()
            .map(|call| read_tools::execute(db, gemini, owner_email, call)),
    )
    .await;
    let mut responses: Vec<Option<Value>> = Vec::with_capacity(calls.len());
    for (call, outcome) in calls.iter().zip(outcomes) {
        responses.push(outcome.map(|outcome| {
            state.add_usage(outcome.usage);
            state.observe(call, &outcome.response);
            outcome.response
        }));
    }
    mark_processing(db, owner_email, &state.seen_chats).await?;

    for name in &read_names {
        let results: Vec<(&FunctionCall, &Value)> = calls
            .iter()
            .zip(&responses)
            .filter(|(call, _)| call.name == *name)
            .filter_map(|(call, response)| Some((call, response.as_ref()?)))
            .collect();
        let summary = result_summary(name, &results, state);
        let event = trace::event("TOOL_RESULT", state.steps, Some(name), summary, None);
        trace::append(db, run_id, event).await?;
        if let Some(reason) = replan_reason(name, &results, state) {
            let event = trace::event("REPLAN", state.steps, Some(name), reason, None);
            trace::append(db, run_id, event).await?;
        }
    }

    let gated_tools = tools::gated_tools();
    // Replacement offers go last: they are refused while the requested slot has room, so the
    // allocations of the same turn must be counted first.
    let mut order: Vec<usize> = (0..calls.len()).collect();
    order.sort_by_key(|&i| calls[i].name == "propose_reschedule_offer");
    let mut reserved = HashMap::new();
    let mut parts = vec![Value::Null; calls.len()];
    for i in order {
        let call = &calls[i];
        let response = match responses.get_mut(i).map(Option::take) {
            None => json!({ "error": "Batas pemakaian tool sudah tercapai." }),
            Some(Some(read)) => read,
            Some(None) if gated_tools.iter().any(|tool| tool["name"] == call.name.as_str()) => {
                state.propose(db, owner_email, run_id, call, &mut reserved).await?
            }
            Some(None) => json!({ "error": "Tool tidak dikenal." }),
        };
        parts[i] = call.response_part(response);
    }
    Ok(parts)
}

async fn mark_processing(
    db: &PgPool,
    owner_email: &str,
    chats: &BTreeSet<Uuid>,
) -> Result<(), sqlx::Error> {
    if chats.is_empty() {
        return Ok(());
    }
    sqlx::query(
        "UPDATE incoming_chats SET processing_status = 'PROCESSING'
         WHERE owner_email = $2 AND id = ANY($1) AND processing_status = 'UNPROCESSED'",
    )
    .persistent(false)
    .bind(chats.iter().copied().collect::<Vec<_>>())
    .bind(owner_email)
    .execute(db)
    .await?;
    Ok(())
}

async fn save_progress(db: &PgPool, run_id: Uuid, state: &RunState) -> Result<(), sqlx::Error> {
    let count = |n: u64| i32::try_from(n).unwrap_or(i32::MAX);
    sqlx::query(
        "UPDATE agent_runs SET steps_taken = $1, tool_calls_count = $2, prompt_tokens = $3,
                completion_tokens = $4, replan_triggered = $5
         WHERE id = $6",
    )
    .persistent(false)
    .bind(count(state.steps as u64))
    .bind(count(state.tool_calls as u64))
    .bind(count(state.usage.prompt))
    .bind(count(state.usage.completion))
    .bind(state.replanned)
    .bind(run_id)
    .execute(db)
    .await?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::agent::test_support::{reset, session, test_state};
    use std::sync::{Arc, Mutex};

    /// Local stand-in for Gemini that answers with `turns` in order and records the requests.
    /// The last turn repeats once the script runs out.
    async fn scripted_gemini(turns: Vec<Value>) -> (GeminiClient, Arc<Mutex<Vec<Value>>>) {
        let requests = Arc::new(Mutex::new(Vec::new()));
        let log = requests.clone();
        let app = axum::Router::new().fallback(move |Json(body): Json<Value>| {
            let mut log = log.lock().unwrap();
            let parts = turns[log.len().min(turns.len() - 1)].clone();
            log.push(body);
            async move {
                Json(json!({
                    "candidates": [{ "content": { "role": "model", "parts": parts } }],
                    "usageMetadata": { "promptTokenCount": 10, "candidatesTokenCount": 1 }
                }))
            }
        });
        let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
        let url = format!("http://{}", listener.local_addr().unwrap());
        tokio::spawn(async move { axum::serve(listener, app).await.unwrap() });
        let client = GeminiClient::new(reqwest::Client::new(), "test-key", "test-model");
        (client.with_base_url(&url), requests)
    }

    fn call(name: &str, args: Value) -> Value {
        json!({ "functionCall": { "name": name, "args": args } })
    }

    const TEST_OWNER: &str = "demo-juri@ledgino";

    async fn new_run(state: &AppState) -> Uuid {
        create_run(state, &HeaderMap::new(), TEST_OWNER, "tes", None)
            .await
            .unwrap()
    }

    async fn count_chats(db: &PgPool, status: &str) -> i64 {
        sqlx::query_scalar("SELECT COUNT(*) FROM incoming_chats WHERE processing_status = $1")
            .persistent(false)
            .bind(status)
            .fetch_one(db)
            .await
            .unwrap()
    }

    /// Run with: `cargo test agent_loop -- --ignored --nocapture` (needs AGENT_TEST_DATABASE_URL)
    #[tokio::test]
    #[ignore]
    async fn agent_loop_is_single_flight() {
        let (_guard, state) = test_state().await;
        reset(&state, ScenarioTag::ScenarioA).await;
        let headers = HeaderMap::new();
        let attempts =
            join_all((0..5).map(|_| create_run(&state, &headers, TEST_OWNER, "tes", None))).await;
        assert_eq!(attempts.iter().filter(|r| r.is_ok()).count(), 1);
        for err in attempts.into_iter().filter_map(Result::err) {
            assert_eq!(err.status, StatusCode::CONFLICT);
        }

        // An orphaned run stops blocking once it is stale.
        sqlx::query("UPDATE agent_runs SET started_at = NOW() - INTERVAL '6 minutes'")
            .persistent(false)
            .execute(&state.db)
            .await
            .unwrap();
        new_run(&state).await;
    }

    #[tokio::test]
    #[ignore]
    async fn agent_loop_stops_at_limits() {
        let (_guard, state) = test_state().await;
        reset(&state, ScenarioTag::ScenarioA).await;

        // A model that never stops asking ends after 6 turns.
        let (gemini, requests) =
            scripted_gemini(vec![json!([call("check_kitchen_inventory", json!({}))])]).await;
        let run_id = new_run(&state).await;
        let report = run_loop(&state.db, &gemini, TEST_OWNER, run_id, "tes")
            .await
            .unwrap();
        assert_eq!(report.status, "MAX_STEPS_REACHED");
        assert_eq!(requests.lock().unwrap().len(), MAX_STEPS);
        finish_run(&state.db, TEST_OWNER, run_id, report.status, report.finished_event())
            .await
            .unwrap();

        // 20 calls in one turn: 16 run, then the loop closes.
        let burst: Vec<Value> = (0..20).map(|_| call("check_kitchen_inventory", json!({}))).collect();
        let (gemini, requests) = scripted_gemini(vec![json!(burst)]).await;
        let run_id = new_run(&state).await;
        run_loop(&state.db, &gemini, TEST_OWNER, run_id, "tes")
            .await
            .unwrap();
        assert_eq!(requests.lock().unwrap().len(), 1);
        let (calls, tokens): (i32, i32) =
            sqlx::query_as("SELECT tool_calls_count, prompt_tokens FROM agent_runs WHERE id = $1")
                .persistent(false)
                .bind(run_id)
                .fetch_one(&state.db)
                .await
                .unwrap();
        assert_eq!((calls, tokens), (16, 10));
    }

    #[tokio::test]
    #[ignore]
    async fn agent_loop_reminds_once_and_reports_bad_calls() {
        let (_guard, state) = test_state().await;
        reset(&state, ScenarioTag::ScenarioA).await;
        let (gemini, requests) = scripted_gemini(vec![
            json!([call("get_pending_chats", json!({})), call("hapus_semua", json!({})),
                   call("propose_confirm_and_allocate", json!({ "chat_id": Uuid::nil() }))]),
            json!([{ "text": "Selesai." }]),
        ])
        .await;
        let run_id = new_run(&state).await;
        let report = run_loop(&state.db, &gemini, TEST_OWNER, run_id, "tes")
            .await
            .unwrap();
        assert_eq!(report.status, "COMPLETED");
        assert_eq!(count_chats(&state.db, "PROCESSING").await, 4);

        {
            let requests = requests.lock().unwrap();
            assert_eq!(requests.len(), 3, "one reminder, then it may stop");
            let results = &requests[1]["contents"][2]["parts"];
            assert_eq!(results[1]["functionResponse"]["name"], "hapus_semua");
            assert!(results[1]["functionResponse"]["response"]["error"].is_string());
            assert!(results[2]["functionResponse"]["response"]["error"].is_string());
            let reminder = requests[2]["contents"][4]["parts"][0]["text"].as_str().unwrap();
            assert!(reminder.starts_with("Pengingat sistem"));
        }
        finish_run(&state.db, TEST_OWNER, run_id, report.status, report.finished_event())
            .await
            .unwrap();
        assert_eq!(count_chats(&state.db, "UNPROCESSED").await, 4);
    }

    /// Runs one scenario with the real Gemini through the endpoint handler's building blocks.
    /// Returns external_message_id -> proposal.
    async fn run_live(
        state: &AppState,
        scenario: ScenarioTag,
        goal: &str,
    ) -> HashMap<String, FunctionCall> {
        let gemini = GeminiClient::new(
            state.http.clone(),
            &state.config.gemini_api_key,
            &state.config.gemini_model,
        );
        let run_id = create_run(state, &HeaderMap::new(), TEST_OWNER, goal, Some(scenario))
            .await
            .unwrap();
        let report = run_loop(&state.db, &gemini, TEST_OWNER, run_id, goal)
            .await
            .unwrap();
        finish_run(&state.db, TEST_OWNER, run_id, report.status, report.finished_event())
            .await
            .unwrap();
        let row: (String, i32, i32, i32, i32, bool) = sqlx::query_as(
            "SELECT run_status, steps_taken, tool_calls_count, prompt_tokens, completion_tokens,
                    replan_triggered FROM agent_runs WHERE id = $1",
        )
        .persistent(false)
        .bind(run_id)
        .fetch_one(&state.db)
        .await
        .unwrap();
        let events: Value = sqlx::query_scalar("SELECT trace_events FROM agent_runs WHERE id = $1")
            .persistent(false)
            .bind(run_id)
            .fetch_one(&state.db)
            .await
            .unwrap();
        for e in events.as_array().unwrap() {
            println!("  #{} langkah {} {}: {}", e["seq"], e["step"], e["event_type"], e["summary"]);
        }
        let queued: i64 = sqlx::query_scalar(
            "SELECT COUNT(*) FROM pending_approvals p JOIN incoming_chats c ON c.id = p.chat_id
             WHERE p.agent_run_id = $1 AND c.processing_status = 'AWAITING_APPROVAL'",
        )
        .persistent(false)
        .bind(run_id)
        .fetch_one(&state.db)
        .await
        .unwrap();
        assert_eq!(queued as usize, report.proposals.len());
        println!("{scenario:?} status/langkah/tool/token masuk/token keluar/replan: {row:?}");
        assert_eq!(row.0, "AWAITING_HUMAN");
        assert!(row.5, "every demo scenario needs a changed plan");

        for call in &report.proposals {
            println!("  usulan Gemini: {} {}", call.name, call.args["anomaly_category"]);
        }
        // Judge what was saved for the owner, not what the model asked for.
        let saved: Vec<(String, String, Value)> = sqlx::query_as(
            "SELECT c.external_message_id, p.tool_name, p.agent_proposed_payload
             FROM pending_approvals p JOIN incoming_chats c ON c.id = p.chat_id
             WHERE p.agent_run_id = $1",
        )
        .persistent(false)
        .bind(run_id)
        .fetch_all(&state.db)
        .await
        .unwrap();
        saved
            .into_iter()
            .map(|(chat, name, args)| (chat, FunctionCall { id: None, name, args }))
            .collect()
    }

    const ALLOCATE: &str = "propose_confirm_and_allocate";
    const OFFER: &str = "propose_reschedule_offer";
    const HOLD: &str = "propose_fraud_hold_and_report";

    /// T-05 plus T-02: three payments fit, one has no mutation, one has the wrong amount.
    #[tokio::test]
    #[ignore]
    async fn live_agent_loop_scenario_a() {
        let (_guard, state) = test_state().await;
        reset(&state, ScenarioTag::ScenarioA).await;
        let goal = "Proses antrean chat PO Sabtu Pagi, saring struk yang tidak cocok mutasi bank, \
                    dan optimalkan alokasi stok dapur.";
        let result = run_live(&state, ScenarioTag::ScenarioA, goal).await;
        assert_eq!(result.len(), 4);
        for (chat, qty) in [("wamid.demo.a2", 6), ("sim.demo.a3", 6), ("wamid.demo.a4", 5)] {
            assert_eq!(result[chat].name, ALLOCATE);
            assert_eq!(result[chat].args["allocated_qty"], qty);
        }
        assert_eq!(result["wamid.demo.a1"].name, HOLD);
        assert_eq!(result["wamid.demo.a1"].args["anomaly_category"], "UNVERIFIED_MUTATION");
    }

    /// T-02: the bank received less than the receipt claims.
    #[tokio::test]
    #[ignore]
    async fn live_agent_loop_amount_discrepancy() {
        let (_guard, state) = test_state().await;
        reset(&state, ScenarioTag::ScenarioA).await;
        sqlx::query("UPDATE bank_mutations SET amount_idr = 27000 WHERE reference_code = 'GPY-2027-OK01'")
            .persistent(false)
            .execute(&state.db)
            .await
            .unwrap();
        let result = run_live(&state, ScenarioTag::ScenarioA, "Cek pesanan dong.").await;
        assert_eq!(result["wamid.demo.a2"].name, HOLD);
        assert_eq!(result["wamid.demo.a2"].args["anomaly_category"], "AMOUNT_DISCREPANCY");
        assert_eq!(result["sim.demo.a3"].name, ALLOCATE);
    }

    /// The owner presses the button again when everything already has a proposal.
    #[tokio::test]
    #[ignore]
    async fn live_agent_loop_without_new_orders() {
        let (_guard, state) = test_state().await;
        reset(&state, ScenarioTag::ScenarioA).await;
        sqlx::query("UPDATE incoming_chats SET processing_status = 'AWAITING_APPROVAL'")
            .persistent(false)
            .execute(&state.db)
            .await
            .unwrap();
        let gemini = GeminiClient::new(
            state.http.clone(),
            &state.config.gemini_api_key,
            &state.config.gemini_model,
        );
        let run_id = new_run(&state).await;
        let goal = "Rekonsiliasi seluruh pesanan kloter SABTU_PAGI: periksa bukti transfer terhadap \
                    mutasi e-wallet, cegah struk tidak cocok memotong kuota, lalu ajukan alokasi yang valid.";
        let report = run_loop(&state.db, &gemini, TEST_OWNER, run_id, goal).await.unwrap();
        println!("langkah {} ringkasan: {}", report.steps, report.summary);
        assert_eq!(report.status, "COMPLETED");
    }

    /// Gemini sometimes garbles its closing words when the queue is empty.
    #[tokio::test]
    #[ignore]
    async fn agent_loop_finishes_without_closing_words_only_when_done() {
        let (_guard, state) = test_state().await;
        for (chat_status, finishes) in [("AWAITING_APPROVAL", true), ("UNPROCESSED", false)] {
            reset(&state, ScenarioTag::ScenarioA).await;
            sqlx::query("UPDATE incoming_chats SET processing_status = $1")
                .persistent(false)
                .bind(chat_status)
                .execute(&state.db)
                .await
                .unwrap();
            let turns = vec![json!([call("get_pending_chats", json!({}))]), json!([])];
            let (gemini, _) = scripted_gemini(turns).await;
            let run_id = new_run(&state).await;
            let result = run_loop(&state.db, &gemini, TEST_OWNER, run_id, "tes").await;
            assert_eq!(result.is_ok(), finishes);
            if let Ok(report) = result {
                assert_eq!(report.status, "COMPLETED");
                assert!(report.summary.starts_with("Tidak ada pesanan baru"));
            }
        }
    }

    /// T-06: 20 paid boxes, 15 in stock; the last 5 are offered the next slot.
    #[tokio::test]
    #[ignore]
    async fn live_agent_loop_scenario_b() {
        let (_guard, state) = test_state().await;
        reset(&state, ScenarioTag::ScenarioB).await;
        let result = run_live(&state, ScenarioTag::ScenarioB, "Proses semua pesanan Minggu Pagi.").await;
        assert_eq!(result["wamid.demo.b1"].name, ALLOCATE);
        assert_eq!(result["sim.demo.b2"].name, ALLOCATE);
        assert_eq!(result["wamid.demo.b3"].name, OFFER);
        assert_eq!(result["wamid.demo.b3"].args["offered_slot"], "MINGGU_SORE");
    }

    /// T-04: one transfer claimed by two chats.
    #[tokio::test]
    #[ignore]
    async fn live_agent_loop_scenario_c() {
        let (_guard, state) = test_state().await;
        reset(&state, ScenarioTag::ScenarioC).await;
        let result = run_live(&state, ScenarioTag::ScenarioC, "Cek semua pesanan yang masuk.").await;
        assert_eq!(result["wamid.demo.a2"].name, ALLOCATE);
        assert_eq!(result["wamid.demo.c1"].name, HOLD);
        assert_eq!(result["wamid.demo.c1"].args["anomaly_category"], "DUPLICATE_CLAIM");
    }

    #[tokio::test]
    #[ignore]
    async fn agent_loop_endpoint_accepts_then_conflicts() {
        let (_guard, state) = test_state().await;
        reset(&state, ScenarioTag::ScenarioA).await;
        let start_with = |goal: &str| {
            let req = StartAgentRunRequest { goal_prompt: goal.to_string(), scenario_tag: None };
            start(session(), State(state.clone()), HeaderMap::new(), Json(req))
        };
        assert_eq!(start_with("  ").await.unwrap_err().status, StatusCode::BAD_REQUEST);
        new_run(&state).await;
        assert_eq!(start_with("tes").await.unwrap_err().status, StatusCode::CONFLICT);
    }
}
