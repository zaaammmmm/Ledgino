use axum::body::Bytes;
use axum::extract::{Query, State};
use axum::http::{HeaderMap, StatusCode};
use axum::Json;
use base64::engine::general_purpose::STANDARD;
use base64::Engine;
use chrono::{DateTime, Utc};
use hmac::{Hmac, Mac};
use image::codecs::jpeg::JpegEncoder;
use image::imageops::FilterType;
use image::ImageFormat;
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::collections::{HashMap, HashSet};
use uuid::Uuid;

use crate::auth::AuthSession;
use crate::error::AppError;
use crate::AppState;

type HmacSha256 = Hmac<Sha256>;

const GRAPH_API_BASE_URL: &str = "https://graph.facebook.com/v21.0";
const MAX_MESSAGE_CHARS: usize = 1000;
const MAX_IMAGE_DIM: u32 = 768;
const MAX_COMPRESSED_BYTES: usize = 250 * 1024;
const MAX_RAW_UPLOAD_BYTES: usize = 1_000_000;

#[derive(Deserialize)]
pub struct NormalizedIncomingMessage {
    pub source_channel: String,
    pub external_message_id: String,
    pub sender_phone: String,
    pub sender_display_name: String,
    pub message_text: String,
    pub receipt_image_base64: Option<String>,
    #[allow(dead_code)]
    pub receipt_sha256: Option<String>,
    pub received_at: Option<DateTime<Utc>>,
}

#[derive(Serialize)]
pub struct IncomingWebhookResponse {
    pub chat_id: Uuid,
    pub processing_status: String,
    pub receipt_sha256: Option<String>,
}

#[derive(Deserialize)]
pub struct MetaVerifyQuery {
    #[serde(rename = "hub.mode")]
    pub mode: Option<String>,
    #[serde(rename = "hub.verify_token")]
    pub verify_token: Option<String>,
    #[serde(rename = "hub.challenge")]
    pub challenge: Option<String>,
}

#[derive(Serialize)]
pub struct MetaReceiveResponse {
    pub received: usize,
}

#[derive(Deserialize)]
struct MetaWebhookPayload {
    #[serde(default)]
    entry: Vec<MetaEntry>,
}

#[derive(Deserialize)]
struct MetaEntry {
    #[serde(default)]
    changes: Vec<MetaChange>,
}

#[derive(Deserialize)]
struct MetaChange {
    value: Option<MetaValue>,
}

#[derive(Deserialize)]
struct MetaValue {
    metadata: Option<MetaMetadata>,
    #[serde(default)]
    contacts: Vec<MetaContact>,
    #[serde(default)]
    messages: Vec<MetaMessage>,
}

#[derive(Deserialize)]
struct MetaMetadata {
    display_phone_number: Option<String>,
}

#[derive(Deserialize)]
struct MetaContact {
    wa_id: String,
    profile: Option<MetaProfile>,
}

#[derive(Deserialize)]
struct MetaProfile {
    name: Option<String>,
}

#[derive(Deserialize)]
struct MetaMessage {
    id: String,
    from: String,
    timestamp: Option<String>,
    #[serde(rename = "type")]
    msg_type: String,
    text: Option<MetaTextBody>,
    image: Option<MetaImageBody>,
}

#[derive(Deserialize)]
struct MetaTextBody {
    body: String,
}

#[derive(Deserialize)]
struct MetaImageBody {
    id: String,
    caption: Option<String>,
}

#[derive(Deserialize)]
struct MetaMediaUrlResponse {
    url: String,
}

fn constant_time_eq(a: &str, b: &str) -> bool {
    let Ok(mut mac_a) = HmacSha256::new_from_slice(b"ledgino-webhook-compare") else {
        return false;
    };
    mac_a.update(a.as_bytes());
    let digest_a = mac_a.finalize().into_bytes();

    let Ok(mut mac_b) = HmacSha256::new_from_slice(b"ledgino-webhook-compare") else {
        return false;
    };
    mac_b.update(b.as_bytes());
    mac_b.verify_slice(&digest_a).is_ok()
}

