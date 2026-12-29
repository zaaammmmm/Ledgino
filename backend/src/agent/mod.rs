//! [AGN] AI agent: Gemini REST native function calling with 8 tools.

mod gemini;
mod prompt;
mod read_tools;
mod run;
#[cfg(test)]
mod test_support;
mod tools;

use axum::routing::post;
use axum::Router;

use crate::AppState;

pub fn router() -> Router<AppState> {
    Router::new().route("/api/agent/run", post(run::start))
}
