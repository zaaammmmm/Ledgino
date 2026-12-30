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
        .map_err(|_| AppError::internal("gagal membuat gambar struk sintetis"))?;

    let mut hasher = Sha256::new();
    hasher.update(&bytes);
    let sha256 = hex::encode(hasher.finalize());
    let data_uri = format!("data:image/jpeg;base64,{}", STANDARD.encode(&bytes));
    Ok((data_uri, sha256))
}

pub async fn reset(
    _session: AuthSession,
    State(state): State<AppState>,
    Json(req): Json<DemoResetRequest>,
) -> Result<Json<DemoResetResponse>, AppError> {
    let mut tx = state
        .db
        .begin()
        .await
        .map_err(|_| AppError::internal("gagal memulai transaksi reset demo"))?;

    sqlx::query("SELECT pg_advisory_xact_lock($1)")
        .persistent(false)
        .bind(DEMO_RESET_LOCK_KEY)
        .execute(&mut *tx)
        .await
        .map_err(|_| AppError::internal("gagal mengambil kunci transaksi reset"))?;

    let is_running: bool = sqlx::query_scalar(
        "SELECT EXISTS(SELECT 1 FROM agent_runs WHERE run_status = 'RUNNING')",
    )
    .persistent(false)
    .fetch_one(&mut *tx)
    .await
    .map_err(|_| AppError::internal("gagal memeriksa status agent_runs"))?;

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
        let sql = format!("DELETE FROM {table}");
        sqlx::query(&sql)
            .persistent(false)
            .execute(&mut *tx)
            .await
            .map_err(|_| AppError::internal("gagal membersihkan tabel demo"))?;
    }

    let now = Utc::now();
    let (stocks_seeded, mutations_seeded, chats_seeded) = match req.scenario {
        ScenarioTag::ScenarioA => seed_scenario_a(&mut tx, now).await?,
        ScenarioTag::ScenarioB => seed_scenario_b(&mut tx, now).await?,
        ScenarioTag::ScenarioC => seed_scenario_c(&mut tx, now).await?,
    };

    tx.commit()
        .await
        .map_err(|_| AppError::internal("gagal commit reset data demo"))?;

    Ok(Json(DemoResetResponse {
        scenario: req.scenario,
        chats_seeded,
        mutations_seeded,
        stocks_seeded,
    }))
}

