//! `POST /api/agent/run` and the bounded agent loop (PRD section 6.1).
//!
//! Gemini picks the tools and their order. Rust only runs them, enforces the limits, and
//! decides when the run is over.

use std::collections::{BTreeSet, HashSet};
use std::time::Duration;

use axum::extract::State;
use axum::http::{HeaderMap, StatusCode};
use axum::Json;
use futures_util::future::join_all;
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use sqlx::PgPool;
use uuid::Uuid;

use super::gemini::{FunctionCall, GeminiClient, GeminiError, TokenUsage};
use super::prompt::SYSTEM_PROMPT;
use super::{read_tools, tools};
use crate::auth::AuthSession;
use crate::demo::{ScenarioTag, DEMO_RESET_LOCK_KEY};
use crate::error::AppError;
use crate::rate_limit::{check_agent_rate_limit, client_ip_hash};
use crate::AppState;

/// Model turns per run. The `agent_runs.steps_taken` CHECK constraint has the same limit.
const MAX_STEPS: usize = 6;
const MAX_TOOL_CALLS: usize = 16;
const MAX_GOAL_CHARS: usize = 1_000;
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

/// Starts a run in the background. 409 while another run is active, 429 over the IP limit.
pub async fn start(
    _session: AuthSession,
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

    let run_id = create_run(&state, &headers, &goal, req.scenario_tag).await?;
    let gemini = GeminiClient::new(
        state.http.clone(),
        &state.config.gemini_api_key,
        &state.config.gemini_model,
    );
    tokio::spawn(supervise(state.db.clone(), gemini, run_id, goal));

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
    sqlx::query(
        "UPDATE agent_runs SET run_status = 'FAILED', finished_at = NOW()
         WHERE run_status = 'RUNNING' AND started_at < NOW() - make_interval(mins => $1)",
    )
    .persistent(false)
    .bind(STALE_RUN_MINUTES)
    .execute(&mut *tx)
    .await
    .map_err(db_error)?;

    let is_running: bool =
        sqlx::query_scalar("SELECT EXISTS(SELECT 1 FROM agent_runs WHERE run_status = 'RUNNING')")
            .persistent(false)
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
         WHERE processing_status = 'PROCESSING'",
    )
    .persistent(false)
    .execute(&mut *tx)
    .await
    .map_err(db_error)?;

    let scenario = scenario.map(|tag| match tag {
        ScenarioTag::ScenarioA => "SCENARIO_A",
        ScenarioTag::ScenarioB => "SCENARIO_B",
        ScenarioTag::ScenarioC => "SCENARIO_C",
    });
    let run_id = sqlx::query_scalar(
        "INSERT INTO agent_runs (goal_prompt, scenario_tag, client_ip_hash)
         VALUES ($1, $2, $3) RETURNING id",
    )
    .persistent(false)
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
async fn supervise(db: PgPool, gemini: GeminiClient, run_id: Uuid, goal: String) {
    let loop_db = db.clone();
    let task = tokio::spawn(async move {
        let run = run_loop(&loop_db, &gemini, run_id, &goal);
        tokio::time::timeout(RUN_DEADLINE, run).await
    });
    let status = match task.await {
        Ok(Ok(Ok(report))) => {
            tracing::info!(%run_id, status = report.status, proposals = report.proposals.len(),
                "agent run finished");
            report.status
        }
        Ok(Ok(Err(err))) => {
            tracing::error!(%run_id, error = %err, "agent run failed");
            "FAILED"
        }
        Ok(Err(_)) => {
            tracing::error!(%run_id, "agent run hit its deadline");
            "FAILED"
        }
        Err(err) => {
            tracing::error!(%run_id, error = %err, "agent run crashed");
            "FAILED"
        }
    };
    if let Err(err) = finish_run(&db, run_id, status).await {
        // The row stays RUNNING until the stale check in `create_run` clears it.
        tracing::error!(%run_id, error = %err, "failed to close agent run");
    }
}

