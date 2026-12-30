use std::env;

#[derive(Clone, Debug)]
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

impl Config {
    pub fn from_env() -> Result<Self, String> {
        let database_url = required("DATABASE_URL")?;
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
                .unwrap_or_else(|_| "demo-juri@ledgino.local".to_string()),
            demo_owner_password: env::var("DEMO_OWNER_PASSWORD").unwrap_or_default(),
            auth_token_secret: env::var("AUTH_TOKEN_SECRET").unwrap_or_default(),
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