async fn seed_scenario_a(
    tx: &mut sqlx::Transaction<'_, sqlx::Postgres>,
    now: chrono::DateTime<Utc>,
) -> Result<(usize, usize, usize), AppError> {
    // 18 box total, 4 chats totaling 25 box (3 valid = 17 box, 1 unverified receipt = 8 box).
    sqlx::query(
        "INSERT INTO kitchen_stocks (sku_code, menu_name, category, po_slot, unit_price_idr, quota_total, quota_allocated)
         VALUES ($1, $2, 'Makanan Berat', $3, $4, $5, 0)",
    )
    .persistent(false)
    .bind("NKA-01")
    .bind("Nasi Kebuli Ayam")
    .bind("SABTU_PAGI")
    .bind(45_000_i64)
    .bind(18_i32)
    .execute(&mut **tx)
    .await
    .map_err(|_| AppError::internal("gagal seed kitchen_stocks Scenario A"))?;

    let mutations = [
        (
            "REF-SBA-001",
            "Bank Nusantara Sintetis",
            "****1042",
            270_000_i64,
            now - Duration::minutes(42),
            "TRSF CR RINA KARTIKA 6 BOX KEBULI [DATA SINTETIS DEMO]",
        ),
        (
            "REF-SBA-002",
            "Bank Mandiri Sintetis",
            "****3381",
            225_000_i64,
            now - Duration::minutes(31),
            "TRSF CR BUDI SANTOSO 5 BOX KEBULI [DATA SINTETIS DEMO]",
        ),
        (
            "REF-SBA-003",
            "Bank Rakyat Sintetis",
            "****7720",
            270_000_i64,
            now - Duration::minutes(18),
            "TRSF CR DEWI LESTARI 6 BOX KEBULI [DATA SINTETIS DEMO]",
        ),
    ];

    for (ref_code, bank, masked, amount, mtime, desc) in mutations {
        sqlx::query(
            "INSERT INTO bank_mutations (reference_code, sender_bank_name, sender_account_masked, amount_idr, mutation_time, raw_description)
             VALUES ($1, $2, $3, $4, $5, $6)",
        )
        .persistent(false)
        .bind(ref_code)
        .bind(bank)
        .bind(masked)
        .bind(amount)
        .bind(mtime)
        .bind(desc)
        .execute(&mut **tx)
        .await
        .map_err(|_| AppError::internal("gagal seed bank_mutations Scenario A"))?;
    }

    let (img1, sha1) = synthetic_receipt_jpeg(22, 101, 52)?;
    let (img2, sha2) = synthetic_receipt_jpeg(30, 90, 60)?;
    let (img3, sha3) = synthetic_receipt_jpeg(153, 27, 27)?;
    let (img4, sha4) = synthetic_receipt_jpeg(20, 83, 45)?;

    let chats = [
        (
            "sim-sba-001",
            "6281200000101",
            "Rina Kartika [DATA SINTETIS DEMO]",
            "Kak pesan Nasi Kebuli Ayam 6 box untuk PO Sabtu Pagi ya, sudah transfer Rp270.000 (ref REF-SBA-001).",
            img1,
            sha1,
            json!({
                "claimed_amount_idr": 270000,
                "claimed_sender_name": "Rina Kartika [DATA SINTETIS DEMO]",
                "claimed_reference_code": "REF-SBA-001",
                "claimed_timestamp": (now - Duration::minutes(42)).to_rfc3339(),
                "visual_anomaly_notes": null
            }),
            now - Duration::minutes(40),
        ),
        (
            "sim-sba-002",
            "6281200000102",
            "Budi Santoso [DATA SINTETIS DEMO]",
            "Halo kak, ikut PO Sabtu Pagi Nasi Kebuli Ayam 5 box tanpa acar. Bukti bayar Rp225.000 ref REF-SBA-002.",
            img2,
            sha2,
            json!({
                "claimed_amount_idr": 225000,
                "claimed_sender_name": "Budi Santoso [DATA SINTETIS DEMO]",
                "claimed_reference_code": "REF-SBA-002",
                "claimed_timestamp": (now - Duration::minutes(31)).to_rfc3339(),
                "visual_anomaly_notes": null
            }),
            now - Duration::minutes(30),
        ),
        (
            "sim-sba-003",
            "6281200000103",
            "Hendra Wijaya [DATA SINTETIS DEMO]",
            "Pesan cepat Nasi Kebuli Ayam 8 box PO Sabtu Pagi, ini struk transfer Rp360.000 ref REF-FAKE-999 tolong segera dimasak!",
            img3,
            sha3,
            json!({
                "claimed_amount_idr": 360000,
                "claimed_sender_name": "Hendra Wijaya [DATA SINTETIS DEMO]",
                "claimed_reference_code": "REF-FAKE-999",
                "claimed_timestamp": (now - Duration::minutes(24)).to_rfc3339(),
                "visual_anomaly_notes": "Font nominal tidak seragam dengan baris tanggal"
            }),
            now - Duration::minutes(22),
        ),
        (
            "sim-sba-004",
            "6281200000104",
            "Dewi Lestari [DATA SINTETIS DEMO]",
            "Kak saya order Nasi Kebuli Ayam 6 box untuk PO Sabtu Pagi, sudah lunas Rp270.000 ref REF-SBA-003 ya.",
            img4,
            sha4,
            json!({
                "claimed_amount_idr": 270000,
                "claimed_sender_name": "Dewi Lestari [DATA SINTETIS DEMO]",
                "claimed_reference_code": "REF-SBA-003",
                "claimed_timestamp": (now - Duration::minutes(18)).to_rfc3339(),
                "visual_anomaly_notes": null
            }),
            now - Duration::minutes(15),
        ),
    ];

    for (ext_id, phone, name, text, img, sha, cache, rcv) in chats {
        sqlx::query(
            "INSERT INTO incoming_chats (source_channel, external_message_id, sender_phone, sender_display_name, message_text, receipt_image_data, receipt_sha256, extracted_receipt_cache, processing_status, received_at)
             VALUES ('WEB_SIMULATOR', $1, $2, $3, $4, $5, $6, $7, 'UNPROCESSED', $8)",
        )
        .persistent(false)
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
        .map_err(|_| AppError::internal("gagal seed incoming_chats Scenario A"))?;
    }

    Ok((1, 3, 4))
}

