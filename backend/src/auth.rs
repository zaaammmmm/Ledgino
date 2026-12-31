use axum::extract::{FromRequestParts, State};
use axum::http::request::Parts;
use axum::http::{HeaderMap, StatusCode};
use axum::Json;
use base64::engine::general_purpose::URL_SAFE_NO_PAD;
use base64::Engine;
use chrono::{DateTime, Duration, Utc};
use hmac::{Hmac, Mac};
use serde::{Deserialize, Serialize};
use sha2::Sha256;
use sqlx::FromRow;
use uuid::Uuid;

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

#[derive(Deserialize)]
pub struct RegisterRequest {
    pub full_name: String,
    pub email: String,
    pub password: String,
}

#[derive(Serialize, Clone)]
pub struct DemoOwnerProfile {
    pub email: String,
    pub display_name: String,
    pub role: &'static str,
    pub is_demo: bool,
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
    pub fn owner_email(&self) -> String {
        self.email.trim().to_ascii_lowercase()
    }

    pub fn is_demo(&self, config: &Config) -> bool {
        self.email
            .trim()
            .eq_ignore_ascii_case(config.demo_owner_email.trim())
    }

    pub fn owner_profile(&self, is_demo: bool) -> DemoOwnerProfile {
        DemoOwnerProfile {
            email: self.email.clone(),
            display_name: if is_demo {
                DEMO_DISPLAY_NAME.to_string()
            } else {
                self.email.clone()
            },
            role: "UMKM_OWNER",
            is_demo,
        }
    }
}

// shortcut: HMAC-SHA256 + per-user UUID salt instead of argon2/bcrypt to avoid adding crates before code freeze; upgrade to argon2 for production
fn hash_password(password: &str, secret: &str) -> Result<String, AppError> {
    if secret.trim().is_empty() {
        return Err(AppError::internal("AUTH_TOKEN_SECRET belum dikonfigurasi."));
    }
    let salt = Uuid::new_v4().simple().to_string();
    let key = format!("{salt}:{secret}");
    let mut mac = HmacSha256::new_from_slice(key.as_bytes())
        .map_err(|_| AppError::internal("gagal inisialisasi hash kata sandi"))?;
    mac.update(password.as_bytes());
    let digest_hex = hex::encode(mac.finalize().into_bytes());
    Ok(format!("{salt}:{digest_hex}"))
}

fn verify_password(password: &str, stored: &str, secret: &str) -> bool {
    let Some((salt, expected_hex)) = stored.split_once(':') else {
        return false;
    };
    if salt.is_empty() || expected_hex.is_empty() || secret.trim().is_empty() {
        return false;
    }
    let key = format!("{salt}:{secret}");
    let Ok(mut mac) = HmacSha256::new_from_slice(key.as_bytes()) else {
        return false;
    };
    mac.update(password.as_bytes());
    let actual_hex = hex::encode(mac.finalize().into_bytes());
    constant_time_eq(&actual_hex, expected_hex)
}

#[derive(FromRow)]
struct OwnerAccountRow {
    email: String,
    full_name: String,
    password_hash: String,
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

    let email_trimmed = req.email.trim();
    let is_demo_email = email_trimmed.eq_ignore_ascii_case(state.config.demo_owner_email.trim());
    if is_demo_email && constant_time_eq(&req.password, &state.config.demo_owner_password) {
        let (token, expires_at) = issue_token(
            state.config.demo_owner_email.trim(),
            &state.config.auth_token_secret,
        )?;
        return Ok(Json(LoginResponse {
            token,
            expires_at,
            owner: DemoOwnerProfile {
                email: state.config.demo_owner_email.trim().to_string(),
                display_name: DEMO_DISPLAY_NAME.to_string(),
                role: "UMKM_OWNER",
                is_demo: true,
            },
        }));
    }

    let account: Option<OwnerAccountRow> = sqlx::query_as(
        "SELECT email, full_name, password_hash
         FROM owner_accounts
         WHERE LOWER(email) = $1",
    )
    .persistent(false)
    .bind(email_trimmed.to_ascii_lowercase())
    .fetch_optional(&state.db)
    .await
    .map_err(|err| {
        tracing::error!(error = %err, "failed to query owner_accounts on login");
        AppError::internal("gagal memeriksa akun pemilik")
    })?;

    if let Some(acc) = account {
        if acc.password_hash != "demo-env-managed"
            && verify_password(&req.password, &acc.password_hash, &state.config.auth_token_secret)
        {
            let (token, expires_at) = issue_token(&acc.email, &state.config.auth_token_secret)?;
            return Ok(Json(LoginResponse {
                token,
                expires_at,
                owner: DemoOwnerProfile {
                    email: acc.email,
                    display_name: acc.full_name,
                    role: "UMKM_OWNER",
                    is_demo: false,
                },
            }));
        }
    }

    Err(AppError::unauthorized(
        "Email atau kata sandi tidak sesuai. Gunakan kredensial Akun Demo Juri pada petunjuk di bawah atau tekan tombol Isi Otomatis Akun Demo Juri.",
    ))
}

