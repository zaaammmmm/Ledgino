use axum::extract::State;
use axum::Json;
use base64::engine::general_purpose::STANDARD;
use base64::Engine;
use chrono::{Duration, Utc};
use image::codecs::jpeg::JpegEncoder;
use image::{Rgb, RgbImage};
use serde::{Deserialize, Serialize};
use serde_json::json;
use sha2::{Digest, Sha256};

use crate::auth::AuthSession;
use crate::error::AppError;
use crate::AppState;

/// Also taken by `POST /api/agent/run`, so a reset and a new run cannot overlap.
pub(crate) const DEMO_RESET_LOCK_KEY: i64 = 73_64_01;

#[derive(Deserialize, Serialize, Clone, Copy, Debug, PartialEq, Eq)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum ScenarioTag {
    ScenarioA,
    ScenarioB,
    ScenarioC,
}

#[derive(Deserialize)]
pub struct DemoResetRequest {
    pub scenario: ScenarioTag,
}

#[derive(Serialize)]
pub struct DemoResetResponse {
    pub scenario: ScenarioTag,
    pub chats_seeded: usize,
    pub mutations_seeded: usize,
    pub stocks_seeded: usize,
}

fn log_internal<E: std::fmt::Display>(msg: &'static str) -> impl FnOnce(E) -> AppError {
    move |err| {
        tracing::error!(error = %err, "{msg}");
        AppError::internal(msg)
    }
}

/// Generates a compact synthetic JPEG receipt Data URI (<= 768px, < 10 KB) and its SHA-256 hash.
fn synthetic_receipt_jpeg(r: u8, g: u8, b: u8) -> Result<(String, String), AppError> {
    let mut img = RgbImage::from_pixel(320, 420, Rgb([250, 248, 245]));
    for y in 0..48 {
        for x in 0..320 {
            img.put_pixel(x, y, Rgb([r, g, b]));
        }
    }
    for y in (80..360).step_by(28) {
        for x in 24..296 {
            img.put_pixel(x, y, Rgb([214, 211, 209]));
        }
    }

    let mut bytes = Vec::new();
    let mut encoder = JpegEncoder::new_with_quality(&mut bytes, 78);
    encoder
        .encode_image(&img)
        .map_err(log_internal("gagal membuat gambar struk sintetis"))?;

    let mut hasher = Sha256::new();
    hasher.update(&bytes);
    let sha256 = hex::encode(hasher.finalize());
    let data_uri = format!("data:image/jpeg;base64,{}", STANDARD.encode(&bytes));
    Ok((data_uri, sha256))
}

pub async fn reset(
    session: AuthSession,
    State(state): State<AppState>,
    Json(req): Json<DemoResetRequest>,
) -> Result<Json<DemoResetResponse>, AppError> {
    if !session.is_demo(&state.config) {
        return Err(AppError::validation(
            "Reset skenario demo hanya tersedia untuk Akun Demo Juri.",
        ));
    }
    let owner_email = session.owner_email();

    let mut tx = state.db.begin().await.map_err(|err| {
        tracing::error!(error = %err, "failed to begin demo reset transaction");
        AppError::internal("gagal memulai transaksi reset demo")
    })?;

    // PERF-07: per-owner advisory lock matching `agent/run.rs` so unrelated owners never serialize.
    sqlx::query("SELECT pg_advisory_xact_lock(hashtext($1))")
        .persistent(false)
        .bind(&owner_email)
        .execute(&mut *tx)
        .await
        .map_err(|err| {
            tracing::error!(error = %err, "failed to acquire demo reset advisory lock");
            AppError::internal("gagal mengambil kunci transaksi reset")
        })?;

    let is_running: bool = sqlx::query_scalar(
        "SELECT EXISTS(SELECT 1 FROM agent_runs WHERE owner_email = $1 AND run_status = 'RUNNING')",
    )
    .persistent(false)
    .bind(&owner_email)
    .fetch_one(&mut *tx)
    .await
    .map_err(|err| {
        tracing::error!(error = %err, "failed to check running agent_runs during reset");
        AppError::internal("gagal memeriksa status agent_runs")
    })?;

    if is_running {
        return Err(AppError::conflict(
            "Tidak dapat mereset data demo saat siklus agen sedang RUNNING.",
        ));
    }

    for table in [
        "executed_orders_audit",
        "pending_approvals",
        "agent_runs",
        "incoming_chats",
        "bank_mutations",
        "kitchen_stocks",
    ] {
        let sql = format!("DELETE FROM {table} WHERE owner_email = $1");
        sqlx::query(&sql)
            .persistent(false)
            .bind(&owner_email)
            .execute(&mut *tx)
            .await
            .map_err(|err| {
                tracing::error!(error = %err, table, "failed to clear demo table");
                AppError::internal("gagal membersihkan tabel demo")
            })?;
    }

    let now = Utc::now();
    let (stocks_seeded, mutations_seeded, chats_seeded) = match req.scenario {
        ScenarioTag::ScenarioA => seed_scenario_a(&mut tx, &owner_email, now).await?,
        ScenarioTag::ScenarioB => seed_scenario_b(&mut tx, &owner_email, now).await?,
        ScenarioTag::ScenarioC => seed_scenario_c(&mut tx, &owner_email, now).await?,
    };

    tx.commit().await.map_err(|err| {
        tracing::error!(error = %err, "failed to commit demo reset");
        AppError::internal("gagal commit reset data demo")
    })?;

    Ok(Json(DemoResetResponse {
        scenario: req.scenario,
        chats_seeded,
        mutations_seeded,
        stocks_seeded,
    }))
}

