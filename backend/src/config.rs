use std::{env, fmt};

const MIN_AUTH_SECRET_BYTES: usize = 32;

#[derive(Clone)]
pub struct Config {
    pub database_url: String,
    pub port: u16,
    pub cors_allowed_origins: Vec<String>,
    pub demo_owner_email: String,
    pub demo_owner_password: String,
    pub auth_token_secret: String,
    pub judge_access_code: String,
    pub gemini_api_key: String,
    pub gemini_model: String,
    pub wa_verify_token: String,
    pub wa_app_secret: String,
    pub wa_phone_number_id: String,
    pub wa_permanent_token: String,
}

impl fmt::Debug for Config {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.debug_struct("Config")
            .field("database_url", &"[REDACTED]")
            .field("port", &self.port)
            .field("cors_allowed_origins", &self.cors_allowed_origins)
            .field("demo_owner_email", &self.demo_owner_email)
            .field("demo_owner_password", &"[REDACTED]")
            .field("auth_token_secret", &"[REDACTED]")
            .field("judge_access_code", &"[REDACTED]")
            .field("gemini_api_key", &"[REDACTED]")
            .field("gemini_model", &self.gemini_model)
            .field("wa_verify_token", &"[REDACTED]")
            .field("wa_app_secret", &"[REDACTED]")
            .field("wa_phone_number_id", &self.wa_phone_number_id)
            .field("wa_permanent_token", &"[REDACTED]")
            .finish()
    }
}

impl Config {
    pub fn from_env() -> Result<Self, String> {
        let database_url = required("DATABASE_URL")?;
        let auth_token_secret = required("AUTH_TOKEN_SECRET")?;
        if auth_token_secret.trim().len() < MIN_AUTH_SECRET_BYTES {
            return Err(format!(
                "AUTH_TOKEN_SECRET must be at least {MIN_AUTH_SECRET_BYTES} bytes"
            ));
        }

        let port = env::var("PORT")
            .ok()
            .and_then(|v| v.parse::<u16>().ok())
            .unwrap_or(8080);

        let cors_allowed_origins = env::var("CORS_ALLOWED_ORIGINS")
            .unwrap_or_else(|_| "http://localhost:5173".to_string())
            .split(',')
            .map(|s| s.trim().to_string())
            .filter(|s| !s.is_empty())
            .collect();

        Ok(Self {
            database_url,
            port,
            cors_allowed_origins,
            demo_owner_email: env::var("DEMO_OWNER_EMAIL")
                .unwrap_or_else(|_| "demo-juri@ledgino".to_string()),
            demo_owner_password: env::var("DEMO_OWNER_PASSWORD").unwrap_or_default(),
            auth_token_secret,
            judge_access_code: env::var("JUDGE_ACCESS_CODE").unwrap_or_default(),
            gemini_api_key: env::var("GEMINI_API_KEY").unwrap_or_default(),
            gemini_model: env::var("GEMINI_MODEL")
                .unwrap_or_else(|_| "gemini-3.5-flash-lite".to_string()),
            wa_verify_token: env::var("WA_VERIFY_TOKEN").unwrap_or_default(),
            wa_app_secret: env::var("WA_APP_SECRET").unwrap_or_default(),
            wa_phone_number_id: env::var("WA_PHONE_NUMBER_ID").unwrap_or_default(),
            wa_permanent_token: env::var("WA_PERMANENT_TOKEN").unwrap_or_default(),
        })
    }
}

fn required(key: &str) -> Result<String, String> {
    env::var(key)
        .ok()
        .filter(|v| !v.trim().is_empty())
        .ok_or_else(|| format!("missing required env var: {key}"))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn debug_output_redacts_all_secrets() {
        let cfg = Config {
            database_url: "postgres://user:supersecret@db/app".to_string(),
            port: 8080,
            cors_allowed_origins: vec!["https://ledgino.web.id".to_string()],
            demo_owner_email: "demo-juri@ledgino".to_string(),
            demo_owner_password: "secret-demo-password".to_string(),
            auth_token_secret: "secret-token-signing-key-32-bytes-long".to_string(),
            judge_access_code: "secret-judge-code".to_string(),
            gemini_api_key: "AIzaSecretGeminiKey".to_string(),
            gemini_model: "gemini-3.5-flash-lite".to_string(),
            wa_verify_token: "secret-verify-token".to_string(),
            wa_app_secret: "secret-app-secret".to_string(),
            wa_phone_number_id: "12345".to_string(),
            wa_permanent_token: "EAAGSecretPermanentToken".to_string(),
        };
        let rendered = format!("{cfg:?}");
        for secret in [
            "supersecret",
            "secret-demo-password",
            "secret-token-signing-key",
            "secret-judge-code",
            "AIzaSecretGeminiKey",
            "secret-verify-token",
            "secret-app-secret",
            "EAAGSecretPermanentToken",
        ] {
            assert!(!rendered.contains(secret), "leaked secret: {secret}");
        }
        assert!(rendered.contains("demo-juri@ledgino"));
    }
}
