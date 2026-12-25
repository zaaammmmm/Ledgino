use axum::extract::{FromRequestParts, State};
use axum::http::request::Parts;
use axum::http::HeaderMap;
use axum::Json;
use base64::engine::general_purpose::URL_SAFE_NO_PAD;
use base64::Engine;
use chrono::{DateTime, Duration, Utc};
use hmac::{Hmac, Mac};
use serde::{Deserialize, Serialize};
use sha2::Sha256;

use crate::config::Config;
use crate::error::AppError;
use crate::rate_limit::client_ip_hash;
use crate::AppState;

type HmacSha256 = Hmac<Sha256>;

const SESSION_TTL_HOURS: i64 = 24;
const DEMO_DISPLAY_NAME: &str = "Dapur Kebuli Ibu Sari [AKUN DEMO SINTETIS]";

#[derive(Deserialize)]
pub struct LoginRequest {
    pub email: String,
    pub password: String,
}

#[derive(Serialize, Clone)]
pub struct DemoOwnerProfile {
    pub email: String,
    pub display_name: &'static str,
    pub role: &'static str,
}

#[derive(Serialize)]
pub struct LoginResponse {
    pub token: String,
    pub expires_at: DateTime<Utc>,
    pub owner: DemoOwnerProfile,
}

#[derive(Serialize)]
pub struct SessionResponse {
    pub authenticated: bool,
    pub expires_at: DateTime<Utc>,
    pub owner: DemoOwnerProfile,
}

#[derive(Serialize)]
pub struct LogoutResponse {
    pub logged_out: bool,
}

#[derive(Serialize, Deserialize)]
struct TokenClaims {
    email: String,
    role: String,
    exp: i64,
}

#[derive(Clone, Debug)]
pub struct AuthSession {
    pub email: String,
    pub expires_at: DateTime<Utc>,
}

impl AuthSession {
    pub fn owner_profile(&self) -> DemoOwnerProfile {
        DemoOwnerProfile {
            email: self.email.clone(),
            display_name: DEMO_DISPLAY_NAME,
            role: "UMKM_OWNER",
        }
    }
}

pub fn issue_token(email: &str, secret: &str) -> Result<(String, DateTime<Utc>), AppError> {
    if secret.trim().is_empty() {
        return Err(AppError::internal("AUTH_TOKEN_SECRET belum dikonfigurasi."));
    }

    let expires_at = Utc::now() + Duration::hours(SESSION_TTL_HOURS);
    let claims = TokenClaims {
        email: email.to_string(),
        role: "UMKM_OWNER".to_string(),
        exp: expires_at.timestamp(),
    };

    let payload_json =
        serde_json::to_vec(&claims).map_err(|_| AppError::internal("gagal serialisasi token"))?;
    let payload_b64 = URL_SAFE_NO_PAD.encode(payload_json);

    let mut mac = HmacSha256::new_from_slice(secret.as_bytes())
        .map_err(|_| AppError::internal("gagal inisialisasi HMAC"))?;
    mac.update(payload_b64.as_bytes());
    let sig_hex = hex::encode(mac.finalize().into_bytes());

    Ok((format!("{payload_b64}.{sig_hex}"), expires_at))
}

pub fn verify_token(token: &str, secret: &str) -> Result<AuthSession, AppError> {
    if secret.trim().is_empty() {
        return Err(AppError::internal("AUTH_TOKEN_SECRET belum dikonfigurasi."));
    }

    let (payload_b64, sig_hex) = token.split_once('.').ok_or_else(|| {
        AppError::unauthorized("Token sesi tidak valid. Silakan masuk kembali di /login.")
    })?;

    let sig_bytes = hex::decode(sig_hex).map_err(|_| {
        AppError::unauthorized("Tanda tangan token tidak valid. Silakan masuk kembali.")
    })?;

    let mut mac = HmacSha256::new_from_slice(secret.as_bytes())
        .map_err(|_| AppError::internal("gagal inisialisasi HMAC"))?;
    mac.update(payload_b64.as_bytes());
    mac.verify_slice(&sig_bytes).map_err(|_| {
        AppError::unauthorized("Token sesi tidak sah. Silakan masuk kembali di /login.")
    })?;

    let payload_bytes = URL_SAFE_NO_PAD
        .decode(payload_b64)
        .map_err(|_| AppError::unauthorized("Payload token rusak."))?;
    let claims: TokenClaims = serde_json::from_slice(&payload_bytes)
        .map_err(|_| AppError::unauthorized("Struktur token tidak valid."))?;

    let now = Utc::now().timestamp();
    if claims.exp <= now {
        return Err(AppError::unauthorized(
            "Sesi akun demo telah berakhir setelah 24 jam. Silakan masuk kembali untuk melanjutkan pengujian.",
        ));
    }

    let expires_at = DateTime::from_timestamp(claims.exp, 0)
        .ok_or_else(|| AppError::unauthorized("Timestamp kedaluwarsa token tidak valid."))?;

    Ok(AuthSession {
        email: claims.email,
        expires_at,
    })
}

