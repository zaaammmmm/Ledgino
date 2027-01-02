//! Run trace: `Recorder` saves it to `agent_runs`, and the SSE stream replays it.
//!
//! The agent never waits for the trace to be saved, and viewers get events from memory, so a
//! slow database delays neither. A reconnect with `Last-Event-ID` continues the same numbered
//! history; after a restart, or from another server, it is read from the database.

use std::collections::{BTreeSet, HashMap, VecDeque};
use std::convert::Infallible;
use std::sync::{Arc, LazyLock, Mutex, MutexGuard};
use std::time::Duration;

use axum::extract::{Path, State};
use axum::http::HeaderMap;
use axum::response::sse::{Event, KeepAlive, Sse};
use futures_util::stream::{self, Stream};
use serde_json::{json, Value};
use sqlx::{FromRow, PgPool};
use tokio::sync::watch;
use uuid::Uuid;

use crate::auth::AuthSession;
use crate::error::AppError;
use crate::AppState;

/// Only for a run that is not in this server's memory; live runs are pushed.
const POLL_INTERVAL: Duration = Duration::from_secs(2);
const KEEP_ALIVE: Duration = Duration::from_secs(10);

/// SQL that appends event `$1`. `seq` is assigned inside the UPDATE, so it cannot skip or repeat.
pub const APPEND_EVENT_SQL: &str = "trace_events = trace_events || jsonb_build_array(
    $1::jsonb || jsonb_build_object('seq', jsonb_array_length(trace_events) + 1))";

/// Builds an `AgentTraceEvent` (contracts/api.ts) without its `seq`.
pub fn event(
    event_type: &str,
    step: usize,
    tool_name: Option<&str>,
    summary: impl Into<String>,
    detail: Option<Value>,
) -> Value {
    let mut event = json!({
        "timestamp": chrono::Utc::now(),
        "event_type": event_type,
        "step": step.max(1),
        "summary": summary.into(),
    });
    if let Some(tool_name) = tool_name {
        event["tool_name"] = json!(tool_name);
    }
    if let Some(detail) = detail {
        event["detail"] = detail;
    }
    event
}

/// SQL that appends the numbered events `$2`. Events that are already saved are skipped, so a
/// save whose answer got lost can be repeated.
const APPEND_NUMBERED_SQL: &str = "trace_events = trace_events || COALESCE((
    SELECT jsonb_agg(e ORDER BY (e->>'seq')::int) FROM jsonb_array_elements($2::jsonb) e
    WHERE (e->>'seq')::int > jsonb_array_length(trace_events)), '[]'::jsonb),
    steps_taken = $3, tool_calls_count = $4, prompt_tokens = $5, completion_tokens = $6,
    replan_triggered = $7";

#[derive(Default)]
struct Log {
    events: Vec<Value>,
    /// The closing event is in `events` and saved.
    ended: bool,
}

/// Runs of this process that are still going, for viewers of the stream.
static LIVE: LazyLock<Mutex<HashMap<Uuid, watch::Receiver<Log>>>> = LazyLock::new(Mutex::default);

fn lock<T>(mutex: &Mutex<T>) -> MutexGuard<'_, T> {
    mutex.lock().unwrap_or_else(|err| err.into_inner())
}

/// Counters shown with a run.
#[derive(Clone, Copy, Default)]
pub struct Progress {
    pub steps: i32,
    pub tool_calls: i32,
    pub prompt_tokens: i32,
    pub completion_tokens: i32,
    pub replanned: bool,
}

#[derive(Default)]
struct Unsaved {
    /// How many events of the log are in the database.
    saved_events: usize,
    progress: Progress,
    /// Chats to show as PROCESSING.
    chats: BTreeSet<Uuid>,
    changed: bool,
}

/// Keeps the trace, counters and chat marks of one run, and saves them in the background.
pub struct Recorder {
    db: PgPool,
    owner_email: String,
    run_id: Uuid,
    log: watch::Sender<Log>,
    unsaved: Mutex<Unsaved>,
    /// One save at a time. What arrives meanwhile goes into the next one.
    saving: tokio::sync::Mutex<()>,
}

impl Recorder {
    pub fn new(db: PgPool, owner_email: &str, run_id: Uuid) -> Arc<Self> {
        let (log, viewer) = watch::channel(Log::default());
        lock(&LIVE).insert(run_id, viewer);
        Arc::new(Self {
            db,
            owner_email: owner_email.to_string(),
            run_id,
            log,
            unsaved: Mutex::default(),
            saving: tokio::sync::Mutex::default(),
        })
    }