pub fn verify_meta_signature(secret: &str, header_value: Option<&str>, raw_body: &[u8]) -> bool {
    if secret.trim().is_empty() {
        return false;
    }
    let Some(sig_hex) = header_value.and_then(|v| v.strip_prefix("sha256=")) else {
        return false;
    };
    let Ok(sig_bytes) = hex::decode(sig_hex.trim()) else {
        return false;
    };
    let Ok(mut mac) = HmacSha256::new_from_slice(secret.as_bytes()) else {
        return false;
    };
    mac.update(raw_body);
    mac.verify_slice(&sig_bytes).is_ok()
}

/// Validates MIME (JPEG/PNG/WebP), resizes longest edge to <= 768px, compresses to JPEG (< 250 KB),
/// and returns `(data_uri, sha256_hex)`.
pub fn normalize_receipt_bytes(raw_bytes: &[u8]) -> Result<(String, String), AppError> {
    if raw_bytes.is_empty() || raw_bytes.len() > MAX_RAW_UPLOAD_BYTES {
        return Err(AppError::validation(
            "Ukuran gambar struk tidak valid (maks 1 MB sebelum kompresi).",
        ));
    }

    let format = image::guess_format(raw_bytes).map_err(|_| {
        AppError::validation("Format gambar struk tidak dikenali. Gunakan JPEG, PNG, atau WebP.")
    })?;
    if !matches!(format, ImageFormat::Jpeg | ImageFormat::Png | ImageFormat::WebP) {
        return Err(AppError::validation(
            "Format gambar struk wajib JPEG, PNG, atau WebP.",
        ));
    }

    let decoded = image::load_from_memory_with_format(raw_bytes, format)
        .map_err(|_| AppError::validation("Gagal mendekode gambar struk."))?;

    let resized = if decoded.width() > MAX_IMAGE_DIM || decoded.height() > MAX_IMAGE_DIM {
        decoded.resize(MAX_IMAGE_DIM, MAX_IMAGE_DIM, FilterType::Triangle)
    } else {
        decoded
    };
    let rgb = resized.to_rgb8();

    let mut jpeg_bytes = Vec::new();
    JpegEncoder::new_with_quality(&mut jpeg_bytes, 78)
        .encode_image(&rgb)
        .map_err(|_| AppError::internal("gagal mengompres gambar struk"))?;

    if jpeg_bytes.len() >= MAX_COMPRESSED_BYTES {
        jpeg_bytes.clear();
        JpegEncoder::new_with_quality(&mut jpeg_bytes, 60)
            .encode_image(&rgb)
            .map_err(|_| AppError::internal("gagal mengompres ulang gambar struk"))?;
    }

    if jpeg_bytes.len() >= MAX_COMPRESSED_BYTES {
        return Err(AppError::validation(
            "Gambar struk setelah kompresi masih >= 250 KB. Gunakan gambar lebih kecil.",
        ));
    }

    let mut hasher = Sha256::new();
    hasher.update(&jpeg_bytes);
    let sha256 = hex::encode(hasher.finalize());
    let data_uri = format!("data:image/jpeg;base64,{}", STANDARD.encode(&jpeg_bytes));
    Ok((data_uri, sha256))
}

fn decode_base64_receipt(input: &str) -> Result<Vec<u8>, AppError> {
    let trimmed = input.trim();
    let b64_part = if let Some((prefix, rest)) = trimmed.split_once(";base64,") {
        let lower = prefix.to_ascii_lowercase();
        if !matches!(
            lower.as_str(),
            "data:image/jpeg" | "data:image/jpg" | "data:image/png" | "data:image/webp"
        ) {
            return Err(AppError::validation(
                "Tipe MIME Data URI wajib image/jpeg, image/png, atau image/webp.",
            ));
        }
        rest
    } else {
        trimmed
    };

    STANDARD
        .decode(b64_part)
        .map_err(|_| AppError::validation("Payload base64 gambar struk tidak valid."))
}

