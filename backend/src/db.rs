use sqlx::postgres::{PgConnectOptions, PgPoolOptions};
use sqlx::PgPool;
use std::str::FromStr;
use std::time::Duration;

pub async fn connect(database_url: &str) -> Result<PgPool, sqlx::Error> {
    let mut opts = PgConnectOptions::from_str(database_url)?;

    // Disable prepared statement cache when connecting through Supavisor transaction pooler (port 6543).
    if database_url.contains(":6543") {
        opts = opts.statement_cache_capacity(0);
    }

    PgPoolOptions::new()
        .max_connections(10)
        .acquire_timeout(Duration::from_secs(10))
        .connect_with(opts)
        .await
}
