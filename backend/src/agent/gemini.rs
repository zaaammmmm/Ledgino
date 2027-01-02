//! Thin REST client for Gemini `generateContent` with native function calling (PRD section 5).

use std::time::Duration;

use reqwest::StatusCode;
use serde_json::{json, Value};

const GEMINI_BASE_URL: &str = "https://generativelanguage.googleapis.com/v1beta";
/// Overrides the shared client's shorter default timeout.
const REQUEST_TIMEOUT: Duration = Duration::from_secs(20);
const RETRY_DELAY: Duration = Duration::from_secs(1);
/// Stops a runaway answer. Far above a normal turn (four proposals take about 1,000 tokens).
/// Thinking is left at the model's default, its lowest level; other levels did not save tokens.
const MAX_OUTPUT_TOKENS: u32 = 8_192;

/// Holds the API key, so it deliberately does not implement `Debug`.
#[derive(Clone)]
pub struct GeminiClient {
    http: reqwest::Client,
    api_key: String,
    model: String,
    base_url: String,
}

#[derive(Debug)]
pub enum GeminiError {
    MissingApiKey,
    /// Timeout, connection failure, or a body that is not JSON.
    Transport(String),
    Api {
        status: StatusCode,
        message: String,
    },
    /// HTTP 200 without usable content (e.g. safety block or malformed function call).
    EmptyResponse {
        reason: String,
    },
}

impl GeminiError {
    fn is_transient(&self) -> bool {
        match self {
            Self::Transport(_) => true,
            Self::Api { status, .. } => {
                *status == StatusCode::TOO_MANY_REQUESTS || status.is_server_error()
            }
            Self::MissingApiKey | Self::EmptyResponse { .. } => false,
        }
    }
}

impl std::fmt::Display for GeminiError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            Self::MissingApiKey => write!(f, "GEMINI_API_KEY is not set"),
            Self::Transport(message) => write!(f, "Gemini request failed: {message}"),
            Self::Api { status, message } => write!(f, "Gemini returned {status}: {message}"),
            Self::EmptyResponse { reason } => write!(f, "Gemini returned no content: {reason}"),
        }
    }
}

impl std::error::Error for GeminiError {}

#[derive(Debug, Clone, PartialEq)]
pub struct FunctionCall {
    pub id: Option<String>,
    pub name: String,
    pub args: Value,
}

impl FunctionCall {
    /// Builds the part that reports this call's result. `response` must be a JSON object.
    pub fn response_part(&self, response: Value) -> Value {
        let mut body = json!({ "name": self.name, "response": response });
        if let Some(id) = &self.id {
            body["id"] = json!(id);
        }
        json!({ "functionResponse": body })
    }
}

/// Tokens billed for one request; thinking counts as completion.
#[derive(Debug, Clone, Copy, Default, PartialEq)]
pub struct TokenUsage {
    pub prompt: u64,
    pub completion: u64,
}

#[derive(Debug)]
pub struct ModelTurn {
    /// Raw model content. Append it to `contents` unchanged: Gemini answers 400 when a
    /// `functionCall` part comes back without its `thoughtSignature`.
    pub content: Value,
    pub function_calls: Vec<FunctionCall>,
    pub text: String,
    pub usage: TokenUsage,
}

impl GeminiClient {
    pub fn new(http: reqwest::Client, api_key: &str, model: &str) -> Self {
        Self {
            http,
            api_key: api_key.to_string(),
            model: model.to_string(),
            base_url: GEMINI_BASE_URL.to_string(),
        }
    }

    #[cfg(test)]
    pub fn with_base_url(mut self, base_url: &str) -> Self {
        self.base_url = base_url.to_string();
        self
    }

    /// Runs one agent model turn.
    ///
    /// Every request is retried once on HTTP 429, 5xx, timeout, or a dropped connection.
    pub async fn generate(
        &self,
        system_prompt: &str,
        contents: &[Value],
        function_declarations: &[Value],
    ) -> Result<ModelTurn, GeminiError> {
        let body = json!({
            "systemInstruction": { "parts": [{ "text": system_prompt }] },
            "contents": contents,
            "tools": [{ "functionDeclarations": function_declarations }],
            "generationConfig": { "maxOutputTokens": MAX_OUTPUT_TOKENS },
        });
        self.request(&body).await
    }

