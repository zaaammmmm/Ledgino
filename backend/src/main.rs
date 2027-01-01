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

use axum::extract::{Request, State};
use axum::http::header::{self, HeaderName};
use axum::http::{HeaderValue, Method, StatusCode};
use axum::middleware::{self, Next};
use axum::response::Response;
use axum::routing::{get, post, put};
use axum::{Json, Router};
use serde::Serialize;
use sqlx::PgPool;
use std::net::SocketAddr;
use std::sync::Arc;
use std::time::Duration;
use tower_http::cors::CorsLayer;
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

    let allowed_headers = [
        header::AUTHORIZATION,
        header::CONTENT_TYPE,
        HeaderName::from_static("x-judge-code"),
        HeaderName::from_static("last-event-id"),
    ];

    CorsLayer::new()
        .allow_methods([Method::GET, Method::POST, Method::PUT, Method::OPTIONS])
        .allow_headers(allowed_headers)
        .allow_origin(origins)
}

async fn security_headers(req: Request, next: Next) -> Response {
    let path = req.uri().path().to_string();
    let mut resp = next.run(req).await;
    let headers = resp.headers_mut();
    headers.insert(
        header::X_CONTENT_TYPE_OPTIONS,
        HeaderValue::from_static("nosniff"),
    );
    headers.insert(header::X_FRAME_OPTIONS, HeaderValue::from_static("DENY"));
    headers.insert(
        header::REFERRER_POLICY,
        HeaderValue::from_static("strict-origin-when-cross-origin"),
    );
    if path.starts_with("/api/auth/")
        || path.ends_with("/receipt")
        || path.ends_with("/iasc-bundle.pdf")
    {
        headers.insert(
            header::CACHE_CONTROL,
            HeaderValue::from_static("no-store"),
        );
    }
    resp
}

async fn shutdown_signal() {
    let ctrl_c = async {
        let _ = tokio::signal::ctrl_c().await;
    };

    #[cfg(unix)]
    let terminate = async {
        if let Ok(mut sig) =
            tokio::signal::unix::signal(tokio::signal::unix::SignalKind::terminate())
        {
            sig.recv().await;
        }
    };

    #[cfg(not(unix))]
    let terminate = std::future::pending::<()>();

    tokio::select! {
        _ = ctrl_c => tracing::info!("received Ctrl+C, starting graceful shutdown"),
        _ = terminate => tracing::info!("received SIGTERM, starting graceful shutdown"),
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
        .layer(middleware::from_fn(security_headers))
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
        .with_graceful_shutdown(shutdown_signal())
        .await
        .expect("server terminated with error");
}

#[cfg(test)]
mod tests {
    use super::*;
    use axum::routing::get;

    #[tokio::test]
    async fn attaches_security_headers_and_no_store_on_sensitive_paths() {
        let app = Router::new()
            .route("/api/health", get(|| async { "ok" }))
            .route("/api/auth/login", get(|| async { "ok" }))
            .layer(middleware::from_fn(security_headers));

        let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
        let addr = listener.local_addr().unwrap();
        let server = tokio::spawn(async move {
            axum::serve(listener, app).await.unwrap();
        });

        let client = reqwest::Client::builder().no_proxy().build().unwrap();
        let health = client
            .get(format!("http://{addr}/api/health"))
            .send()
            .await
            .unwrap();
        assert_eq!(
            health.headers().get("x-content-type-options").unwrap(),
            "nosniff"
        );
        assert_eq!(health.headers().get("x-frame-options").unwrap(), "DENY");
        assert!(health.headers().get("cache-control").is_none());

        let login = client
            .get(format!("http://{addr}/api/auth/login"))
            .send()
            .await
            .unwrap();
        assert_eq!(login.headers().get("cache-control").unwrap(), "no-store");

        server.abort();
    }
}