async fn seed_scenario_a(
    tx: &mut sqlx::Transaction<'_, sqlx::Postgres>,
    owner_email: &str,
    now: chrono::DateTime<Utc>,
) -> Result<(usize, usize, usize), AppError> {
    // 18 box SABTU_PAGI (+ 2 other catalog slots); 4 chats totaling 25 box (3 valid = 17 box, 1 unverified = 8 box).
    let stocks = [
        ("KBL-AYM-SP", "Nasi Kebuli Ayam", "Makanan Berat", "SABTU_PAGI", 45_000_i64, 18_i32),
        ("KBL-AYM-SS", "Nasi Kebuli Ayam", "Makanan Berat", "SABTU_SORE", 45_000_i64, 15_i32),
        ("DMS-MNT-MP", "Dimsum Mentai Isi 8", "Camilan & Dimsum", "MINGGU_PAGI", 38_000_i64, 20_i32),
    ];
    for (sku, name, cat, slot, price, total) in stocks {
        sqlx::query(
            "INSERT INTO kitchen_stocks (owner_email, sku_code, menu_name, category, po_slot, unit_price_idr, quota_total, quota_allocated)
             VALUES ($1, $2, $3, $4, $5, $6, $7, 0)",
        )
        .persistent(false)
        .bind(owner_email)
        .bind(sku)
        .bind(name)
        .bind(cat)
        .bind(slot)
        .bind(price)
        .bind(total)
        .execute(&mut **tx)
        .await
        .map_err(log_internal("gagal seed kitchen_stocks Scenario A"))?;
    }

    let mutations = [
        (
            "GPY-2027-OK01",
            "GoPay [SINTETIS]",
            "0813****0202",
            270_000_i64,
            now - Duration::minutes(42),
            "GOPAY MASUK RATNA KUSUMA",
        ),
        (
            "SPY-2027-OK02",
            "ShopeePay [SINTETIS]",
            "0857****0303",
            270_000_i64,
            now - Duration::minutes(31),
            "SHOPEEPAY MASUK HENDRA WIJAYA",
        ),
        (
            "DNA-2027-OK03",
            "DANA [SINTETIS]",
            "0819****0404",
            225_000_i64,
            now - Duration::minutes(18),
            "DANA MASUK NADIA PUTRI",
        ),
    ];

    for (ref_code, bank, masked, amount, mtime, desc) in mutations {
        sqlx::query(
            "INSERT INTO bank_mutations (owner_email, reference_code, sender_bank_name, sender_account_masked, amount_idr, mutation_time, raw_description)
             VALUES ($1, $2, $3, $4, $5, $6, $7)",
        )
        .persistent(false)
        .bind(owner_email)
        .bind(ref_code)
        .bind(bank)
        .bind(masked)
        .bind(amount)
        .bind(mtime)
        .bind(desc)
        .execute(&mut **tx)
        .await
        .map_err(log_internal("gagal seed bank_mutations Scenario A"))?;
    }

    let (img1, sha1, img2, sha2, img3, sha3, img4, sha4) =
        tokio::task::spawn_blocking(|| -> Result<_, AppError> {
            let (img1, sha1) = synthetic_receipt_jpeg(153, 27, 27)?;
            let (img2, sha2) = synthetic_receipt_jpeg(22, 101, 52)?;
            let (img3, sha3) = synthetic_receipt_jpeg(30, 90, 60)?;
            let (img4, sha4) = synthetic_receipt_jpeg(20, 83, 45)?;
            Ok((img1, sha1, img2, sha2, img3, sha3, img4, sha4))
        })
        .await
        .map_err(log_internal("gagal membuat gambar struk sintetis Scenario A"))??;

    let chats = [
        (
            "META_WA",
            "wamid.demo.a1",
            "6281200000101",
            "Budi Santoso [SINTETIS]",
            "Halo Bu, saya pesan 8 box Nasi Kebuli Ayam untuk Sabtu Pagi ya. Ini bukti transfer Rp 350.000.",
            img1,
            sha1,
            json!({
                "claimed_amount_idr": 350000,
                "claimed_sender_name": "Budi Santoso",
                "claimed_reference_code": "GPY-2027-FAKE01",
                "claimed_timestamp": (now - Duration::minutes(44)).to_rfc3339(),
                "visual_anomaly_notes": "Font nominal berbeda tipis dari tanggal transaksi"
            }),
            now - Duration::minutes(43),
        ),
        (
            "META_WA",
            "wamid.demo.a2",
            "6281300000202",
            "Ibu Ratna [SINTETIS]",
            "Bu Sari, pesan 6 box Kebuli Ayam Sabtu Pagi, sambal dipisah ya. Sudah transfer Rp 270.000.",
            img2,
            sha2,
            json!({
                "claimed_amount_idr": 270000,
                "claimed_sender_name": "Ratna Kusuma",
                "claimed_reference_code": "GPY-2027-OK01",
                "claimed_timestamp": (now - Duration::minutes(42)).to_rfc3339(),
                "visual_anomaly_notes": null
            }),
            now - Duration::minutes(40),
        ),
        (
            "WEB_SIMULATOR",
            "sim.demo.a3",
            "6285700000303",
            "Pak Hendra [SINTETIS]",
            "Pesan 6 box Nasi Kebuli Ayam Sabtu Pagi untuk arisan RT. Transfer lunas Rp 270.000.",
            img3,
            sha3,
            json!({
                "claimed_amount_idr": 270000,
                "claimed_sender_name": "Hendra Wijaya",
                "claimed_reference_code": "SPY-2027-OK02",
                "claimed_timestamp": (now - Duration::minutes(31)).to_rfc3339(),
                "visual_anomaly_notes": null
            }),
            now - Duration::minutes(30),
        ),
        (
            "META_WA",
            "wamid.demo.a4",
            "6281900000404",
            "Mbak Nadia [SINTETIS]",
            "Assalamualaikum Bu, ikut PO 5 box Kebuli Ayam Sabtu Pagi ya. Bukti bayar Rp 225.000 terlampir.",
            img4,
            sha4,
            json!({
                "claimed_amount_idr": 225000,
                "claimed_sender_name": "Nadia Putri",
                "claimed_reference_code": "DNA-2027-OK03",
                "claimed_timestamp": (now - Duration::minutes(18)).to_rfc3339(),
                "visual_anomaly_notes": null
            }),
            now - Duration::minutes(15),
        ),
    ];

    for (channel, ext_id, phone, name, text, img, sha, cache, rcv) in chats {
        sqlx::query(
            "INSERT INTO incoming_chats (owner_email, source_channel, external_message_id, sender_phone, sender_display_name, message_text, receipt_image_data, receipt_sha256, extracted_receipt_cache, processing_status, received_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'UNPROCESSED', $10)",
        )
        .persistent(false)
        .bind(owner_email)
        .bind(channel)
        .bind(ext_id)
        .bind(phone)
        .bind(name)
        .bind(text)
        .bind(img)
        .bind(sha)
        .bind(cache)
        .bind(rcv)
        .execute(&mut **tx)
        .await
        .map_err(log_internal("gagal seed incoming_chats Scenario A"))?;
    }

    Ok((3, 3, 4))
}