/// 2-step Meta Graph API media download: (1) GET /{media_id} -> url, (2) GET {url} -> bytes.
async fn fetch_meta_media(
    http: &reqwest::Client,
    graph_base_url: &str,
    permanent_token: &str,
    media_id: &str,
) -> Result<Vec<u8>, AppError> {
    if permanent_token.trim().is_empty() {
        return Err(AppError::internal(
            "WA_PERMANENT_TOKEN belum dikonfigurasi untuk unduh media Meta.",
        ));
    }

    let meta_url = format!("{}/{media_id}", graph_base_url.trim_end_matches('/'));
    let info: MetaMediaUrlResponse = http
        .get(&meta_url)
        .bearer_auth(permanent_token)
        .send()
        .await
        .map_err(|err| {
            tracing::error!(error = %err, media_id, "failed to fetch Meta media metadata");
            AppError::internal("gagal mengambil metadata media Meta WA")
        })?
        .error_for_status()
        .map_err(|err| {
            tracing::error!(error = %err, media_id, "Meta media metadata returned error status");
            AppError::internal("Meta Graph API menolak permintaan media")
        })?
        .json()
        .await
        .map_err(|err| {
            tracing::error!(error = %err, media_id, "failed to parse Meta media URL response");
            AppError::internal("respons metadata media Meta tidak valid")
        })?;

    let bytes = http
        .get(&info.url)
        .bearer_auth(permanent_token)
        .send()
        .await
        .map_err(|err| {
            tracing::error!(error = %err, media_id, "failed to download Meta media binary");
            AppError::internal("gagal mengunduh biner media Meta WA")
        })?
        .error_for_status()
        .map_err(|err| {
            tracing::error!(error = %err, media_id, "Meta media binary returned error status");
            AppError::internal("unduhan media Meta gagal")
        })?
        .bytes()
        .await
        .map_err(|err| {
            tracing::error!(error = %err, media_id, "failed to read Meta media bytes");
            AppError::internal("gagal membaca biner media Meta")
        })?;

    Ok(bytes.to_vec())
}

/// POST /api/webhooks/incoming (Simulator Inbox Web)
pub async fn incoming(
    session: AuthSession,
    State(state): State<AppState>,
    Json(req): Json<NormalizedIncomingMessage>,
) -> Result<(StatusCode, Json<IncomingWebhookResponse>), AppError> {
    let owner_email = session.owner_email();
    if !matches!(req.source_channel.as_str(), "WEB_SIMULATOR" | "META_WA") {
        return Err(AppError::validation(
            "source_channel wajib WEB_SIMULATOR atau META_WA.",
        ));
    }

    let external_message_id = req.external_message_id.trim();
    if external_message_id.is_empty() || external_message_id.len() > 128 {
        return Err(AppError::validation(
            "external_message_id wajib diisi (maks 128 karakter).",
        ));
    }

    let sender_phone = req.sender_phone.trim();
    if sender_phone.is_empty() || sender_phone.len() > 32 {
        return Err(AppError::validation(
            "sender_phone wajib diisi (maks 32 karakter).",
        ));
    }

    let sender_display_name = req.sender_display_name.trim();
    if sender_display_name.is_empty() || sender_display_name.len() > 120 {
        return Err(AppError::validation(
            "sender_display_name wajib diisi (maks 120 karakter).",
        ));
    }

    let message_text = req.message_text.trim();
    if message_text.is_empty() || message_text.chars().count() > MAX_MESSAGE_CHARS {
        return Err(AppError::validation(
            "message_text wajib diisi dan maksimal 1.000 karakter.",
        ));
    }

    let (receipt_image_data, receipt_sha256) = match req
        .receipt_image_base64
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
    {
        Some(b64) => {
            let raw = decode_base64_receipt(b64)?;
            let (uri, sha) = normalize_receipt_bytes(&raw)?;
            (Some(uri), Some(sha))
        }
        None => (None, None),
    };

    let received_at = req.received_at.unwrap_or_else(Utc::now);

    let insert_res: Result<(Uuid, String), sqlx::Error> = sqlx::query_as(
        "INSERT INTO incoming_chats (
            owner_email, source_channel, external_message_id, sender_phone, sender_display_name,
            message_text, receipt_image_data, receipt_sha256, processing_status, received_at
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'UNPROCESSED', $9)
         RETURNING id, processing_status",
    )
    .persistent(false)
    .bind(&owner_email)
    .bind(&req.source_channel)
    .bind(external_message_id)
    .bind(sender_phone)
    .bind(sender_display_name)
    .bind(message_text)
    .bind(&receipt_image_data)
    .bind(&receipt_sha256)
    .bind(received_at)
    .fetch_one(&state.db)
    .await;

    match insert_res {
        Ok((chat_id, processing_status)) => {
            let state_bg = state.clone();
            let owner_bg = owner_email.clone();
            tokio::spawn(async move {
                crate::agent::trigger_if_auto_run_enabled(&state_bg, &owner_bg).await;
            });
            Ok((
                StatusCode::CREATED,
                Json(IncomingWebhookResponse {
                    chat_id,
                    processing_status,
                    receipt_sha256,
                }),
            ))
        }
        Err(sqlx::Error::Database(db_err)) if db_err.code().as_deref() == Some("23505") => {
            Err(AppError::conflict(
                "Pesan dengan external_message_id tersebut sudah terdaftar.",
            ))
        }
        Err(err) => {
            tracing::error!(error = %err, "failed to insert incoming chat");
            Err(AppError::internal("gagal menyimpan pesan masuk"))
        }
    }
}