    /// Reads one image and returns JSON that follows `schema`.
    pub async fn extract_from_image(
        &self,
        instruction: &str,
        mime_type: &str,
        image_base64: &str,
        schema: Value,
    ) -> Result<(Value, TokenUsage), GeminiError> {
        let body = json!({
            "contents": [{ "role": "user", "parts": [
                { "inlineData": { "mimeType": mime_type, "data": image_base64 } },
                { "text": instruction }
            ] }],
            "generationConfig": {
                "responseMimeType": "application/json",
                "responseSchema": schema,
                "maxOutputTokens": MAX_OUTPUT_TOKENS
            }
        });
        let turn = self.request(&body).await?;
        let value = serde_json::from_str(&turn.text).map_err(|_| GeminiError::EmptyResponse {
            reason: "INVALID_JSON".to_string(),
        })?;
        Ok((value, turn.usage))
    }

    async fn request(&self, body: &Value) -> Result<ModelTurn, GeminiError> {
        if self.api_key.trim().is_empty() {
            return Err(GeminiError::MissingApiKey);
        }
        match self.send(body).await {
            Err(err) if err.is_transient() => {
                tracing::warn!(error = %err, "Gemini transient error, retrying once");
                tokio::time::sleep(RETRY_DELAY).await;
                self.send(body).await
            }
            result => result,
        }
    }

    async fn send(&self, body: &Value) -> Result<ModelTurn, GeminiError> {
        let url = format!("{}/models/{}:generateContent", self.base_url, self.model);
        let response = self
            .http
            .post(url)
            .header("x-goog-api-key", &self.api_key)
            .timeout(REQUEST_TIMEOUT)
            .json(body)
            .send()
            .await
            .map_err(|err| GeminiError::Transport(err.to_string()))?;

        let status = response.status();
        let payload = response.json::<Value>().await;
        if !status.is_success() {
            let message = payload
                .ok()
                .and_then(|p| p["error"]["message"].as_str().map(str::to_string))
                .unwrap_or_else(|| "no error detail".to_string());
            return Err(GeminiError::Api { status, message });
        }
        parse_turn(&payload.map_err(|err| GeminiError::Transport(err.to_string()))?)
    }
}

