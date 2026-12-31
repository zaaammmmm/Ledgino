mod agent;
mod approvals;
mod auth;
mod config;
mod db;
mod demo;
mod error;
mod outbox;
mod pdf;
mod profile;
mod rate_limit;
mod webhooks;
mod workspace;

use axum::extract::State;
use axum::http::{HeaderValue, Method, StatusCode};
use axum::routing::{get, post, put};
use axum::{Json, Router};
use serde::Serialize;
use sqlx::PgPool;
use std::net::SocketAddr;
use std::sync::Arc;
use std::time::Duration;
use tower_http::cors::{Any, CorsLayer};
use tower_http::limit::RequestBodyLimitLayer;
use tower_http::trace::TraceLayer;
use tracing_subscriber::EnvFilter;

use crate::config::Config;
use crate::rate_limit::RateLimiter;

#[derive(Clone)]
pub struct AppState {
    pub db: PgPool,
    pub config: Arc<Config>,
    pub http: reqwest::Client,
    pub login_limiter: Arc<RateLimiter>,
    #[allow(dead_code)]
    pub agent_limiter: Arc<RateLimiter>,
}

#[derive(Serialize)]
struct HealthResponse {
    status: &'static str,
    db: &'static str,
}

async fn health(State(state): State<AppState>) -> (StatusCode, Json<HealthResponse>) {
    match sqlx::query_scalar::<_, i32>("SELECT 1")
        .persistent(false)
        .fetch_one(&state.db)
        .await
    {
        Ok(_) => (
            StatusCode::OK,
            Json(HealthResponse {
                status: "ok",
                db: "up",
            }),
        ),
        Err(err) => {
            tracing::error!(error = %err, "database health check failed");
            (
                StatusCode::SERVICE_UNAVAILABLE,
                Json(HealthResponse {
                    status: "degraded",
                    db: "down",
                }),
            )
        }
    }
}

fn build_cors(allowed_origins: &[String]) -> CorsLayer {
    let origins: Vec<HeaderValue> = allowed_origins
        .iter()
        .filter_map(|origin| HeaderValue::from_str(origin).ok())
        .collect();

    let layer = CorsLayer::new()
        .allow_methods([Method::GET, Method::POST, Method::PUT, Method::OPTIONS])
        .allow_headers(Any);

    if origins.is_empty() {
        layer.allow_origin(Any)
    } else {
        layer.allow_origin(origins)
    }
}

fn build_router(state: AppState) -> Router {
    let cors = build_cors(&state.config.cors_allowed_origins);

    Router::new()
        .route("/api/health", get(health))
        .route("/api/auth/login", post(auth::login))
        .route("/api/auth/register", post(auth::register))
        .route("/api/auth/session", get(auth::session))
        .route("/api/auth/logout", post(auth::logout))
        .route(
            "/api/profile",
            get(profile::get_profile).put(profile::update_profile),
        )
        .route("/api/preview/showcase", get(workspace::preview_showcase))
        .route("/api/workspace/state", get(workspace::get_state))
        .route("/api/workspace/auto-run", put(workspace::update_auto_run))
        .route("/api/stocks", post(workspace::create_stock))
        .route("/api/chats/{id}/receipt", get(workspace::get_chat_receipt))
        .route("/api/demo/reset", post(demo::reset))
        .route("/api/webhooks/incoming", post(webhooks::incoming))
        .route(
            "/api/webhooks/meta",
            get(webhooks::meta_verify).post(webhooks::meta_receive),
        )
        .route("/api/approvals/batch-medium", post(approvals::batch_medium))
        .route(
            "/api/approvals/{id}/decide-high",
            post(approvals::decide_high),
        )
        .route(
            "/api/audit-logs/{id}/retry-outbound",
            post(outbox::retry_outbound),
        )
        .route(
            "/api/approvals/{id}/iasc-bundle.pdf",
            get(pdf::download_iasc_bundle),
        )
        .merge(agent::router())
        .layer(RequestBodyLimitLayer::new(1024 * 1024)) // 1 MB hard ceiling
        .layer(cors)
        .layer(TraceLayer::new_for_http())
        .with_state(state)
}

#[tokio::main]
async fn main() {
    let _ = dotenvy::from_filename(".env.local");
    let _ = dotenvy::dotenv();
    tracing_subscriber::fmt()
        .with_env_filter(
            EnvFilter::try_from_default_env()
                .unwrap_or_else(|_| EnvFilter::new("ledgino_backend=info,tower_http=info")),
        )
        .init();

    let config = Config::from_env().expect("invalid environment configuration");
    let pool = db::connect(&config.database_url)
        .await
        .expect("failed to connect to PostgreSQL");

    let port = config.port;
    let http = reqwest::Client::builder()
        .timeout(Duration::from_secs(15))
        .build()
        .expect("failed to build HTTP client");
    let state = AppState {
        db: pool,
        config: Arc::new(config),
        http,
        login_limiter: Arc::new(RateLimiter::new(10, Duration::from_secs(15 * 60))),
        agent_limiter: Arc::new(RateLimiter::new(10, Duration::from_secs(60 * 60))),
    };

    let app = build_router(state);
    let addr = SocketAddr::from(([0, 0, 0, 0], port));
    tracing::info!(%addr, "ledgino backend listening");

    let listener = tokio::net::TcpListener::bind(addr)
        .await
        .expect("failed to bind TCP listener");
    axum::serve(listener, app)
        .await
        .expect("server terminated with error");
}
