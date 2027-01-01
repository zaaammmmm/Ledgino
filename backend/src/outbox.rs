use axum::extract::{Path, State};
use axum::Json;
use chrono::Utc;
use serde::Serialize;
use serde_json::{json, Value};
use sqlx::FromRow;
use std::collections::HashSet;
use std::sync::{Mutex, OnceLock};
use uuid::Uuid;

use crate::auth::AuthSession;
use crate::error::AppError;
use crate::AppState;

const GRAPH_API_BASE_URL: &str = "https://graph.facebook.com/v21.0";

/// In-process single-flight guard per `audit_id` to prevent concurrent double-send to Meta WA.
/// shortcut: single-process guard; add DB `SENDING` status transition if scaled to multiple replicas.
static IN_FLIGHT_OUTBOX: OnceLock<Mutex<HashSet<Uuid>>> = OnceLock::new();

struct OutboxFlightGuard(Uuid);

impl OutboxFlightGuard {
    fn try_acquire(audit_id: Uuid) -> Option<Self> {
        let set = IN_FLIGHT_OUTBOX.get_or_init(|| Mutex::new(HashSet::new()));
        let mut guard = set.lock().unwrap_or_else(|e| e.into_inner());
        if guard.insert(audit_id) {
            Some(Self(audit_id))
        } else {
            None
        }
    }
}

impl Drop for OutboxFlightGuard {
    fn drop(&mut self) {
        if let Some(set) = IN_FLIGHT_OUTBOX.get() {
            let mut guard = set.lock().unwrap_or_else(|e| e.into_inner());
            guard.remove(&self.0);
        }
    }
}

#[derive(Debug, Serialize)]
pub struct RetryOutboundResponse {
    pub audit_id: Uuid,
    pub outbound_delivery_status: String,
}

#[derive(FromRow)]
struct OutboxRow {
    outbound_channel: String,
    outbound_delivery_status: String,
    outbound_payload_log: Value,
    sender_phone: String,
}

/// Sends a WhatsApp text message via Meta Cloud API `POST /{WA_PHONE_NUMBER_ID}/messages`.
pub async fn send_meta_wa_text(
    http: &reqwest::Client,
    graph_base_url: &str,
    phone_number_id: &str,
    permanent_token: &str,
    to_phone: &str,
    message_body: &str,
) -> Result<Value, String> {
    let phone_id = phone_number_id.trim();
    let token = permanent_token.trim();
    if phone_id.is_empty() || token.is_empty() {
        return Err(
            "WA_PHONE_NUMBER_ID atau WA_PERMANENT_TOKEN belum dikonfigurasi di server.".to_string(),
        );
    }

    let url = format!("{}/{phone_id}/messages", graph_base_url.trim_end_matches('/'));
    let payload = json!({
        "messaging_product": "whatsapp",
        "recipient_type": "individual",
        "to": to_phone.trim(),
        "type": "text",
        "text": {
            "preview_url": false,
            "body": message_body
        }
    });

    let resp = http
        .post(&url)
        .bearer_auth(token)
        .json(&payload)
        .send()
        .await
        .map_err(|err| format!("gagal menghubungi Meta Graph API: {err}"))?;

    let status = resp.status();
    let text = resp
        .text()
        .await
        .unwrap_or_else(|_| "<unreadable response body>".to_string());

    if !status.is_success() {
        let snippet: String = text.chars().take(300).collect();
        return Err(format!("Meta Graph API HTTP {}: {}", status.as_u16(), snippet));
    }

    Ok(serde_json::from_str(&text).unwrap_or_else(|_| json!({ "raw": text })))
}

/// Post-COMMIT outbox dispatcher for a single `executed_orders_audit` row.
/// Never fails the committed transaction; records `SENT` or `FAILED` on the audit row.
pub async fn dispatch_audit_outbox(state: &AppState, audit_id: Uuid) -> String {
    let Some(_flight_guard) = OutboxFlightGuard::try_acquire(audit_id) else {
        tracing::info!(%audit_id, "skipped duplicate concurrent outbox dispatch");
        return "PENDING".to_string();
    };

    let row: Option<OutboxRow> = sqlx::query_as(
        "SELECT a.outbound_channel, a.outbound_delivery_status, a.outbound_payload_log, c.sender_phone
         FROM executed_orders_audit a
         JOIN incoming_chats c ON c.id = a.chat_id
         WHERE a.id = $1",
    )
    .persistent(false)
    .bind(audit_id)
    .fetch_optional(&state.db)
    .await
    .ok()
    .flatten();

    let Some(row) = row else {
        return "FAILED".to_string();
    };

    if row.outbound_channel != "META_WA"
        || !matches!(row.outbound_delivery_status.as_str(), "PENDING" | "FAILED")
    {
        return row.outbound_delivery_status;
    }

    let message_body = row
        .outbound_payload_log
        .get("message_body")
        .and_then(|v| v.as_str())
        .unwrap_or("")
        .trim();

    let result = if message_body.is_empty() {
        Err("outbound_payload_log tidak memiliki message_body.".to_string())
    } else {
        send_meta_wa_text(
            &state.http,
            GRAPH_API_BASE_URL,
            &state.config.wa_phone_number_id,
            &state.config.wa_permanent_token,
            &row.sender_phone,
            message_body,
        )
        .await
    };

    let (new_status, patch) = match result {
        Ok(meta_resp) => (
            "SENT",
            json!({
                "last_attempt_at": Utc::now(),
                "meta_response": meta_resp,
                "last_error": Value::Null
            }),
        ),
        Err(err_msg) => {
            tracing::warn!(%audit_id, error = %err_msg, "Meta WA outbound delivery failed");
            (
                "FAILED",
                json!({
                    "last_attempt_at": Utc::now(),
                    "last_error": err_msg
                }),
            )
        }
    };

    let _ = sqlx::query(
        "UPDATE executed_orders_audit
         SET outbound_delivery_status = $1,
             outbound_payload_log = outbound_payload_log || $2::jsonb
         WHERE id = $3 AND outbound_delivery_status IN ('PENDING', 'FAILED')",
    )
    .persistent(false)
    .bind(new_status)
    .bind(&patch)
    .bind(audit_id)
    .execute(&state.db)
    .await;

    new_status.to_string()
}