fn parse_turn(payload: &Value) -> Result<ModelTurn, GeminiError> {
    let candidate = &payload["candidates"][0];
    let content = &candidate["content"];
    let parts = match content["parts"].as_array() {
        Some(parts) if !parts.is_empty() => parts,
        _ => {
            let reason = candidate["finishReason"]
                .as_str()
                .or_else(|| payload["promptFeedback"]["blockReason"].as_str())
                .unwrap_or("UNKNOWN")
                .to_string();
            return Err(GeminiError::EmptyResponse { reason });
        }
    };

    let function_calls = parts
        .iter()
        .filter_map(|part| {
            let call = part.get("functionCall")?;
            Some(FunctionCall {
                id: call["id"].as_str().map(str::to_string),
                name: call["name"].as_str().unwrap_or_default().to_string(),
                args: call.get("args").cloned().unwrap_or_else(|| json!({})),
            })
        })
        .collect();
    let text = parts
        .iter()
        .filter(|part| part["thought"] != json!(true))
        .filter_map(|part| part["text"].as_str())
        .collect();

    let usage = &payload["usageMetadata"];
    let count = |key: &str| usage[key].as_u64().unwrap_or(0);

    Ok(ModelTurn {
        content: content.clone(),
        function_calls,
        text,
        usage: TokenUsage {
            prompt: count("promptTokenCount"),
            completion: count("candidatesTokenCount") + count("thoughtsTokenCount"),
        },
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::sync::atomic::{AtomicUsize, Ordering};
    use std::sync::Arc;

    fn call_payload() -> Value {
        json!({
            "candidates": [{
                "content": {
                    "role": "model",
                    "parts": [{
                        "functionCall": { "name": "get_pending_chats", "args": {}, "id": "call_1" },
                        "thoughtSignature": "sig"
                    }]
                },
                "finishReason": "STOP"
            }],
            "usageMetadata": { "promptTokenCount": 66, "candidatesTokenCount": 10, "thoughtsTokenCount": 2 }
        })
    }

    /// Local stand-in for Gemini: replies with `first_status` once, then 200.
    async fn fake_gemini(first_status: u16) -> (GeminiClient, Arc<AtomicUsize>) {
        let hits = Arc::new(AtomicUsize::new(0));
        let counter = hits.clone();
        let app = axum::Router::new().fallback(move || {
            let hit = counter.fetch_add(1, Ordering::SeqCst);
            async move {
                if hit == 0 && first_status != 200 {
                    let status = axum::http::StatusCode::from_u16(first_status).unwrap();
                    (status, axum::Json(json!({ "error": { "message": "nope" } })))
                } else {
                    (axum::http::StatusCode::OK, axum::Json(call_payload()))
                }
            }
        });
        let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
        let base_url = format!("http://{}", listener.local_addr().unwrap());
        tokio::spawn(async move { axum::serve(listener, app).await.unwrap() });
        let mut client = GeminiClient::new(reqwest::Client::new(), "test-key", "test-model");
        client.base_url = base_url;
        (client, hits)
    }

    #[test]
    fn parses_function_call_and_keeps_thought_signature() {
        let turn = parse_turn(&call_payload()).unwrap();
        assert_eq!(turn.function_calls[0].name, "get_pending_chats");
        assert_eq!(turn.content["parts"][0]["thoughtSignature"], "sig");
        assert_eq!(turn.usage, TokenUsage { prompt: 66, completion: 12 });
        let part = turn.function_calls[0].response_part(json!({ "chats": [] }));
        assert_eq!(part["functionResponse"]["id"], "call_1");
    }

    #[test]
    fn empty_content_is_an_error_with_reason() {
        let payload = json!({ "candidates": [{ "finishReason": "MALFORMED_FUNCTION_CALL" }] });
        assert!(matches!(
            parse_turn(&payload),
            Err(GeminiError::EmptyResponse { reason }) if reason == "MALFORMED_FUNCTION_CALL"
        ));
    }

    #[tokio::test]
    async fn retries_once_on_transient_error() {
        for status in [429, 503] {
            let (client, hits) = fake_gemini(status).await;
            client.generate("s", &[], &[]).await.unwrap();
            assert_eq!(hits.load(Ordering::SeqCst), 2);
        }
    }

    #[tokio::test]
    async fn retries_once_when_connection_drops() {
        let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
        let mut client = GeminiClient::new(reqwest::Client::new(), "test-key", "test-model");
        client.base_url = format!("http://{}", listener.local_addr().unwrap());
        tokio::spawn(async move {
            drop(listener.accept().await.unwrap());
            let app = axum::Router::new().fallback(|| async { axum::Json(call_payload()) });
            axum::serve(listener, app).await.unwrap()
        });
        let turn = client.generate("s", &[], &[]).await.unwrap();
        assert_eq!(turn.function_calls.len(), 1);
    }

    #[tokio::test]
    async fn does_not_retry_on_client_error() {
        let (client, hits) = fake_gemini(400).await;
        let err = client.generate("s", &[], &[]).await.unwrap_err();
        assert!(matches!(err, GeminiError::Api { status, .. } if status == 400));
        assert_eq!(hits.load(Ordering::SeqCst), 1);
    }

    /// Calls the real Gemini API; needs GEMINI_API_KEY in `.env`, no database.
    /// Run with: `cargo test live_function_call_round_trip -- --ignored --nocapture`
    #[tokio::test]
    #[ignore]
    async fn live_function_call_round_trip() {
        let _ = dotenvy::from_filename("../.env");
        let api_key = std::env::var("GEMINI_API_KEY").expect("GEMINI_API_KEY required");
        let model =
            std::env::var("GEMINI_MODEL").unwrap_or_else(|_| "gemini-3.5-flash-lite".to_string());
        let client = GeminiClient::new(reqwest::Client::new(), &api_key, &model);
        let system = "Kamu agen pemeriksa pesanan katering. Pakai tool untuk melihat data.";
        let tools = [json!({
            "name": "get_pending_chats",
            "description": "Mengambil daftar pesan pelanggan yang belum diproses.",
            "parameters": { "type": "OBJECT", "properties": { "limit": { "type": "INTEGER" } } }
        })];
        let mut contents = vec![json!({
            "role": "user", "parts": [{ "text": "Cek semua pesanan yang masuk." }]
        })];

        let first = client.generate(system, &contents, &tools).await.unwrap();
        println!("putaran 1: {:?}", first.function_calls);
        let call = first.function_calls.first().expect("expected a function call");
        assert_eq!(call.name, "get_pending_chats");

        let result = call.response_part(json!({ "chats": [{
            "chat_id": "demo-1",
            "sender": "Rina [DATA SINTETIS DEMO]",
            "message": "Pesan 6 box"
        }] }));
        contents.push(first.content);
        contents.push(json!({ "role": "user", "parts": [result] }));
        let second = client.generate(system, &contents, &tools).await.unwrap();
        println!("putaran 2: {}", second.text);
        println!("token: {:?} + {:?}", first.usage, second.usage);
        assert!(!second.text.is_empty() || !second.function_calls.is_empty());
    }
}