/// GET /api/webhooks/meta (Meta Webhook Verification Challenge)
pub async fn meta_verify(
    State(state): State<AppState>,
    Query(query): Query<MetaVerifyQuery>,
) -> Result<(StatusCode, String), (StatusCode, &'static str)> {
    let expected = state.config.wa_verify_token.trim();
    let mode_ok = query.mode.as_deref() == Some("subscribe");
    let token_ok = !expected.is_empty()
        && query
            .verify_token
            .as_deref()
            .is_some_and(|provided| constant_time_eq(provided.trim(), expected));

    if mode_ok && token_ok {
        if let Some(challenge) = query.challenge {
            return Ok((StatusCode::OK, challenge));
        }
    }

    Err((StatusCode::FORBIDDEN, "Forbidden"))
}

/// POST /api/webhooks/meta (Meta WhatsApp Cloud API Webhook Receiver)
pub async fn meta_receive(
    State(state): State<AppState>,
    headers: HeaderMap,
    body: Bytes,
) -> Result<Json<MetaReceiveResponse>, AppError> {
    let sig_header = headers
        .get("x-hub-signature-256")
        .and_then(|v| v.to_str().ok());

    if !verify_meta_signature(&state.config.wa_app_secret, sig_header, &body) {
        return Err(AppError::unauthorized(
            "Tanda tangan X-Hub-Signature-256 tidak valid.",
        ));
    }

    let payload: MetaWebhookPayload = serde_json::from_slice(&body)
        .map_err(|_| AppError::validation("Payload JSON webhook Meta tidak valid."))?;

    let mut received = 0usize;
    let mut triggered_owners = HashSet::new();

    for entry in payload.entry {
        for change in entry.changes {
            let Some(value) = change.value else {
                continue;
            };

            let display_phone = value
                .metadata
                .as_ref()
                .and_then(|m| m.display_phone_number.as_deref())
                .map(|s| s.chars().filter(|c| c.is_ascii_digit()).collect::<String>())
                .filter(|s| !s.is_empty());

            let owner_email = if let Some(ref digits) = display_phone {
                sqlx::query_scalar::<_, String>(
                    "SELECT LOWER(email) FROM owner_accounts
                     WHERE regexp_replace(whatsapp_number, '[^0-9]', '', 'g') = $1
                        OR ('62' || ltrim(regexp_replace(whatsapp_number, '[^0-9]', '', 'g'), '0')) = $1
                     LIMIT 1",
                )
                .persistent(false)
                .bind(digits)
                .fetch_optional(&state.db)
                .await
                .ok()
                .flatten()
                .unwrap_or_else(|| state.config.demo_owner_email.trim().to_ascii_lowercase())
            } else {
                state.config.demo_owner_email.trim().to_ascii_lowercase()
            };

            let contact_names: HashMap<&str, &str> = value
                .contacts
                .iter()
                .filter_map(|c| {
                    let name = c.profile.as_ref()?.name.as_deref()?.trim();
                    if name.is_empty() {
                        None
                    } else {
                        Some((c.wa_id.as_str(), name))
                    }
                })
                .collect();

            for msg in value.messages {
                let (raw_text, media_id) = match msg.msg_type.as_str() {
                    "text" => {
                        let Some(t) = msg.text.map(|b| b.body) else {
                            continue;
                        };
                        (t, None)
                    }
                    "image" => {
                        let Some(img) = msg.image else {
                            continue;
                        };
                        let caption = img
                            .caption
                            .filter(|c| !c.trim().is_empty())
                            .unwrap_or_else(|| "[Lampiran foto struk]".to_string());
                        (caption, Some(img.id))
                    }
                    _ => continue,
                };

                let message_text: String = raw_text.trim().chars().take(MAX_MESSAGE_CHARS).collect();
                if message_text.is_empty() {
                    continue;
                }

                let (receipt_image_data, receipt_sha256) = if let Some(mid) = media_id {
                    let raw_bytes = fetch_meta_media(
                        &state.http,
                        GRAPH_API_BASE_URL,
                        &state.config.wa_permanent_token,
                        &mid,
                    )
                    .await?;
                    let (uri, sha) = normalize_receipt_bytes(&raw_bytes)?;
                    (Some(uri), Some(sha))
                } else {
                    (None, None)
                };

                let sender_name = contact_names
                    .get(msg.from.as_str())
                    .copied()
                    .unwrap_or("Pelanggan WA");
                let sender_name_trunc: String = sender_name.chars().take(120).collect();
                let sender_phone_trunc: String = msg.from.trim().chars().take(32).collect();
                let ext_id_trunc: String = msg.id.trim().chars().take(128).collect();

                let received_at = msg
                    .timestamp
                    .as_deref()
                    .and_then(|ts| ts.parse::<i64>().ok())
                    .and_then(|secs| DateTime::from_timestamp(secs, 0))
                    .unwrap_or_else(Utc::now);

                let rows = sqlx::query(
                    "INSERT INTO incoming_chats (
                        owner_email, source_channel, external_message_id, sender_phone, sender_display_name,
                        message_text, receipt_image_data, receipt_sha256, processing_status, received_at
                     ) VALUES ($1, 'META_WA', $2, $3, $4, $5, $6, $7, 'UNPROCESSED', $8)
                     ON CONFLICT (owner_email, external_message_id) DO NOTHING",
                )
                .persistent(false)
                .bind(&owner_email)
                .bind(&ext_id_trunc)
                .bind(&sender_phone_trunc)
                .bind(&sender_name_trunc)
                .bind(&message_text)
                .bind(&receipt_image_data)
                .bind(&receipt_sha256)
                .bind(received_at)
                .execute(&state.db)
                .await
                .map_err(|err| {
                    tracing::error!(error = %err, "failed to insert Meta WA message");
                    AppError::internal("gagal menyimpan pesan Meta WA")
                })?;

                if rows.rows_affected() > 0 {
                    received += 1;
                    triggered_owners.insert(owner_email.clone());
                }
            }
        }
    }

    for owner in triggered_owners {
        let state_bg = state.clone();
        tokio::spawn(async move {
            crate::agent::trigger_if_auto_run_enabled(&state_bg, &owner).await;
        });
    }

    Ok(Json(MetaReceiveResponse { received }))
}

