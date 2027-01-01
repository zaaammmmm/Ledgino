use axum::extract::State;
use axum::Json;
use serde::{Deserialize, Serialize};
use sqlx::FromRow;

use crate::auth::AuthSession;
use crate::error::AppError;
use crate::AppState;

const DEFAULT_BUSINESS_NAME: &str = "Dapur Kebuli Ibu Sari";
const DEFAULT_CATEGORY: &str = "F&B / Kuliner";
const DEFAULT_WHATSAPP: &str = "081234567890";
const DEFAULT_EWALLET_PROVIDER: &str = "GoPay";
const DEFAULT_EWALLET_NUMBER: &str = "081234567890";

#[derive(Serialize, Deserialize, Clone, Debug, FromRow)]
pub struct UmkmProfileDto {
    pub business_name: String,
    pub category: String,
    pub whatsapp_number: String,
    pub ewallet_provider: String,
    pub ewallet_number: String,
}

#[derive(Deserialize)]
pub struct UpdateProfileRequest {
    pub business_name: String,
    pub category: String,
    pub whatsapp_number: String,
    pub ewallet_provider: String,
    pub ewallet_number: String,
}

fn default_profile() -> UmkmProfileDto {
    UmkmProfileDto {
        business_name: DEFAULT_BUSINESS_NAME.to_string(),
        category: DEFAULT_CATEGORY.to_string(),
        whatsapp_number: DEFAULT_WHATSAPP.to_string(),
        ewallet_provider: DEFAULT_EWALLET_PROVIDER.to_string(),
        ewallet_number: DEFAULT_EWALLET_NUMBER.to_string(),
    }
}

fn empty_profile() -> UmkmProfileDto {
    UmkmProfileDto {
        business_name: String::new(),
        category: DEFAULT_CATEGORY.to_string(),
        whatsapp_number: String::new(),
        ewallet_provider: DEFAULT_EWALLET_PROVIDER.to_string(),
        ewallet_number: String::new(),
    }
}

pub(crate) fn normalize_wa_digits(raw: &str) -> String {
    let digits: String = raw.chars().filter(|c| c.is_ascii_digit()).collect();
    if digits.starts_with('0') {
        format!("62{}", digits.trim_start_matches('0'))
    } else {
        digits
    }
}

/// GET /api/profile
pub async fn get_profile(
    session: AuthSession,
    State(state): State<AppState>,
) -> Result<Json<UmkmProfileDto>, AppError> {
    let email = session.owner_email();
    let is_demo = session.is_demo(&state.config);
    let row: Option<UmkmProfileDto> = sqlx::query_as(
        "SELECT business_name, category, whatsapp_number, ewallet_provider, ewallet_number
         FROM owner_accounts
         WHERE LOWER(email) = $1",
    )
    .persistent(false)
    .bind(&email)
    .fetch_optional(&state.db)
    .await
    .map_err(|err| {
        tracing::error!(error = %err, "failed to load owner profile");
        AppError::internal("gagal mengambil profil usaha")
    })?;

    Ok(Json(row.unwrap_or_else(|| {
        if is_demo {
            default_profile()
        } else {
            empty_profile()
        }
    })))
}

/// PUT /api/profile
pub async fn update_profile(
    session: AuthSession,
    State(state): State<AppState>,
    Json(req): Json<UpdateProfileRequest>,
) -> Result<Json<UmkmProfileDto>, AppError> {
    let business_name = req.business_name.trim();
    if business_name.is_empty() || business_name.len() > 120 {
        return Err(AppError::validation(
            "business_name wajib diisi (maks 120 karakter).",
        ));
    }
    let category = req.category.trim();
    if category.is_empty() || category.len() > 80 {
        return Err(AppError::validation(
            "category wajib diisi (maks 80 karakter).",
        ));
    }
    let whatsapp_number = req.whatsapp_number.trim();
    if whatsapp_number.is_empty() || whatsapp_number.len() > 32 {
        return Err(AppError::validation(
            "whatsapp_number wajib diisi (maks 32 karakter).",
        ));
    }
    let normalized_wa = normalize_wa_digits(whatsapp_number);
    if normalized_wa.len() < 8 {
        return Err(AppError::validation(
            "whatsapp_number wajib berisi minimal 8 digit angka.",
        ));
    }
    if !session.is_demo(&state.config) && normalized_wa == normalize_wa_digits(DEFAULT_WHATSAPP) {
        return Err(AppError::conflict(
            "Nomor WhatsApp tersebut dicadangkan untuk akun demo.",
        ));
    }
    let ewallet_provider = req.ewallet_provider.trim();
    if ewallet_provider.is_empty() || ewallet_provider.len() > 40 {
        return Err(AppError::validation(
            "ewallet_provider wajib diisi (maks 40 karakter).",
        ));
    }
    let ewallet_number = req.ewallet_number.trim();
    if ewallet_number.is_empty() || ewallet_number.len() > 32 {
        return Err(AppError::validation(
            "ewallet_number wajib diisi (maks 32 karakter).",
        ));
    }

    let email = session.email.trim().to_ascii_lowercase();
    let saved: UmkmProfileDto = sqlx::query_as(
        "INSERT INTO owner_accounts (
            email, full_name, password_hash,
            business_name, category, whatsapp_number, ewallet_provider, ewallet_number,
            updated_at
         ) VALUES ($1, $2, 'demo-env-managed', $3, $4, $5, $6, $7, NOW())
         ON CONFLICT (email) DO UPDATE SET
            business_name = EXCLUDED.business_name,
            category = EXCLUDED.category,
            whatsapp_number = EXCLUDED.whatsapp_number,
            ewallet_provider = EXCLUDED.ewallet_provider,
            ewallet_number = EXCLUDED.ewallet_number,
            updated_at = NOW()
         RETURNING business_name, category, whatsapp_number, ewallet_provider, ewallet_number",
    )
    .persistent(false)
    .bind(&email)
    .bind(business_name)
    .bind(business_name)
    .bind(category)
    .bind(whatsapp_number)
    .bind(ewallet_provider)
    .bind(ewallet_number)
    .fetch_one(&state.db)
    .await
    .map_err(|err| {
        if let sqlx::Error::Database(ref db_err) = err {
            if db_err.code().as_deref() == Some("23505") {
                return AppError::conflict(
                    "Nomor WhatsApp tersebut sudah terdaftar pada akun lain.",
                );
            }
        }
        tracing::error!(error = %err, "failed to upsert owner profile");
        AppError::internal("gagal menyimpan profil usaha")
    })?;

    Ok(Json(saved))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn normalizes_indonesian_whatsapp_numbers_consistently() {
        assert_eq!(normalize_wa_digits("0812-3456-7890"), "6281234567890");
        assert_eq!(normalize_wa_digits("+62 812 3456 7890"), "6281234567890");
        assert_eq!(normalize_wa_digits(DEFAULT_WHATSAPP), "6281234567890");
    }
}