    /// Shows `event` to viewers now and saves it soon.
    pub fn event(self: &Arc<Self>, mut event: Value) {
        self.log.send_modify(|log| {
            event["seq"] = json!(log.events.len() + 1);
            log.events.push(event);
        });
        self.save_soon(|_| {});
    }

    pub fn progress(self: &Arc<Self>, progress: Progress) {
        self.save_soon(|unsaved| unsaved.progress = progress);
    }

    pub fn mark_processing(self: &Arc<Self>, chats: &BTreeSet<Uuid>) {
        self.save_soon(|unsaved| unsaved.chats.extend(chats));
    }

    fn save_soon(self: &Arc<Self>, change: impl FnOnce(&mut Unsaved)) {
        {
            let mut unsaved = lock(&self.unsaved);
            change(&mut unsaved);
            unsaved.changed = true;
        }
        let recorder = self.clone();
        tokio::spawn(async move {
            if let Err(err) = recorder.save().await {
                // Nothing is lost: the next save, or `finish`, includes it again.
                tracing::warn!(run_id = %recorder.run_id, error = %err, "failed to save agent trace");
            }
        });
    }

    async fn save(&self) -> Result<(), sqlx::Error> {
        let _saving = self.saving.lock().await;
        let (first, progress, chats) = {
            let mut unsaved = lock(&self.unsaved);
            if !std::mem::take(&mut unsaved.changed) {
                return Ok(());
            }
            (unsaved.saved_events, unsaved.progress, unsaved.chats.clone())
        };
        let events = self.log.borrow().events[first..].to_vec();
        let count = events.len();
        // SKIP LOCKED: a locked chat is getting its proposal right now, and waiting for it
        // while holding other chats could deadlock.
        let result = sqlx::query(&format!(
            "WITH marked AS (
                 UPDATE incoming_chats SET processing_status = 'PROCESSING'
                 WHERE id IN (SELECT id FROM incoming_chats
                              WHERE owner_email = $8 AND id = ANY($9)
                                AND processing_status = 'UNPROCESSED'
                              FOR UPDATE SKIP LOCKED))
             UPDATE agent_runs SET {APPEND_NUMBERED_SQL} WHERE id = $1"
        ))
        .persistent(false)
        .bind(self.run_id)
        .bind(Value::Array(events))
        .bind(progress.steps)
        .bind(progress.tool_calls)
        .bind(progress.prompt_tokens)
        .bind(progress.completion_tokens)
        .bind(progress.replanned)
        .bind(&self.owner_email)
        .bind(chats.iter().copied().collect::<Vec<_>>())
        .execute(&self.db)
        .await;
        let mut unsaved = lock(&self.unsaved);
        match result {
            Ok(_) => {
                unsaved.saved_events = first + count;
                unsaved.chats.retain(|id| !chats.contains(id));
                Ok(())
            }
            Err(err) => {
                unsaved.changed = true;
                Err(err)
            }
        }
    }

    /// Saves the rest, the final status and the closing event in one statement. Viewers get that
    /// event only afterwards, so whoever sees it can already read the finished run.
    pub async fn finish(&self, status: &str, mut event: Value) -> Result<(), sqlx::Error> {
        let _saving = self.saving.lock().await;
        let (first, progress) = {
            let mut unsaved = lock(&self.unsaved);
            unsaved.changed = false;
            (unsaved.saved_events, unsaved.progress)
        };
        let events = {
            let log = self.log.borrow();
            event["seq"] = json!(log.events.len() + 1);
            [&log.events[first..], std::slice::from_ref(&event)].concat()
        };
        let result = sqlx::query(&format!(
            "WITH released AS (
                 UPDATE incoming_chats SET processing_status = 'UNPROCESSED'
                 WHERE owner_email = $8 AND processing_status = 'PROCESSING')
             UPDATE agent_runs SET run_status = $9, finished_at = NOW(), {APPEND_NUMBERED_SQL}
             WHERE id = $1"
        ))
        .persistent(false)
        .bind(self.run_id)
        .bind(Value::Array(events))
        .bind(progress.steps)
        .bind(progress.tool_calls)
        .bind(progress.prompt_tokens)
        .bind(progress.completion_tokens)
        .bind(progress.replanned)
        .bind(&self.owner_email)
        .bind(status)
        .execute(&self.db)
        .await;
        if result.is_ok() {
            self.log.send_modify(|log| {
                log.events.push(event);
                log.ended = true;
            });
        }
        lock(&LIVE).remove(&self.run_id);
        result.map(|_| ())
    }
}

#[derive(FromRow)]
struct NewEvents {
    is_running: bool,
    events: Value,
}