#[cfg(test)]
mod tests {
    use super::*;
    use axum::routing::get;
    use axum::Router;
    use image::{ImageBuffer, Rgb};

    fn make_test_png(width: u32, height: u32) -> Vec<u8> {
        let img = ImageBuffer::from_fn(width, height, |x, y| {
            Rgb([(x % 255) as u8, (y % 255) as u8, 128])
        });
        let mut out = std::io::Cursor::new(Vec::new());
        img.write_to(&mut out, ImageFormat::Png).unwrap();
        out.into_inner()
    }

    #[test]
    fn verifies_meta_hmac_sha256_signature() {
        let secret = "test-wa-app-secret";
        let body = br#"{"object":"whatsapp_business_account","entry":[]}"#;

        let mut mac = HmacSha256::new_from_slice(secret.as_bytes()).unwrap();
        mac.update(body);
        let sig = format!("sha256={}", hex::encode(mac.finalize().into_bytes()));

        assert!(verify_meta_signature(secret, Some(&sig), body));
        assert!(!verify_meta_signature(secret, Some("sha256=deadbeef"), body));
        assert!(!verify_meta_signature(secret, None, body));
        assert!(!verify_meta_signature("", Some(&sig), body));
    }

    #[test]
    fn resizes_large_image_to_768px_and_computes_sha256() {
        let big_png = make_test_png(1200, 900);
        let (data_uri, sha256) = normalize_receipt_bytes(&big_png).unwrap();

        assert!(data_uri.starts_with("data:image/jpeg;base64,"));
        assert_eq!(sha256.len(), 64);

        let b64 = data_uri.strip_prefix("data:image/jpeg;base64,").unwrap();
        let jpeg_bytes = STANDARD.decode(b64).unwrap();
        assert!(jpeg_bytes.len() < MAX_COMPRESSED_BYTES);

        let decoded = image::load_from_memory(&jpeg_bytes).unwrap();
        assert!(decoded.width() <= MAX_IMAGE_DIM);
        assert!(decoded.height() <= MAX_IMAGE_DIM);
        assert_eq!(decoded.width(), MAX_IMAGE_DIM);
    }