/// POST /api/audit-logs/{id}/retry-outbound
/// Idempotently retries Meta WA outbound delivery for `PENDING` or `FAILED` audit rows.
pub async fn retry_outbound(
    session: AuthSession,
    State(state): State<AppState>,
    Path(audit_id): Path<Uuid>,
) -> Result<Json<RetryOutboundResponse>, AppError> {
    let owner_email = session.owner_email();
    let row: Option<(String, String)> = sqlx::query_as(
        "SELECT outbound_channel, outbound_delivery_status
         FROM executed_orders_audit
         WHERE id = $1 AND owner_email = $2",
    )
    .persistent(false)
    .bind(audit_id)
    .bind(&owner_email)
    .fetch_optional(&state.db)
    .await
    .map_err(|err| {
        tracing::error!(error = %err, %audit_id, "failed to query audit log for retry");
        AppError::internal("gagal memeriksa status audit outbox")
    })?;

    let (channel, status) =
        row.ok_or_else(|| AppError::not_found("Catatan audit outbox tidak ditemukan."))?;

    if channel != "META_WA" || !matches!(status.as_str(), "PENDING" | "FAILED") {
        return Err(AppError::conflict(format!(
            "Outbox kanal {channel} dengan status {status} tidak dapat dikirim ulang."
        )));
    }

    let final_status = dispatch_audit_outbox(&state, audit_id).await;
    Ok(Json(RetryOutboundResponse {
        audit_id,
        outbound_delivery_status: final_status,
    }))
}

#[cfg(test)]
mod tests {
    use super::*;
    use axum::http::{HeaderMap, StatusCode};
    use axum::routing::post;
    use axum::Router;
    use std::sync::atomic::{AtomicUsize, Ordering};
    use std::sync::Arc;

    /// T-11 behavior: first Meta WA call fails (500), retry succeeds (200) with Bearer token & payload.
    #[tokio::test]
    async fn retries_meta_wa_outbound_from_failure_to_sent() {
        let attempts = Arc::new(AtomicUsize::new(0));
        let attempts_route = attempts.clone();

        let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
        let addr = listener.local_addr().unwrap();

        let mock_app = Router::new().route(
            "/phone-id-99/messages",
            post(move |headers: HeaderMap, Json(body): Json<Value>| {
                let counter = attempts_route.clone();
                async move {
                    let auth = headers
                        .get(axum::http::header::AUTHORIZATION)
                        .and_then(|v| v.to_str().ok());
                    assert_eq!(auth, Some("Bearer perm-token-abc"));
                    assert_eq!(body["messaging_product"], "whatsapp");
                    assert_eq!(body["to"], "6281200000101");
                    assert_eq!(body["text"]["body"], "Pesanan dikonfirmasi.");

                    let n = counter.fetch_add(1, Ordering::SeqCst);
                    if n == 0 {
                        (
                            StatusCode::INTERNAL_SERVER_ERROR,
                            Json(json!({ "error": { "message": "temporary outage" } })),
                        )
                    } else {
                        (
                            StatusCode::OK,
                            Json(json!({ "messages": [{ "id": "wamid.out.1" }] })),
                        )
                    }
                }
            }),
        );

        let server = tokio::spawn(async move {
            axum::serve(listener, mock_app).await.unwrap();
        });

        let client = reqwest::Client::builder().no_proxy().build().unwrap();
        let base = format!("http://{addr}");

        let first = send_meta_wa_text(
            &client,
            &base,
            "phone-id-99",
            "perm-token-abc",
            "6281200000101",
            "Pesanan dikonfirmasi.",
        )
        .await;
        assert!(first.is_err());

        let second = send_meta_wa_text(
            &client,
            &base,
            "phone-id-99",
            "perm-token-abc",
            "6281200000101",
            "Pesanan dikonfirmasi.",
        )
        .await
        .unwrap();
        assert_eq!(second["messages"][0]["id"], "wamid.out.1");

        server.abort();
    }

    #[test]
    fn prevents_concurrent_double_dispatch_for_same_audit_id() {
        let id = Uuid::new_v4();
        let g1 = OutboxFlightGuard::try_acquire(id);
        assert!(g1.is_some());
        assert!(OutboxFlightGuard::try_acquire(id).is_none());
        drop(g1);
        assert!(OutboxFlightGuard::try_acquire(id).is_some());
    }
}