/// Status and events come from one statement, so "not running" means nothing is missing.
async fn events_after(
    db: &PgPool,
    owner_email: &str,
    run_id: Uuid,
    last_seq: i64,
) -> Result<Option<NewEvents>, sqlx::Error> {
    sqlx::query_as(
        "SELECT run_status = 'RUNNING' AS is_running,
                COALESCE((SELECT jsonb_agg(e ORDER BY (e->>'seq')::bigint)
                          FROM jsonb_array_elements(trace_events) e
                          WHERE (e->>'seq')::bigint > $2), '[]'::jsonb) AS events
         FROM agent_runs WHERE id = $1 AND owner_email = $3",
    )
    .persistent(false)
    .bind(run_id)
    .bind(last_seq)
    .bind(owner_email)
    .fetch_optional(db)
    .await
}

/// `GET /api/agent/runs/{id}/stream`: replays events after `Last-Event-ID`, follows the run
/// live, and closes once it ends. The token is only accepted in the `Authorization` header, so it
/// never ends up in a URL.
pub async fn stream(
    session: AuthSession,
    State(state): State<AppState>,
    Path(run_id): Path<Uuid>,
    headers: HeaderMap,
) -> Result<Sse<impl Stream<Item = Result<Event, Infallible>>>, AppError> {
    let owner_email = session.owner_email();
    let last_seq = headers
        .get("last-event-id")
        .and_then(|v| v.to_str().ok())
        .and_then(|v| v.trim().parse::<i64>().ok())
        .unwrap_or(0);
    events_after(&state.db, &owner_email, run_id, last_seq)
        .await
        .map_err(|err| {
            tracing::error!(error = %err, "failed to open agent stream");
            AppError::internal("gagal membuka jejak agen")
        })?
        .ok_or_else(|| AppError::not_found("Sesi agen tidak ditemukan."))?;

    let events = follow(state.db.clone(), owner_email, run_id, last_seq);
    Ok(Sse::new(events).keep_alive(KeepAlive::new().interval(KEEP_ALIVE)))
}

struct Follower {
    db: PgPool,
    owner_email: String,
    run_id: Uuid,
    last_seq: i64,
    queue: VecDeque<Value>,
    ended: bool,
    live: Option<watch::Receiver<Log>>,
}

