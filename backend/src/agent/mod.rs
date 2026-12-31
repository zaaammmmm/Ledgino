//! [AGN] AI agent: Gemini REST native function calling with 8 tools.

mod gated_tools;
mod gemini;
mod prompt;
mod read_tools;
mod run;
pub use run::trigger_if_auto_run_enabled;
#[cfg(test)]
mod test_support;
mod tools;
mod trace;

use axum::routing::{get, post};
use axum::Router;

use crate::AppState;

pub fn router() -> Router<AppState> {
    Router::new()
        .route("/api/agent/run", post(run::start))
        .route("/api/agent/runs/{id}/stream", get(trace::stream))
}
