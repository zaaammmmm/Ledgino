// Unused until the agent loop calls it.
#[allow(dead_code)]
mod gemini;
#[allow(dead_code)]
mod prompt;
#[allow(dead_code)]
mod read_tools;
#[allow(dead_code)]
mod tools;

use axum::Router;

use crate::AppState;

/// Reserved module for [AGN] (AI-Agent: Gemini REST native function calling, 8 tools, SSE stream).
pub fn router() -> Router<AppState> {
    Router::new()
}
