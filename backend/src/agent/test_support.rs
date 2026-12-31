//! Shared setup for the ignored database tests. They WIPE the demo tables, so they only use
//! AGENT_TEST_DATABASE_URL and never the DATABASE_URL from `.env`.

use std::sync::Arc;
use std::time::Duration;

use axum::extract::State;
use axum::Json;
use tokio::sync::{Mutex, MutexGuard};

use crate::demo::{self, DemoResetRequest, ScenarioTag};
use crate::rate_limit::RateLimiter;
use crate::AppState;

/// The tests share one database, so they run one at a time.
static DB_LOCK: Mutex<()> = Mutex::const_new(());

pub async fn test_state() -> (MutexGuard<'static, ()>, AppState) {
    let guard = DB_LOCK.lock().await;
    let url = std::env::var("AGENT_TEST_DATABASE_URL").expect("AGENT_TEST_DATABASE_URL required");
    let db = crate::db::connect(&url).await.unwrap();
    let ready: bool = sqlx::query_scalar("SELECT to_regclass('incoming_chats') IS NOT NULL")
        .persistent(false)
        .fetch_one(&db)
        .await
        .unwrap();
    if !ready {
        sqlx::raw_sql(include_str!("../../migrations/0001_init.sql"))
            .execute(&db)
            .await
            .unwrap();
        sqlx::raw_sql(include_str!("../../migrations/0002_fe_extensions.sql"))
            .execute(&db)
            .await
            .unwrap();
        sqlx::raw_sql(include_str!("../../migrations/0003_owner_scoping.sql"))
            .execute(&db)
            .await
            .unwrap();
        sqlx::raw_sql(include_str!("../../migrations/0004_auto_run_toggle.sql"))
            .execute(&db)
            .await
            .unwrap();
    }
    std::env::set_var("DATABASE_URL", &url);
    let _ = dotenvy::from_filename("../.env");
    let config = crate::config::Config::from_env().unwrap();
    let limiter = || Arc::new(RateLimiter::new(10, Duration::from_secs(60)));
    let state = AppState {
        db,
        config: Arc::new(config),
        http: reqwest::Client::new(),
        login_limiter: limiter(),
        agent_limiter: limiter(),
    };
    (guard, state)
}

pub fn session() -> crate::auth::AuthSession {
    crate::auth::AuthSession {
        email: "demo-juri@ledgino".to_string(),
        expires_at: chrono::Utc::now() + chrono::Duration::hours(1),
    }
}

/// Clears leftover runs, then seeds one demo scenario.
pub async fn reset(state: &AppState, scenario: ScenarioTag) {
    sqlx::query("UPDATE agent_runs SET run_status = 'FAILED' WHERE run_status = 'RUNNING'")
        .persistent(false)
        .execute(&state.db)
        .await
        .unwrap();
    let _ = demo::reset(session(), State(state.clone()), Json(DemoResetRequest { scenario }))
        .await
        .unwrap();
}