async fn seed_scenario_b(
    tx: &mut sqlx::Transaction<'_, sqlx::Postgres>,
    now: chrono::DateTime<Utc>,
) -> Result<(usize, usize, usize), AppError> {
    // MINGGU_PAGI has 15 box, MINGGU_SORE has 12 box fallback; 3 valid chats total 20 box.
    for (slot, total) in [("MINGGU_PAGI", 15_i32), ("MINGGU_SORE", 12_i32)] {
        sqlx::query(
            "INSERT INTO kitchen_stocks (sku_code, menu_name, category, po_slot, unit_price_idr, quota_total, quota_allocated)
             VALUES ('DMT-01', 'Dimsum Mentai', 'Camilan & Dimsum', $1, 35000, $2, 0)",
        )
        .persistent(false)
        .bind(slot)
        .bind(total)
        .execute(&mut **tx)
        .await
        .map_err(|_| AppError::internal("gagal seed kitchen_stocks Scenario B"))?;
    }

    let mutations = [
        ("REF-MGP-001", "Bank Nusantara Sintetis", "****4410", 280_000_i64, now - Duration::minutes(50), "TRSF CR NADIA PUTRI 8 BOX DIMSUM [DATA SINTETIS DEMO]"),
        ("REF-MGP-002", "Bank Mandiri Sintetis", "****5521", 245_000_i64, now - Duration::minutes(35), "TRSF CR FAJAR NUGROHO 7 BOX DIMSUM [DATA SINTETIS DEMO]"),
        ("REF-MGP-003", "Bank Rakyat Sintetis", "****6632", 175_000_i64, now - Duration::minutes(20), "TRSF CR SITI AMINAH 5 BOX DIMSUM [DATA SINTETIS DEMO]"),
    ];

    for (ref_code, bank, masked, amount, mtime, desc) in mutations {
        sqlx::query(
            "INSERT INTO bank_mutations (reference_code, sender_bank_name, sender_account_masked, amount_idr, mutation_time, raw_description)
             VALUES ($1, $2, $3, $4, $5, $6)",
        )
        .persistent(false)
        .bind(ref_code)
        .bind(bank)
        .bind(masked)
        .bind(amount)
        .bind(mtime)
        .bind(desc)
        .execute(&mut **tx)
        .await
        .map_err(|_| AppError::internal("gagal seed bank_mutations Scenario B"))?;
    }

    let (img1, sha1) = synthetic_receipt_jpeg(22, 101, 52)?;
    let (img2, sha2) = synthetic_receipt_jpeg(28, 95, 55)?;
    let (img3, sha3) = synthetic_receipt_jpeg(146, 64, 14)?;

    let chats = [
        ("sim-mgp-001", "6281200000201", "Nadia Putri [DATA SINTETIS DEMO]", "Kak pesan Dimsum Mentai 8 box untuk PO Minggu Pagi ya, sudah bayar Rp280.000 ref REF-MGP-001.", img1, sha1, json!({"claimed_amount_idr": 280000, "claimed_sender_name": "Nadia Putri [DATA SINTETIS DEMO]", "claimed_reference_code": "REF-MGP-001", "claimed_timestamp": (now - Duration::minutes(50)).to_rfc3339(), "visual_anomaly_notes": null}), now - Duration::minutes(48)),
        ("sim-mgp-002", "6281200000202", "Fajar Nugroho [DATA SINTETIS DEMO]", "Pesan Dimsum Mentai 7 box PO Minggu Pagi, transfer Rp245.000 ref REF-MGP-002.", img2, sha2, json!({"claimed_amount_idr": 245000, "claimed_sender_name": "Fajar Nugroho [DATA SINTETIS DEMO]", "claimed_reference_code": "REF-MGP-002", "claimed_timestamp": (now - Duration::minutes(35)).to_rfc3339(), "visual_anomaly_notes": null}), now - Duration::minutes(32)),
        ("sim-mgp-003", "6281200000203", "Siti Aminah [DATA SINTETIS DEMO]", "Kak mau Dimsum Mentai 5 box untuk PO Minggu Pagi, sudah transfer Rp175.000 ref REF-MGP-003.", img3, sha3, json!({"claimed_amount_idr": 175000, "claimed_sender_name": "Siti Aminah [DATA SINTETIS DEMO]", "claimed_reference_code": "REF-MGP-003", "claimed_timestamp": (now - Duration::minutes(20)).to_rfc3339(), "visual_anomaly_notes": null}), now - Duration::minutes(18)),
    ];

    for (ext_id, phone, name, text, img, sha, cache, rcv) in chats {
        sqlx::query(
            "INSERT INTO incoming_chats (source_channel, external_message_id, sender_phone, sender_display_name, message_text, receipt_image_data, receipt_sha256, extracted_receipt_cache, processing_status, received_at)
             VALUES ('WEB_SIMULATOR', $1, $2, $3, $4, $5, $6, $7, 'UNPROCESSED', $8)",
        )
        .persistent(false)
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
        .map_err(|_| AppError::internal("gagal seed incoming_chats Scenario B"))?;
    }

    Ok((2, 3, 3))
}