async fn seed_scenario_b(
    tx: &mut sqlx::Transaction<'_, sqlx::Postgres>,
    owner_email: &str,
    now: chrono::DateTime<Utc>,
) -> Result<(usize, usize, usize), AppError> {
    // MINGGU_PAGI has 15 box, MINGGU_SORE has 12 box fallback; 3 valid chats total 20 box.
    for (sku, slot, total) in [
        ("DMS-MNT-MP", "MINGGU_PAGI", 15_i32),
        ("DMS-MNT-MS", "MINGGU_SORE", 12_i32),
    ] {
        sqlx::query(
            "INSERT INTO kitchen_stocks (owner_email, sku_code, menu_name, category, po_slot, unit_price_idr, quota_total, quota_allocated)
             VALUES ($1, $2, 'Dimsum Mentai Isi 8', 'Camilan & Dimsum', $3, 38000, $4, 0)",
        )
        .persistent(false)
        .bind(owner_email)
        .bind(sku)
        .bind(slot)
        .bind(total)
        .execute(&mut **tx)
        .await
        .map_err(log_internal("gagal seed kitchen_stocks Scenario B"))?;
    }

    let mutations = [
        ("GPY-2027-B001", "GoPay [SINTETIS]", "0813****0202", 304_000_i64, now - Duration::minutes(50), "GOPAY MASUK RATNA KUSUMA"),
        ("SPY-2027-B002", "ShopeePay [SINTETIS]", "0857****0303", 266_000_i64, now - Duration::minutes(35), "SHOPEEPAY MASUK HENDRA WIJAYA"),
        ("DNA-2027-B003", "DANA [SINTETIS]", "0819****0404", 190_000_i64, now - Duration::minutes(20), "DANA MASUK NADIA PUTRI"),
    ];

    for (ref_code, bank, masked, amount, mtime, desc) in mutations {
        sqlx::query(
            "INSERT INTO bank_mutations (owner_email, reference_code, sender_bank_name, sender_account_masked, amount_idr, mutation_time, raw_description)
             VALUES ($1, $2, $3, $4, $5, $6, $7)",
        )
        .persistent(false)
        .bind(owner_email)
        .bind(ref_code)
        .bind(bank)
        .bind(masked)
        .bind(amount)
        .bind(mtime)
        .bind(desc)
        .execute(&mut **tx)
        .await
        .map_err(log_internal("gagal seed bank_mutations Scenario B"))?;
    }

    let (img1, sha1, img2, sha2, img3, sha3) =
        tokio::task::spawn_blocking(|| -> Result<_, AppError> {
            let (img1, sha1) = synthetic_receipt_jpeg(22, 101, 52)?;
            let (img2, sha2) = synthetic_receipt_jpeg(28, 95, 55)?;
            let (img3, sha3) = synthetic_receipt_jpeg(146, 64, 14)?;
            Ok((img1, sha1, img2, sha2, img3, sha3))
        })
        .await
        .map_err(log_internal("gagal membuat gambar struk sintetis Scenario B"))??;

    let chats = [
        ("META_WA", "wamid.demo.b1", "6281300000202", "Ibu Ratna [SINTETIS]", "Bu Sari, pesan 8 box Dimsum Mentai untuk Minggu Pagi ya. Sudah bayar GoPay Rp 304.000.", img1, sha1, json!({"claimed_amount_idr": 304000, "claimed_sender_name": "Ratna Kusuma", "claimed_reference_code": "GPY-2027-B001", "claimed_timestamp": (now - Duration::minutes(50)).to_rfc3339(), "visual_anomaly_notes": null}), now - Duration::minutes(48)),
        ("WEB_SIMULATOR", "sim.demo.b2", "6285700000303", "Pak Hendra [SINTETIS]", "Pesan 7 box Dimsum Mentai Minggu Pagi untuk acara keluarga. ShopeePay lunas Rp 266.000.", img2, sha2, json!({"claimed_amount_idr": 266000, "claimed_sender_name": "Hendra Wijaya", "claimed_reference_code": "SPY-2027-B002", "claimed_timestamp": (now - Duration::minutes(35)).to_rfc3339(), "visual_anomaly_notes": null}), now - Duration::minutes(32)),
        ("META_WA", "wamid.demo.b3", "6281900000404", "Mbak Nadia [SINTETIS]", "Assalamualaikum Bu, pesan 5 box Dimsum Mentai Minggu Pagi ya. Transfer DANA Rp 190.000 terlampir.", img3, sha3, json!({"claimed_amount_idr": 190000, "claimed_sender_name": "Nadia Putri", "claimed_reference_code": "DNA-2027-B003", "claimed_timestamp": (now - Duration::minutes(20)).to_rfc3339(), "visual_anomaly_notes": null}), now - Duration::minutes(18)),
    ];

    for (channel, ext_id, phone, name, text, img, sha, cache, rcv) in chats {
        sqlx::query(
            "INSERT INTO incoming_chats (owner_email, source_channel, external_message_id, sender_phone, sender_display_name, message_text, receipt_image_data, receipt_sha256, extracted_receipt_cache, processing_status, received_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'UNPROCESSED', $10)",
        )
        .persistent(false)
        .bind(owner_email)
        .bind(channel)
        .bind(ext_id)
        .bind(phone)
        .bind(name)
        .bind(text)
        .bind(img)
        .bind(sha)
        .bind(cache)
        .bind(rcv)
        .execute(&mut **tx)
        .await
        .map_err(log_internal("gagal seed incoming_chats Scenario B"))?;
    }

    Ok((2, 3, 3))
}

