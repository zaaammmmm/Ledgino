//! Run trace: atomic append to `agent_runs.trace_events` and the SSE stream that replays it.
//!
//! The stream reads the saved events, so a reconnect with `Last-Event-ID` and a backend
//! restart both continue from the same numbered history.

use std::collections::VecDeque;
use std::convert::Infallible;
use std::time::Duration;

use axum::extract::{Path, Query, State};
use axum::http::HeaderMap;
use axum::response::sse::{Event, KeepAlive, Sse};
use futures_util::stream::{self, Stream};
use serde::Deserialize;
use serde_json::{json, Value};
use sqlx::{FromRow, PgPool};
use uuid::Uuid;

use crate::auth::verify_bearer_or_query;
use crate::error::AppError;
use crate::AppState;

const POLL_INTERVAL: Duration = Duration::from_millis(500);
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

pub async fn append(db: &PgPool, run_id: Uuid, event: Value) -> Result<(), sqlx::Error> {
    sqlx::query(&format!("UPDATE agent_runs SET {APPEND_EVENT_SQL} WHERE id = $2"))
        .persistent(false)
        .bind(event)
        .bind(run_id)
        .execute(db)
        .await?;
    Ok(())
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

#[derive(Deserialize)]
pub struct StreamQuery {
    token: Option<String>,
}

/// `GET /api/agent/runs/{id}/stream`: replays events after `Last-Event-ID`, follows the run
/// live, and closes once it ends.
pub async fn stream(
    State(state): State<AppState>,
    Path(run_id): Path<Uuid>,
    Query(query): Query<StreamQuery>,
    headers: HeaderMap,
) -> Result<Sse<impl Stream<Item = Result<Event, Infallible>>>, AppError> {
    let session = verify_bearer_or_query(&state.config, &headers, query.token.as_deref())?;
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
    use futures_util::future::join_all;

    /// T-10: concurrent appends get gapless numbers, and a replay starts after the given one.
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
        join_all((0..8).map(|i| {
            append(&state.db, run_id, event("THINKING", 1, None, format!("e{i}"), None))
        }))
        .await
        .into_iter()
        .for_each(|r| r.unwrap());

        let seqs = |new: NewEvents| -> Vec<i64> {
            new.events.as_array().unwrap().iter().map(|e| e["seq"].as_i64().unwrap()).collect()
        };
        let all = events_after(&state.db, "demo-juri@ledgino", run_id, 0).await.unwrap().unwrap();
        assert!(all.is_running);
        assert_eq!(seqs(all), (1..=8).collect::<Vec<_>>());
        let rest = events_after(&state.db, "demo-juri@ledgino", run_id, 5).await.unwrap().unwrap();
        assert_eq!(seqs(rest), [6, 7, 8]);
        sqlx::query("UPDATE agent_runs SET run_status = 'COMPLETED' WHERE id = $1")
            .persistent(false)
            .bind(run_id)
            .execute(&state.db)
            .await
            .unwrap();
    }
}