/// POST /api/auth/register
pub async fn register(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(req): Json<RegisterRequest>,
) -> Result<(StatusCode, Json<LoginResponse>), AppError> {
    let ip_key = client_ip_hash(&headers);
    if !state.login_limiter.check_and_record(&ip_key) {
        return Err(AppError::rate_limited(
            "Terlalu banyak percobaan autentikasi dari IP ini (maks 10 kali per 15 menit). Coba lagi nanti.",
        ));
    }

    let full_name = req.full_name.trim();
    if full_name.chars().count() < 2 || full_name.len() > 120 {
        return Err(AppError::validation(
            "Nama lengkap wajib diisi (2-120 karakter).",
        ));
    }
    let email = req.email.trim().to_ascii_lowercase();
    if email.is_empty() || email.len() > 160 || !email.contains('@') {
        return Err(AppError::validation("Format email tidak valid."));
    }
    if req.password.chars().count() < 6 || req.password.len() > 128 {
        return Err(AppError::validation(
            "Kata sandi minimal 6 karakter dan maksimal 128 karakter.",
        ));
    }
    if email.eq_ignore_ascii_case(state.config.demo_owner_email.trim()) {
        return Err(AppError::conflict(
            "Email akun demo sudah terdaftar. Silakan masuk melalui tab Masuk.",
        ));
    }

    let password_hash = hash_password(&req.password, &state.config.auth_token_secret)?;
    let insert_res = sqlx::query(
        "INSERT INTO owner_accounts (email, full_name, password_hash, business_name, whatsapp_number, ewallet_number)
         VALUES ($1, $2, $3, $4, '', '')",
    )
    .persistent(false)
    .bind(&email)
    .bind(full_name)
    .bind(&password_hash)
    .bind(full_name)
    .execute(&state.db)
    .await;

    match insert_res {
        Ok(_) => {}
        Err(sqlx::Error::Database(db_err)) if db_err.code().as_deref() == Some("23505") => {
            return Err(AppError::conflict(
                "Email tersebut sudah terdaftar. Silakan masuk menggunakan akun Anda.",
            ));
        }
        Err(err) => {
            tracing::error!(error = %err, "failed to insert owner_accounts on register");
            return Err(AppError::internal("gagal mendaftarkan akun baru"));
        }
    }

    let (token, expires_at) = issue_token(&email, &state.config.auth_token_secret)?;
    Ok((
        StatusCode::CREATED,
        Json(LoginResponse {
            token,
            expires_at,
            owner: DemoOwnerProfile {
                email,
                display_name: full_name.to_string(),
                role: "UMKM_OWNER",
                is_demo: false,
            },
        }),
    ))
}

pub async fn session(
    State(state): State<AppState>,
    session: AuthSession,
) -> Json<SessionResponse> {
    let is_demo = session.is_demo(&state.config);
    let mut owner = session.owner_profile(is_demo);
    if !is_demo {
        if let Ok(Some(full_name)) = sqlx::query_scalar::<_, String>(
            "SELECT full_name FROM owner_accounts WHERE lower(email) = lower($1)",
        )
        .persistent(false)
        .bind(&session.email)
        .fetch_optional(&state.db)
        .await
        {
            if !full_name.trim().is_empty() {
                owner.display_name = full_name;
            }
        }
    }

    Json(SessionResponse {
        authenticated: true,
        expires_at: session.expires_at,
        owner,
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
        let (token, _) = issue_token("demo-juri@ledgino", secret).unwrap();
        let verified = verify_token(&token, secret).unwrap();
        assert_eq!(verified.email, "demo-juri@ledgino");
    }

    #[test]
    fn rejects_tampered_token() {
        let secret = "test-secret-key-at-least-32-bytes-long";
        let (token, _) = issue_token("demo-juri@ledgino", secret).unwrap();
        let tampered = format!("{token}00");
        assert!(verify_token(&tampered, secret).is_err());
        assert!(verify_token(&token, "wrong-secret").is_err());
    }

    #[test]
    fn hashes_and_verifies_password_with_salt() {
        let secret = "test-secret-key-at-least-32-bytes-long";
        let h1 = hash_password("rahasia123", secret).unwrap();
        let h2 = hash_password("rahasia123", secret).unwrap();
        assert_ne!(h1, h2);
        assert!(verify_password("rahasia123", &h1, secret));
        assert!(!verify_password("salah123", &h1, secret));
    }

    #[test]
    fn normalizes_owner_email_and_detects_demo_account() {
        let cfg = Config {
            database_url: String::new(),
            port: 8080,
            cors_allowed_origins: vec![],
            demo_owner_email: "demo-juri@ledgino".to_string(),
            demo_owner_password: String::new(),
            auth_token_secret: String::new(),
            judge_access_code: String::new(),
            gemini_api_key: String::new(),
            gemini_model: String::new(),
            wa_verify_token: String::new(),
            wa_app_secret: String::new(),
            wa_phone_number_id: String::new(),
            wa_permanent_token: String::new(),
        };
        let demo = AuthSession {
            email: "  Demo-Juri@Ledgino ".to_string(),
            expires_at: Utc::now(),
        };
        let real = AuthSession {
            email: "Sari@Warung.id".to_string(),
            expires_at: Utc::now(),
        };
        assert_eq!(demo.owner_email(), "demo-juri@ledgino");
        assert!(demo.is_demo(&cfg));
        assert_eq!(real.owner_email(), "sari@warung.id");
        assert!(!real.is_demo(&cfg));
    }
}