async fn seed_scenario_c(
    tx: &mut sqlx::Transaction<'_, sqlx::Postgres>,
    owner_email: &str,
    now: chrono::DateTime<Utc>,
) -> Result<(usize, usize, usize), AppError> {
    // Replay receipt: Rudi Hartono re-submits Ibu Ratna's receipt image & reference GPY-2027-OK01.
    let stocks = [
        ("KBL-AYM-SP", "Nasi Kebuli Ayam", "Makanan Berat", "SABTU_PAGI", 45_000_i64, 18_i32),
        ("KBL-AYM-SS", "Nasi Kebuli Ayam", "Makanan Berat", "SABTU_SORE", 45_000_i64, 15_i32),
        ("DMS-MNT-MP", "Dimsum Mentai Isi 8", "Camilan & Dimsum", "MINGGU_PAGI", 38_000_i64, 20_i32),
    ];
    for (sku, name, cat, slot, price, total) in stocks {
        sqlx::query(
            "INSERT INTO kitchen_stocks (owner_email, sku_code, menu_name, category, po_slot, unit_price_idr, quota_total, quota_allocated)
             VALUES ($1, $2, $3, $4, $5, $6, $7, 0)",
        )
        .persistent(false)
        .bind(owner_email)
        .bind(sku)
        .bind(name)
        .bind(cat)
        .bind(slot)
        .bind(price)
        .bind(total)
        .execute(&mut **tx)
        .await
        .map_err(log_internal("gagal seed kitchen_stocks Scenario C"))?;
    }

    let mutations = [
        ("GPY-2027-OK01", "GoPay [SINTETIS]", "0813****0202", 270_000_i64, now - Duration::minutes(42), "GOPAY MASUK RATNA KUSUMA"),
        ("SPY-2027-OK02", "ShopeePay [SINTETIS]", "0857****0303", 270_000_i64, now - Duration::minutes(31), "SHOPEEPAY MASUK HENDRA WIJAYA"),
        ("DNA-2027-OK03", "DANA [SINTETIS]", "0819****0404", 225_000_i64, now - Duration::minutes(18), "DANA MASUK NADIA PUTRI"),
    ];
    for (ref_code, bank, masked, amount, mtime, desc) in mutations {
        sqlx::query(
            "INSERT INTO bank_mutations (owner_email, reference_code, sender_bank_name, sender_account_masked, amount_idr, mutation_time, raw_description)
             VALUES ($1, $2, $3, $4, $5, $6, $7)",
        )
        .persistent(false)
        .bind(owner_email)
        .bind(ref_code)
        .bind(bank)
        .bind(masked)
        .bind(amount)
        .bind(mtime)
        .bind(desc)
        .execute(&mut **tx)
        .await
        .map_err(log_internal("gagal seed bank_mutations Scenario C"))?;
    }

    let (shared_img, shared_sha, img3, sha3, img4, sha4) =
        tokio::task::spawn_blocking(|| -> Result<_, AppError> {
            let (shared_img, shared_sha) = synthetic_receipt_jpeg(22, 101, 52)?;
            let (img3, sha3) = synthetic_receipt_jpeg(30, 90, 60)?;
            let (img4, sha4) = synthetic_receipt_jpeg(20, 83, 45)?;
            Ok((shared_img, shared_sha, img3, sha3, img4, sha4))
        })
        .await
        .map_err(log_internal("gagal membuat gambar struk sintetis Scenario C"))??;

    let chats = [
        (
            "META_WA",
            "wamid.demo.a2",
            "6281300000202",
            "Ibu Ratna [SINTETIS]",
            "Bu Sari, pesan 6 box Kebuli Ayam Sabtu Pagi, sambal dipisah ya. Sudah transfer Rp 270.000.",
            shared_img.clone(),
            shared_sha.clone(),
            json!({
                "claimed_amount_idr": 270000,
                "claimed_sender_name": "Ratna Kusuma",
                "claimed_reference_code": "GPY-2027-OK01",
                "claimed_timestamp": (now - Duration::minutes(42)).to_rfc3339(),
                "visual_anomaly_notes": null
            }),
            now - Duration::minutes(40),
        ),
        (
            "WEB_SIMULATOR",
            "sim.demo.a3",
            "6285700000303",
            "Pak Hendra [SINTETIS]",
            "Pesan 6 box Nasi Kebuli Ayam Sabtu Pagi untuk arisan RT. Transfer lunas Rp 270.000.",
            img3,
            sha3,
            json!({
                "claimed_amount_idr": 270000,
                "claimed_sender_name": "Hendra Wijaya",
                "claimed_reference_code": "SPY-2027-OK02",
                "claimed_timestamp": (now - Duration::minutes(31)).to_rfc3339(),
                "visual_anomaly_notes": null
            }),
            now - Duration::minutes(30),
        ),
        (
            "META_WA",
            "wamid.demo.c1",
            "6282100000505",
            "Rudi Hartono [SINTETIS]",
            "Halo Bu, saya pesan 6 box Nasi Kebuli Ayam Sabtu Pagi. Bukti bayar GoPay Rp 270.000 sudah saya kirim ya.",
            shared_img,
            shared_sha,
            json!({
                "claimed_amount_idr": 270000,
                "claimed_sender_name": "Ratna Kusuma",
                "claimed_reference_code": "GPY-2027-OK01",
                "claimed_timestamp": (now - Duration::minutes(42)).to_rfc3339(),
                "visual_anomaly_notes": "Hash file dan kode referensi identik dengan struk pesanan Ibu Ratna"
            }),
            now - Duration::minutes(24),
        ),
        (
            "META_WA",
            "wamid.demo.a4",
            "6281900000404",
            "Mbak Nadia [SINTETIS]",
            "Assalamualaikum Bu, ikut PO 5 box Kebuli Ayam Sabtu Pagi ya. Bukti bayar Rp 225.000 terlampir.",
            img4,
            sha4,
            json!({
                "claimed_amount_idr": 225000,
                "claimed_sender_name": "Nadia Putri",
                "claimed_reference_code": "DNA-2027-OK03",
                "claimed_timestamp": (now - Duration::minutes(18)).to_rfc3339(),
                "visual_anomaly_notes": null
            }),
            now - Duration::minutes(15),
        ),
    ];

    for (channel, ext_id, phone, name, text, img, sha, cache, rcv) in chats {
        sqlx::query(
            "INSERT INTO incoming_chats (owner_email, source_channel, external_message_id, sender_phone, sender_display_name, message_text, receipt_image_data, receipt_sha256, extracted_receipt_cache, processing_status, received_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'UNPROCESSED', $10)",
        )
        .persistent(false)
        .bind(owner_email)
        .bind(channel)
        .bind(ext_id)
        .bind(phone)
        .bind(name)
        .bind(text)
        .bind(img)
        .bind(sha)
        .bind(cache)
        .bind(rcv)
        .execute(&mut **tx)
        .await
        .map_err(log_internal("gagal seed incoming_chats Scenario C"))?;
    }

    Ok((3, 3, 4))
}

#[cfg(test)]
mod tests {
    use super::synthetic_receipt_jpeg;

    #[test]
    fn generates_valid_compact_jpeg_data_uri() {
        let (uri, sha) = synthetic_receipt_jpeg(22, 101, 52).unwrap();
        assert!(uri.starts_with("data:image/jpeg;base64,"));
        assert_eq!(sha.len(), 64);
        assert!(uri.len() < 250_000);
    }
}