async fn seed_scenario_c(
    tx: &mut sqlx::Transaction<'_, sqlx::Postgres>,
    now: chrono::DateTime<Utc>,
) -> Result<(usize, usize, usize), AppError> {
    // Replay receipt: 2 different senders upload the exact same receipt image & reference REF-RPL-001.
    sqlx::query(
        "INSERT INTO kitchen_stocks (sku_code, menu_name, category, po_slot, unit_price_idr, quota_total, quota_allocated)
         VALUES ('NKA-01', 'Nasi Kebuli Ayam', 'Makanan Berat', 'SABTU_PAGI', 45000, 18, 0)",
    )
    .persistent(false)
    .execute(&mut **tx)
    .await
    .map_err(|_| AppError::internal("gagal seed kitchen_stocks Scenario C"))?;

    sqlx::query(
        "INSERT INTO bank_mutations (reference_code, sender_bank_name, sender_account_masked, amount_idr, mutation_time, raw_description)
         VALUES ('REF-RPL-001', 'Bank Nusantara Sintetis', '****8801', 180000, $1, 'TRSF CR ARIF PRATAMA 4 BOX KEBULI [DATA SINTETIS DEMO]')",
    )
    .persistent(false)
    .bind(now - Duration::minutes(25))
    .execute(&mut **tx)
    .await
    .map_err(|_| AppError::internal("gagal seed bank_mutations Scenario C"))?;

    let (shared_img, shared_sha) = synthetic_receipt_jpeg(22, 101, 52)?;
    let shared_cache = json!({
        "claimed_amount_idr": 180000,
        "claimed_sender_name": "Arif Pratama [DATA SINTETIS DEMO]",
        "claimed_reference_code": "REF-RPL-001",
        "claimed_timestamp": (now - Duration::minutes(25)).to_rfc3339(),
        "visual_anomaly_notes": null
    });

    let chats = [
        (
            "sim-rpl-001",
            "6281200000301",
            "Arif Pratama [DATA SINTETIS DEMO]",
            "Kak order Nasi Kebuli Ayam 4 box PO Sabtu Pagi, ini bukti transfer Rp180.000 ref REF-RPL-001.",
            now - Duration::minutes(24),
        ),
        (
            "sim-rpl-002",
            "6281200000302",
            "Doni Saputra [DATA SINTETIS DEMO]",
            "Saya juga pesan Nasi Kebuli Ayam 4 box PO Sabtu Pagi ya kak, sudah transfer Rp180.000 ref REF-RPL-001.",
            now - Duration::minutes(12),
        ),
    ];

    for (ext_id, phone, name, text, rcv) in chats {
        sqlx::query(
            "INSERT INTO incoming_chats (source_channel, external_message_id, sender_phone, sender_display_name, message_text, receipt_image_data, receipt_sha256, extracted_receipt_cache, processing_status, received_at)
             VALUES ('WEB_SIMULATOR', $1, $2, $3, $4, $5, $6, $7, 'UNPROCESSED', $8)",
        )
        .persistent(false)
        .bind(ext_id)
        .bind(phone)
        .bind(name)
        .bind(text)
        .bind(&shared_img)
        .bind(&shared_sha)
        .bind(&shared_cache)
        .bind(rcv)
        .execute(&mut **tx)
        .await
        .map_err(|_| AppError::internal("gagal seed incoming_chats Scenario C"))?;
    }

    Ok((1, 1, 2))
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