async fn finish_run(db: &PgPool, run_id: Uuid, status: &str) -> Result<(), sqlx::Error> {
    let mut tx = db.begin().await?;
    sqlx::query(
        "UPDATE incoming_chats SET processing_status = 'UNPROCESSED'
         WHERE processing_status = 'PROCESSING'",
    )
    .persistent(false)
    .execute(&mut *tx)
    .await?;
    sqlx::query("UPDATE agent_runs SET run_status = $1, finished_at = NOW() WHERE id = $2")
        .persistent(false)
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
    proposed_chats: HashSet<Uuid>,
    has_unseen_chats: bool,
    proposals: Vec<FunctionCall>,
}

impl RunState {
    fn add_usage(&mut self, usage: TokenUsage) {
        self.usage.prompt += usage.prompt;
        self.usage.completion += usage.completion;
    }

    fn chats_without_proposal(&self) -> Vec<Uuid> {
        self.seen_chats
            .iter()
            .filter(|id| !self.proposed_chats.contains(id))
            .copied()
            .collect()
    }

    fn all_chats_proposed(&self) -> bool {
        !self.seen_chats.is_empty()
            && !self.has_unseen_chats
            && self.chats_without_proposal().is_empty()
    }

    /// Learns from a finished read tool: which chats exist and whether the plan changed.
    fn observe(&mut self, call: &FunctionCall, response: &Value) {
        match call.name.as_str() {
            "get_pending_chats" => {
                let ids = response["chats"].as_array().into_iter().flatten();
                self.seen_chats
                    .extend(ids.filter_map(|c| c["chat_id"].as_str()?.parse::<Uuid>().ok()));
                self.has_unseen_chats = response["more_chats_not_shown"].as_u64() > Some(0);
            }
            "verify_bank_mutation" => {
                self.replanned |= response["status"].as_str().is_some_and(|s| s != "VERIFIED");
            }
            "find_fallback_slot_or_menu" => self.replanned = true,
            _ => {}
        }
    }

    /// Accepts one proposal per known chat.
    // TODO(#19): validate against PostgreSQL and insert into pending_approvals.
    fn propose(&mut self, call: &FunctionCall) -> Value {
        let chat_id = call.args["chat_id"].as_str().and_then(|s| s.parse().ok());
        match chat_id {
            Some(id) if !self.seen_chats.contains(&id) => {
                json!({ "error": "chat_id ini tidak ada di antrean. Pakai chat_id dari get_pending_chats." })
            }
            Some(id) if !self.proposed_chats.insert(id) => {
                json!({ "error": "Chat ini sudah punya usulan." })
            }
            Some(_) => {
                self.proposals.push(call.clone());
                json!({ "status": "QUEUED_FOR_HUMAN_APPROVAL" })
            }
            None => json!({ "error": "chat_id wajib berupa UUID." }),
        }
    }
}

async fn run_loop(
    db: &PgPool,
    gemini: &GeminiClient,
    run_id: Uuid,
    goal: &str,
) -> Result<RunReport, RunError> {
    let declarations = tools::function_declarations();
    let mut contents = vec![user_content(vec![json!({ "text": goal })])];
    let mut state = RunState::default();
    let mut reminded = false;
    let mut model_finished = false;

    while state.steps < MAX_STEPS && state.tool_calls < MAX_TOOL_CALLS {
        let turn = gemini.generate(SYSTEM_PROMPT, &contents, &declarations).await?;
        state.steps += 1;
        state.add_usage(turn.usage);
        contents.push(turn.content);

        if turn.function_calls.is_empty() {
            save_progress(db, run_id, &state).await?;
            let missing = state.chats_without_proposal();
            if missing.is_empty() || reminded {
                model_finished = true;
                break;
            }
            // Guard: ask once before letting the model stop with chats left open.
            reminded = true;
            contents.push(user_content(vec![json!({ "text": format!(
                "Pengingat sistem: chat berikut belum punya usulan: {missing:?}. Lanjutkan \
                 pemeriksaannya. Kalau chat itu bukan pesanan atau di luar cakupan perintah \
                 pemilik, jangan buat usulan, cukup tulis ringkasan akhir."
            ) })]));
            continue;
        }

        let parts = run_tools(db, gemini, &mut state, &turn.function_calls).await?;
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
        proposals: state.proposals,
    })
}

