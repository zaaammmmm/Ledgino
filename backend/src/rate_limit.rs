use axum::http::HeaderMap;
use hmac::{Hmac, Mac};
use sha2::{Digest, Sha256};
use std::collections::HashMap;
use std::sync::Mutex;
use std::time::{Duration, Instant};

use crate::error::AppError;

type HmacSha256 = Hmac<Sha256>;

/// Simple in-memory sliding-window rate limiter keyed by SHA-256 IP hash.
/// shortcut: in-memory state resets on container restart; sufficient for single Railway container.
pub struct RateLimiter {
    window: Duration,
    max_requests: usize,
    buckets: Mutex<HashMap<String, Vec<Instant>>>,
}

impl RateLimiter {
    pub fn new(max_requests: usize, window: Duration) -> Self {
        Self {
            window,
            max_requests,
            buckets: Mutex::new(HashMap::new()),
        }
    }

    pub fn check_and_record(&self, key: &str) -> bool {
        let now = Instant::now();
        let cutoff = now.checked_sub(self.window).unwrap_or(now);

        let mut guard = self.buckets.lock().unwrap_or_else(|e| e.into_inner());
        let timestamps = guard.entry(key.to_string()).or_default();
        timestamps.retain(|&ts| ts >= cutoff);

        if timestamps.len() >= self.max_requests {
            return false;
        }
        timestamps.push(now);
        true
    }
}

pub fn client_ip_hash(headers: &HeaderMap) -> String {
    let raw_ip = headers
        .get("x-forwarded-for")
        .and_then(|v| v.to_str().ok())
        .and_then(|s| s.split(',').next())
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .or_else(|| {
            headers
                .get("x-real-ip")
                .and_then(|v| v.to_str().ok())
                .map(str::trim)
                .filter(|s| !s.is_empty())
        })
        .unwrap_or("unknown");

    let mut hasher = Sha256::new();
    hasher.update(raw_ip.as_bytes());
    hex::encode(hasher.finalize())
}

fn constant_time_eq(a: &str, b: &str) -> bool {
    let Ok(mut mac_a) = HmacSha256::new_from_slice(b"ledgino-judge-compare") else {
        return false;
    };
    mac_a.update(a.as_bytes());
    let digest_a = mac_a.finalize().into_bytes();

    let Ok(mut mac_b) = HmacSha256::new_from_slice(b"ledgino-judge-compare") else {
        return false;
    };
    mac_b.update(b.as_bytes());
    mac_b.verify_slice(&digest_a).is_ok()
}

/// Enforces `POST /api/agent/run` 10 req/hour/IP limit unless `X-Judge-Code` matches `JUDGE_ACCESS_CODE`.
#[allow(dead_code)]
pub fn check_agent_rate_limit(
    limiter: &RateLimiter,
    judge_access_code: &str,
    headers: &HeaderMap,
) -> Result<(), AppError> {
    let expected = judge_access_code.trim();
    if !expected.is_empty() {
        if let Some(provided) = headers
            .get("x-judge-code")
            .and_then(|v| v.to_str().ok())
            .map(str::trim)
        {
            if constant_time_eq(provided, expected) {
                return Ok(());
            }
        }
    }

    if !limiter.check_and_record(&client_ip_hash(headers)) {
        return Err(AppError::rate_limited(
            "Batas pengaman kuota per alamat IP (10 eksekusi agen per jam) telah tercapai. Masukkan Kode Akses Juri (X-Judge-Code) untuk melanjutkan.",
        ));
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use axum::http::HeaderValue;

    #[test]
    fn enforces_sliding_window_limit() {
        let limiter = RateLimiter::new(2, Duration::from_secs(60));
        assert!(limiter.check_and_record("ip-hash-1"));
        assert!(limiter.check_and_record("ip-hash-1"));
        assert!(!limiter.check_and_record("ip-hash-1"));
        assert!(limiter.check_and_record("ip-hash-2"));
    }

    #[test]
    fn bypasses_agent_rate_limit_with_valid_judge_code() {
        let limiter = RateLimiter::new(1, Duration::from_secs(60));
        let mut headers = HeaderMap::new();
        headers.insert("x-forwarded-for", HeaderValue::from_static("203.0.113.10"));

        assert!(check_agent_rate_limit(&limiter, "SECRET-JURI-2026", &headers).is_ok());
        assert!(check_agent_rate_limit(&limiter, "SECRET-JURI-2026", &headers).is_err());

        headers.insert("x-judge-code", HeaderValue::from_static("SECRET-JURI-2026"));
        assert!(check_agent_rate_limit(&limiter, "SECRET-JURI-2026", &headers).is_ok());
    }
}