    #[test]
    fn rejects_non_image_payload() {
        let err = normalize_receipt_bytes(b"not an image at all").unwrap_err();
        assert_eq!(err.code, "VALIDATION_ERROR");
    }

    #[tokio::test]
    async fn downloads_meta_media_in_two_steps_with_bearer_token() {
        let png_bytes = make_test_png(400, 300);
        let png_for_route = png_bytes.clone();

        let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
        let addr = listener.local_addr().unwrap();
        let download_url = format!("http://{addr}/cdn/receipt.png");
        let url_for_meta = download_url.clone();

        let mock_app = Router::new()
            .route(
                "/media-123",
                get(move |headers: HeaderMap| {
                    let url = url_for_meta.clone();
                    async move {
                        let auth = headers
                            .get(axum::http::header::AUTHORIZATION)
                            .and_then(|v| v.to_str().ok());
                        assert_eq!(auth, Some("Bearer perm-token-xyz"));
                        Json(serde_json::json!({ "url": url }))
                    }
                }),
            )
            .route(
                "/cdn/receipt.png",
                get(move |headers: HeaderMap| {
                    let bytes = png_for_route.clone();
                    async move {
                        let auth = headers
                            .get(axum::http::header::AUTHORIZATION)
                            .and_then(|v| v.to_str().ok());
                        assert_eq!(auth, Some("Bearer perm-token-xyz"));
                        bytes
                    }
                }),
            );

        let server = tokio::spawn(async move {
            axum::serve(listener, mock_app).await.unwrap();
        });

        let client = reqwest::Client::builder().no_proxy().build().unwrap();
        let fetched = fetch_meta_media(
            &client,
            &format!("http://{addr}"),
            "perm-token-xyz",
            "media-123",
        )
        .await
        .unwrap();

        assert_eq!(fetched, png_bytes);
        let (uri, sha) = normalize_receipt_bytes(&fetched).unwrap();
        assert!(uri.starts_with("data:image/jpeg;base64,"));
        assert_eq!(sha.len(), 64);

        server.abort();
    }
}