fn user_content(parts: Vec<Value>) -> Value {
    json!({ "role": "user", "parts": parts })
}

/// Runs the calls of one turn: read tools concurrently, then proposals in order.
/// Returns one `functionResponse` part per call, in the order Gemini asked.
async fn run_tools(
    db: &PgPool,
    gemini: &GeminiClient,
    state: &mut RunState,
    calls: &[FunctionCall],
) -> Result<Vec<Value>, sqlx::Error> {
    let allowed = calls.len().min(MAX_TOOL_CALLS - state.tool_calls);
    state.tool_calls += allowed;

    let outcomes = join_all(
        calls[..allowed]
            .iter()
            .map(|call| read_tools::execute(db, gemini, call)),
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
    mark_processing(db, &state.seen_chats).await?;

    let is_gated = |name: &str| tools::gated_tools().iter().any(|tool| tool["name"] == name);
    let parts = calls
        .iter()
        .enumerate()
        .map(|(i, call)| {
            let response = match responses.get_mut(i) {
                None => json!({ "error": "Batas pemakaian tool sudah tercapai." }),
                Some(read) => read.take().unwrap_or_else(|| {
                    if is_gated(&call.name) {
                        state.propose(call)
                    } else {
                        json!({ "error": "Tool tidak dikenal." })
                    }
                }),
            };
            call.response_part(response)
        })
        .collect();
    Ok(parts)
}

async fn mark_processing(db: &PgPool, chats: &BTreeSet<Uuid>) -> Result<(), sqlx::Error> {
    if chats.is_empty() {
        return Ok(());
    }
    sqlx::query(
        "UPDATE incoming_chats SET processing_status = 'PROCESSING'
         WHERE id = ANY($1) AND processing_status = 'UNPROCESSED'",
    )
    .persistent(false)
    .bind(chats.iter().copied().collect::<Vec<_>>())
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
    use std::collections::HashMap;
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

    async fn new_run(state: &AppState) -> Uuid {
        create_run(state, &HeaderMap::new(), "tes", None).await.unwrap()
    }

    async fn count_chats(db: &PgPool, status: &str) -> i64 {
        sqlx::query_scalar("SELECT COUNT(*) FROM incoming_chats WHERE processing_status = $1")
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
        let attempts = join_all((0..5).map(|_| create_run(&state, &headers, "tes", None))).await;
        assert_eq!(attempts.iter().filter(|r| r.is_ok()).count(), 1);
        for err in attempts.into_iter().filter_map(Result::err) {
            assert_eq!(err.status, StatusCode::CONFLICT);
        }

        // An orphaned run stops blocking once it is stale.
        sqlx::query("UPDATE agent_runs SET started_at = NOW() - INTERVAL '6 minutes'")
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
        let report = run_loop(&state.db, &gemini, run_id, "tes").await.unwrap();
        assert_eq!(report.status, "MAX_STEPS_REACHED");
        assert_eq!(requests.lock().unwrap().len(), MAX_STEPS);
        finish_run(&state.db, run_id, report.status).await.unwrap();

        // 20 calls in one turn: 16 run, then the loop closes.
        let burst: Vec<Value> = (0..20).map(|_| call("check_kitchen_inventory", json!({}))).collect();
        let (gemini, requests) = scripted_gemini(vec![json!(burst)]).await;
        let run_id = new_run(&state).await;
        run_loop(&state.db, &gemini, run_id, "tes").await.unwrap();
        assert_eq!(requests.lock().unwrap().len(), 1);
        let (calls, tokens): (i32, i32) =
            sqlx::query_as("SELECT tool_calls_count, prompt_tokens FROM agent_runs WHERE id = $1")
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
        let report = run_loop(&state.db, &gemini, run_id, "tes").await.unwrap();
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
        finish_run(&state.db, run_id, report.status).await.unwrap();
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
        let run_id = create_run(state, &HeaderMap::new(), goal, Some(scenario)).await.unwrap();
        let report = run_loop(&state.db, &gemini, run_id, goal).await.unwrap();
        finish_run(&state.db, run_id, report.status).await.unwrap();
        let row: (String, i32, i32, i32, i32, bool) = sqlx::query_as(
            "SELECT run_status, steps_taken, tool_calls_count, prompt_tokens, completion_tokens,
                    replan_triggered FROM agent_runs WHERE id = $1",
        )
        .bind(run_id)
        .fetch_one(&state.db)
        .await
        .unwrap();
        println!("{scenario:?} status/langkah/tool/token masuk/token keluar/replan: {row:?}");
        assert_eq!(row.0, "AWAITING_HUMAN");
        assert!(row.5, "every demo scenario needs a changed plan");

        let mut by_chat = HashMap::new();
        for proposal in report.proposals {
            let id: Uuid = proposal.args["chat_id"].as_str().unwrap().parse().unwrap();
            let external: String =
                sqlx::query_scalar("SELECT external_message_id FROM incoming_chats WHERE id = $1")
                    .bind(id)
                    .fetch_one(&state.db)
                    .await
                    .unwrap();
            println!("  {external}: {} {}", proposal.name, proposal.args["reasoning"]);
            by_chat.insert(external, proposal);
        }
        by_chat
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
        for (chat, qty) in [("sim-sba-001", 6), ("sim-sba-002", 5), ("sim-sba-004", 6)] {
            assert_eq!(result[chat].name, ALLOCATE);
            assert_eq!(result[chat].args["allocated_qty"], qty);
        }
        assert_eq!(result["sim-sba-003"].name, HOLD);
        assert_eq!(result["sim-sba-003"].args["anomaly_category"], "UNVERIFIED_MUTATION");
    }

    /// T-02: the bank received less than the receipt claims.
    #[tokio::test]
    #[ignore]
    async fn live_agent_loop_amount_discrepancy() {
        let (_guard, state) = test_state().await;
        reset(&state, ScenarioTag::ScenarioA).await;
        sqlx::query("UPDATE bank_mutations SET amount_idr = 27000 WHERE reference_code = 'REF-SBA-001'")
            .execute(&state.db)
            .await
            .unwrap();
        let result = run_live(&state, ScenarioTag::ScenarioA, "Cek pesanan dong.").await;
        assert_eq!(result["sim-sba-001"].name, HOLD);
        assert_eq!(result["sim-sba-001"].args["anomaly_category"], "AMOUNT_DISCREPANCY");
        assert_eq!(result["sim-sba-002"].name, ALLOCATE);
    }

    /// T-06: 20 paid boxes, 15 in stock; the last 5 are offered the next slot.
    #[tokio::test]
    #[ignore]
    async fn live_agent_loop_scenario_b() {
        let (_guard, state) = test_state().await;
        reset(&state, ScenarioTag::ScenarioB).await;
        let result = run_live(&state, ScenarioTag::ScenarioB, "Proses semua pesanan Minggu Pagi.").await;
        assert_eq!(result["sim-mgp-001"].name, ALLOCATE);
        assert_eq!(result["sim-mgp-002"].name, ALLOCATE);
        assert_eq!(result["sim-mgp-003"].name, OFFER);
        assert_eq!(result["sim-mgp-003"].args["offered_slot"], "MINGGU_SORE");
    }

    /// T-04: one transfer claimed by two chats.
    #[tokio::test]
    #[ignore]
    async fn live_agent_loop_scenario_c() {
        let (_guard, state) = test_state().await;
        reset(&state, ScenarioTag::ScenarioC).await;
        let result = run_live(&state, ScenarioTag::ScenarioC, "Cek semua pesanan yang masuk.").await;
        assert_eq!(result["sim-rpl-001"].name, ALLOCATE);
        assert_eq!(result["sim-rpl-002"].name, HOLD);
        assert_eq!(result["sim-rpl-002"].args["anomaly_category"], "DUPLICATE_CLAIM");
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