pub fn extract_bearer(headers: &HeaderMap) -> Option<&str> {
    headers
        .get(axum::http::header::AUTHORIZATION)
        .and_then(|v| v.to_str().ok())
        .and_then(|s| s.strip_prefix("Bearer "))
        .map(str::trim)
        .filter(|s| !s.is_empty())
}

/// Helper for SSE endpoint (`GET /api/agent/runs/:id/stream`) supporting Bearer header or `?token=`.
#[allow(dead_code)]
pub fn verify_bearer_or_query(
    config: &Config,
    headers: &HeaderMap,
    query_token: Option<&str>,
) -> Result<AuthSession, AppError> {
    let token = extract_bearer(headers)
        .or_else(|| query_token.map(str::trim).filter(|s| !s.is_empty()))
        .ok_or_else(|| {
            AppError::unauthorized("Autentikasi diperlukan. Silakan masuk dengan Akun Demo Juri.")
        })?;
    verify_token(token, &config.auth_token_secret)
}

impl FromRequestParts<AppState> for AuthSession {
    type Rejection = AppError;

    async fn from_request_parts(
        parts: &mut Parts,
        state: &AppState,
    ) -> Result<Self, Self::Rejection> {
        let token = extract_bearer(&parts.headers).ok_or_else(|| {
            AppError::unauthorized("Autentikasi diperlukan. Silakan masuk dengan Akun Demo Juri.")
        })?;
        verify_token(token, &state.config.auth_token_secret)
    }
}

fn constant_time_eq(a: &str, b: &str) -> bool {
    let mut mac_a = match HmacSha256::new_from_slice(b"ledgino-cred-compare") {
        Ok(m) => m,
        Err(_) => return false,
    };
    mac_a.update(a.as_bytes());
    let digest_a = mac_a.finalize().into_bytes();

    let mut mac_b = match HmacSha256::new_from_slice(b"ledgino-cred-compare") {
        Ok(m) => m,
        Err(_) => return false,
    };
    mac_b.update(b.as_bytes());
    mac_b.verify_slice(&digest_a).is_ok()
}

pub async fn login(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(req): Json<LoginRequest>,
) -> Result<Json<LoginResponse>, AppError> {
    let ip_key = client_ip_hash(&headers);
    if !state.login_limiter.check_and_record(&ip_key) {
        return Err(AppError::rate_limited(
            "Terlalu banyak percobaan login dari IP ini (maks 10 kali per 15 menit). Coba lagi nanti.",
        ));
    }

    if state.config.demo_owner_password.trim().is_empty() {
        return Err(AppError::internal(
            "DEMO_OWNER_PASSWORD belum dikonfigurasi di server.",
        ));
    }

    let email_ok = req
        .email
        .trim()
        .eq_ignore_ascii_case(state.config.demo_owner_email.trim());
    let pass_ok = constant_time_eq(&req.password, &state.config.demo_owner_password);

    if !email_ok || !pass_ok {
        return Err(AppError::unauthorized(
            "Email atau kata sandi tidak sesuai. Gunakan kredensial Akun Demo Juri pada petunjuk di bawah atau tekan tombol Isi Otomatis Akun Demo Juri.",
        ));
    }

    let (token, expires_at) = issue_token(
        state.config.demo_owner_email.trim(),
        &state.config.auth_token_secret,
    )?;

    Ok(Json(LoginResponse {
        token,
        expires_at,
        owner: DemoOwnerProfile {
            email: state.config.demo_owner_email.trim().to_string(),
            display_name: DEMO_DISPLAY_NAME,
            role: "UMKM_OWNER",
        },
    }))
}

pub async fn session(session: AuthSession) -> Json<SessionResponse> {
    Json(SessionResponse {
        authenticated: true,
        expires_at: session.expires_at,
        owner: session.owner_profile(),
    })
}

pub async fn logout(_session: AuthSession) -> Json<LogoutResponse> {
    Json(LogoutResponse { logged_out: true })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn issues_and_verifies_valid_hmac_token() {
        let secret = "test-secret-key-at-least-32-bytes-long";
        let (token, _) = issue_token("demo-juri@ledgino.local", secret).unwrap();
        let verified = verify_token(&token, secret).unwrap();
        assert_eq!(verified.email, "demo-juri@ledgino.local");
    }

    #[test]
    fn rejects_tampered_token() {
        let secret = "test-secret-key-at-least-32-bytes-long";
        let (token, _) = issue_token("demo-juri@ledgino.local", secret).unwrap();
        let tampered = format!("{token}00");
        assert!(verify_token(&tampered, secret).is_err());
        assert!(verify_token(&token, "wrong-secret").is_err());
    }
}