fn follow(
    db: PgPool,
    owner_email: String,
    run_id: Uuid,
    last_seq: i64,
) -> impl Stream<Item = Result<Event, Infallible>> {
    let follower = Follower {
        db,
        owner_email,
        run_id,
        last_seq,
        queue: VecDeque::new(),
        ended: false,
        live: None,
    };
    stream::unfold(follower, |mut f| async move {
        loop {
            if let Some(event) = f.queue.pop_front() {
                f.last_seq = event["seq"].as_i64().unwrap_or(f.last_seq);
                let frame = Event::default()
                    .id(f.last_seq.to_string())
                    .event(event["event_type"].as_str().unwrap_or("message"))
                    .data(event.to_string());
                return Some((Ok(frame), f));
            }
            if f.ended {
                return None;
            }
            if f.live.is_none() {
                f.live = lock(&LIVE).get(&f.run_id).cloned();
            }
            if let Some(live) = &mut f.live {
                {
                    let log = live.borrow_and_update();
                    f.queue.extend(log.events.iter().skip(f.last_seq.max(0) as usize).cloned());
                    f.ended = log.ended;
                }
                if f.queue.is_empty() && !f.ended && live.changed().await.is_err() {
                    // The run ended without a saved closing event; the database knows the rest.
                    f.live = None;
                }
                continue;
            }
            match events_after(&f.db, &f.owner_email, f.run_id, f.last_seq).await {
                Ok(Some(new)) => {
                    f.ended = !new.is_running;
                    if let Value::Array(events) = new.events {
                        f.queue.extend(events);
                    }
                }
                // The demo was reset while this client was watching.
                Ok(None) => return None,
                Err(err) => tracing::warn!(error = %err, "agent stream poll failed, retrying"),
            }
            if f.queue.is_empty() && !f.ended {
                tokio::time::sleep(POLL_INTERVAL).await;
            }
        }
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::agent::test_support::{reset, test_state};
    use crate::demo::ScenarioTag;
    use futures_util::StreamExt;

    /// SEC-08: a valid token is refused in the URL and accepted in the header. Needs no database.
    #[tokio::test]
    async fn stream_takes_the_token_from_the_header_only() {
        let config = crate::config::Config {
            database_url: String::new(),
            port: 0,
            cors_allowed_origins: Vec::new(),
            demo_owner_email: "demo-juri@ledgino".to_string(),
            demo_owner_password: String::new(),
            auth_token_secret: "kunci-khusus-tes-bukan-rahasia-0123456789".to_string(),
            judge_access_code: String::new(),
            gemini_api_key: String::new(),
            gemini_model: String::new(),
            wa_verify_token: String::new(),
            wa_app_secret: String::new(),
            wa_phone_number_id: String::new(),
            wa_permanent_token: String::new(),
        };
        let (token, _) = crate::auth::issue_token("demo-juri@ledgino", &config.auth_token_secret).unwrap();
        let limiter = || Arc::new(crate::rate_limit::RateLimiter::new(10, Duration::from_secs(60)));
        let state = AppState {
            db: sqlx::postgres::PgPoolOptions::new()
                .acquire_timeout(Duration::from_millis(200))
                .connect_lazy("postgres://tes@127.0.0.1:1/tes")
                .unwrap(),
            config: Arc::new(config),
            http: reqwest::Client::new(),
            login_limiter: limiter(),
            agent_limiter: limiter(),
        };
        let app = crate::agent::router().with_state(state);
        let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
        let url = format!(
            "http://{}/api/agent/runs/{}/stream",
            listener.local_addr().unwrap(),
            Uuid::nil()
        );
        tokio::spawn(async move { axum::serve(listener, app).await.unwrap() });

        let http = reqwest::Client::new();
        let in_url = http.get(format!("{url}?token={token}")).send().await.unwrap();
        assert_eq!(in_url.status(), 401);
        // Past the login check; only the missing database stops it.
        let in_header = http.get(&url).bearer_auth(&token).send().await.unwrap();
        assert_eq!(in_header.status(), 500);
    }

    /// T-10: events get gapless numbers, and a replay starts after the given one.
    /// Run with: `cargo test trace_events_are -- --ignored` (needs AGENT_TEST_DATABASE_URL)
    #[tokio::test]
    #[ignore]
    async fn trace_events_are_numbered_and_replayable() {
        let (_guard, state) = test_state().await;
        reset(&state, ScenarioTag::ScenarioA).await;
        let run_id: Uuid =
            sqlx::query_scalar("INSERT INTO agent_runs (goal_prompt) VALUES ('tes') RETURNING id")
                .persistent(false)
                .fetch_one(&state.db)
                .await
                .unwrap();
        let recorder = Recorder::new(state.db.clone(), "demo-juri@ledgino", run_id);
        for i in 0..8 {
            recorder.event(event("THINKING", 1, None, format!("e{i}"), None));
        }
        // A viewer that reconnects after event 5 gets the rest from memory, then the closing event.
        let viewer = follow(state.db.clone(), "demo-juri@ledgino".to_string(), run_id, 5);
        let chats: Vec<Uuid> = sqlx::query_scalar("SELECT id FROM incoming_chats")
            .persistent(false)
            .fetch_all(&state.db)
            .await
            .unwrap();
        let processing = || async {
            sqlx::query_scalar::<_, i64>(
                "SELECT COUNT(*) FROM incoming_chats WHERE processing_status = 'PROCESSING'",
            )
            .persistent(false)
            .fetch_one(&state.db)
            .await
            .unwrap()
        };
        recorder.mark_processing(&chats.into_iter().collect());
        recorder.save().await.unwrap();
        // The background save may have taken the work first; the lock says it is done.
        drop(recorder.saving.lock().await);
        assert_eq!(processing().await, 4);

        let seqs = |new: NewEvents| -> Vec<i64> {
            new.events.as_array().unwrap().iter().map(|e| e["seq"].as_i64().unwrap()).collect()
        };
        let all = events_after(&state.db, "demo-juri@ledgino", run_id, 0).await.unwrap().unwrap();
        assert!(all.is_running);
        assert_eq!(seqs(all), (1..=8).collect::<Vec<_>>());
        let rest = events_after(&state.db, "demo-juri@ledgino", run_id, 5).await.unwrap().unwrap();
        assert_eq!(seqs(rest), [6, 7, 8]);
        recorder.finish("COMPLETED", event("RUN_FINISHED", 1, None, "ok", None)).await.unwrap();
        assert_eq!(processing().await, 0);
        assert_eq!(viewer.count().await, 4);
        let ended = events_after(&state.db, "demo-juri@ledgino", run_id, 0).await.unwrap().unwrap();
        assert!(!ended.is_running);
        assert_eq!(seqs(ended), (1..=9).collect::<Vec<_>>());
        // The run is no longer in memory, so this replay comes from the database.
        let replay = follow(state.db.clone(), "demo-juri@ledgino".to_string(), run_id, 7);
        assert_eq!(replay.count().await, 2);
    }
}
