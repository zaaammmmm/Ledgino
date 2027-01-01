use axum::extract::{Path, State};
use axum::http::{header, HeaderValue, StatusCode};
use axum::response::{IntoResponse, Response};
use chrono::{DateTime, Utc};
use printpdf::{BuiltinFont, Mm, PdfDocument};
use serde_json::Value;
use sqlx::FromRow;
use uuid::Uuid;

use crate::auth::AuthSession;
use crate::error::{mask_phone, AppError};
use crate::AppState;

const IASC_BANNER: &str = "[DOKUMEN SIMULASI DATA SINTETIS - BUNDEL BUKTI INDIKASI KETIDAKSESUAIAN PEMBAYARAN (SIAP LAPOR IASC.OJK.GO.ID JIKA TERBUKTI)]";

#[derive(FromRow)]
struct ApprovalPdfRow {
    id: Uuid,
    chat_id: Uuid,
    risk_level: String,
    approval_status: String,
    agent_proposed_payload: Value,
    agent_reasoning: String,
    created_at: DateTime<Utc>,
    decided_at: Option<DateTime<Utc>>,
    source_channel: String,
    sender_phone: String,
    sender_display_name: String,
    message_text: String,
    receipt_sha256: Option<String>,
    extracted_receipt_cache: Option<Value>,
    received_at: DateTime<Utc>,
    mutation_ref: Option<String>,
    mutation_bank: Option<String>,
    mutation_amount: Option<i64>,
}

pub struct IascPdfData {
    pub approval_id: Uuid,
    pub chat_id: Uuid,
    pub approval_status: String,
    pub source_channel: String,
    pub sender_display_name: String,
    pub sender_phone_masked: String,
    pub received_at: DateTime<Utc>,
    pub decided_at: Option<DateTime<Utc>>,
    pub created_at: DateTime<Utc>,
    pub receipt_sha256: String,
    pub anomaly_category: String,
    pub claimed_amount_idr: Option<i64>,
    pub claimed_reference_code: String,
    pub claimed_sender_name: String,
    pub mutation_summary: String,
    pub discrepancy_evidence: String,
    pub agent_reasoning: String,
    pub message_text: String,
}

fn format_idr(amount: i64) -> String {
    let sign = if amount < 0 { "-" } else { "" };
    let digits = amount.unsigned_abs().to_string();
    let mut out = String::with_capacity(digits.len() + digits.len() / 3);
    for (idx, ch) in digits.chars().rev().enumerate() {
        if idx > 0 && idx % 3 == 0 {
            out.push('.');
        }
        out.push(ch);
    }
    let formatted: String = out.chars().rev().collect();
    format!("{sign}Rp{formatted}")
}

/// Keeps text safe for PDF BuiltinFont (WinAnsi/ASCII) and strips control characters.
fn sanitize_pdf_text(input: &str) -> String {
    input
        .chars()
        .map(|c| {
            if c == '\n' || c == '\r' || c == '\t' {
                ' '
            } else if c.is_ascii_graphic() || c == ' ' {
                c
            } else {
                ' '
            }
        })
        .collect()
}

fn wrap_text(input: &str, max_chars: usize) -> Vec<String> {
    let clean = sanitize_pdf_text(input);
    let mut lines = Vec::new();
    let mut current = String::new();

    for word in clean.split_whitespace() {
        if current.is_empty() {
            if word.len() > max_chars {
                for chunk in word.as_bytes().chunks(max_chars) {
                    lines.push(String::from_utf8_lossy(chunk).into_owned());
                }
            } else {
                current.push_str(word);
            }
        } else if current.len() + 1 + word.len() <= max_chars {
            current.push(' ');
            current.push_str(word);
        } else {
            lines.push(current);
            current = String::new();
            if word.len() > max_chars {
                for chunk in word.as_bytes().chunks(max_chars) {
                    lines.push(String::from_utf8_lossy(chunk).into_owned());
                }
            } else {
                current.push_str(word);
            }
        }
    }

    if !current.is_empty() {
        lines.push(current);
    }
    if lines.is_empty() {
        lines.push("-".to_string());
    }
    lines
}

pub fn render_iasc_pdf(data: &IascPdfData) -> Result<Vec<u8>, AppError> {
    let (doc, page1, layer1) = PdfDocument::new(
        "Ledgino - Bundel Bukti Indikasi Ketidaksesuaian Pembayaran",
        Mm(210.0),
        Mm(297.0),
        "Layer 1",
    );
    let mut layer = doc.get_page(page1).get_layer(layer1);
    let font_regular = doc
        .add_builtin_font(BuiltinFont::Helvetica)
        .map_err(|_| AppError::internal("gagal memuat font PDF Helvetica"))?;
    let font_bold = doc
        .add_builtin_font(BuiltinFont::HelveticaBold)
        .map_err(|_| AppError::internal("gagal memuat font PDF HelveticaBold"))?;

    let left_x = 15.0_f32;
    let mut y = 282.0_f32;

    let mut write_block = |y: &mut f32,
                           text: &str,
                           size: f32,
                           bold: bool,
                           max_chars: usize,
                           line_step: f32| {
        let font = if bold { &font_bold } else { &font_regular };
        for line in wrap_text(text, max_chars) {
            // REL-10: add a new A4 page instead of silently truncating long evidence/messages.
            if *y < 20.0 {
                let (next_page, next_layer) = doc.add_page(Mm(210.0), Mm(297.0), "Layer 1");
                layer = doc.get_page(next_page).get_layer(next_layer);
                *y = 282.0;
            }
            layer.use_text(line, size, Mm(left_x), Mm(*y), font);
            *y -= line_step;
        }
    };

    // Header banner
    write_block(&mut y, IASC_BANNER, 10.0, true, 78, 5.2);
    y -= 2.0;
    write_block(
        &mut y,
        "----------------------------------------------------------------------------------------",
        8.5,
        false,
        92,
        4.5,
    );

    // Section 1: Event & Identity Metadata (Phone Masked)
    write_block(
        &mut y,
        "1. IDENTITAS KEJADIAN & PENGIRIM (NOMOR HP TERSAMAR)",
        10.0,
        true,
        80,
        5.5,
    );
    write_block(
        &mut y,
        &format!("ID Persetujuan : {}", data.approval_id),
        9.0,
        false,
        88,
        4.6,
    );
    write_block(
        &mut y,
        &format!("ID Pesan       : {}", data.chat_id),
        9.0,
        false,
        88,
        4.6,
    );
    write_block(
        &mut y,
        &format!(
            "Kanal / Status : {} / {}",
            data.source_channel, data.approval_status
        ),
        9.0,
        false,
        88,
        4.6,
    );
    write_block(
        &mut y,
        &format!(
            "Waktu Masuk    : {}",
            data.received_at.format("%Y-%m-%d %H:%M:%S UTC")
        ),
        9.0,
        false,
        88,
        4.6,
    );
    let decision_ts = data
        .decided_at
        .unwrap_or(data.created_at)
        .format("%Y-%m-%d %H:%M:%S UTC");
    write_block(
        &mut y,
        &format!("Waktu Tinjau   : {decision_ts}"),
        9.0,
        false,
        88,
        4.6,
    );
    write_block(
        &mut y,
        &format!("Nama Pengirim  : {}", data.sender_display_name),
        9.0,
        false,
        88,
        4.6,
    );
    write_block(
        &mut y,
        &format!("Nomor HP       : {}", data.sender_phone_masked),
        9.0,
        false,
        88,
        4.6,
    );
    write_block(
        &mut y,
        &format!("SHA-256 Struk  : {}", data.receipt_sha256),
        9.0,
        false,
        88,
        4.6,
    );

    y -= 3.0;
    write_block(
        &mut y,
        "2. PERBANDINGAN KLAIM STRUK VS MUTASI REKENING BANK",
        10.0,
        true,
        80,
        5.5,
    );
    let claimed_amount_str = data
        .claimed_amount_idr
        .map(format_idr)
        .unwrap_or_else(|| "-".to_string());
    write_block(
        &mut y,
        &format!("Kategori Anomali      : {}", data.anomaly_category),
        9.0,
        true,
        88,
        4.8,
    );
    write_block(
        &mut y,
        &format!("Nominal Diklaim Struk : {claimed_amount_str}"),
        9.0,
        false,
        88,
        4.6,
    );
    write_block(
        &mut y,
        &format!("Referensi Diklaim     : {}", data.claimed_reference_code),
        9.0,
        false,
        88,
        4.6,
    );
    write_block(
        &mut y,
        &format!("Pengirim di Struk     : {}", data.claimed_sender_name),
        9.0,
        false,
        88,
        4.6,
    );
    write_block(
        &mut y,
        &format!("Hasil Cek Mutasi Bank : {}", data.mutation_summary),
        9.0,
        false,
        88,
        4.6,
    );

    y -= 3.0;
    write_block(
        &mut y,
        "3. BUKTI KETIDAKSESUAIAN & PENALARAN AGEN",
        10.0,
        true,
        80,
        5.5,
    );
    write_block(
        &mut y,
        &format!("Ringkasan Bukti: {}", data.discrepancy_evidence),
        9.0,
        false,
        88,
        4.6,
    );
    y -= 1.5;
    write_block(
        &mut y,
        &format!("Penalaran Agen: {}", data.agent_reasoning),
        9.0,
        false,
        88,
        4.6,
    );

    y -= 3.0;
    write_block(
        &mut y,
        "4. PESAN PESANAN MASUK (DITAHAN UNTUK VERIFIKASI)",
        10.0,
        true,
        80,
        5.5,
    );
    write_block(&mut y, &data.message_text, 9.0, false, 88, 4.6);

    y -= 4.0;
    write_block(
        &mut y,
        "Catatan: Dokumen ini adalah ringkasan verifikasi ketidaksesuaian pembayaran (bukan vonis otomatis). Pemilik UMKM dapat melampirkannya ke iasc.ojk.go.id apabila hasil verifikasi lanjutan mengonfirmasi adanya unsur penipuan.",
        8.0,
        false,
        94,
        4.2,
    );

    doc.save_to_bytes()
        .map_err(|_| AppError::internal("gagal menghasilkan biner PDF IASC"))
}

/// GET /api/approvals/{id}/iasc-bundle.pdf
pub async fn download_iasc_bundle(
    session: AuthSession,
    State(state): State<AppState>,
    Path(approval_id): Path<Uuid>,
) -> Result<Response, AppError> {
    let owner_email = session.owner_email();
    let row: Option<ApprovalPdfRow> = sqlx::query_as(
        "SELECT p.id, p.chat_id, p.risk_level, p.approval_status,
                p.agent_proposed_payload, p.agent_reasoning, p.created_at, p.decided_at,
                c.source_channel, c.sender_phone, c.sender_display_name, c.message_text,
                c.receipt_sha256, c.extracted_receipt_cache, c.received_at,
                m.reference_code AS mutation_ref, m.sender_bank_name AS mutation_bank,
                m.amount_idr AS mutation_amount
         FROM pending_approvals p
         JOIN incoming_chats c ON c.id = p.chat_id
         LEFT JOIN bank_mutations m ON m.id = p.matched_mutation_id
         WHERE p.id = $1 AND p.owner_email = $2",
    )
    .persistent(false)
    .bind(approval_id)
    .bind(&owner_email)
    .fetch_optional(&state.db)
    .await
    .map_err(|err| {
        tracing::error!(error = %err, %approval_id, "failed to load approval for IASC PDF");
        AppError::internal("gagal mengambil data bundel PDF IASC")
    })?;

    let row = row.ok_or_else(|| AppError::not_found("Usulan persetujuan tidak ditemukan."))?;
    if row.risk_level != "HIGH" {
        return Err(AppError::not_found(
            "Bundel PDF IASC hanya tersedia untuk usulan penahanan risiko tinggi (HIGH).",
        ));
    }

    let payload = &row.agent_proposed_payload;
    let cache = row.extracted_receipt_cache.as_ref();

    let anomaly_category = payload
        .get("anomaly_category")
        .and_then(|v| v.as_str())
        .unwrap_or("UNVERIFIED_MUTATION")
        .to_string();

    let claimed_amount_idr = payload
        .get("claimed_amount_idr")
        .and_then(|v| v.as_i64())
        .or_else(|| {
            cache
                .and_then(|c| c.get("claimed_amount_idr"))
                .and_then(|v| v.as_i64())
        });

    let claimed_reference_code = cache
        .and_then(|c| c.get("claimed_reference_code"))
        .and_then(|v| v.as_str())
        .or_else(|| payload.get("claimed_reference_code").and_then(|v| v.as_str()))
        .unwrap_or("-")
        .to_string();

    let claimed_sender_name = cache
        .and_then(|c| c.get("claimed_sender_name"))
        .and_then(|v| v.as_str())
        .unwrap_or(&row.sender_display_name)
        .to_string();

    let discrepancy_evidence = payload
        .get("discrepancy_evidence")
        .and_then(|v| v.as_str())
        .unwrap_or("Mutasi pembayaran yang sesuai belum ditemukan pada tabel mutasi bank.")
        .to_string();

    let mutation_summary = match (row.mutation_ref, row.mutation_bank, row.mutation_amount) {
        (Some(ref_code), Some(bank), Some(amt)) => {
            format!("Tercatat mutasi {ref_code} ({bank}) sebesar {}", format_idr(amt))
        }
        _ => "NIHIL - Tidak ditemukan mutasi kredit yang cocok pada tabel bank_mutations".to_string(),
    };

    let pdf_data = IascPdfData {
        approval_id: row.id,
        chat_id: row.chat_id,
        approval_status: row.approval_status,
        source_channel: row.source_channel,
        sender_display_name: row.sender_display_name,
        sender_phone_masked: mask_phone(&row.sender_phone),
        received_at: row.received_at,
        decided_at: row.decided_at,
        created_at: row.created_at,
        receipt_sha256: row.receipt_sha256.unwrap_or_else(|| "-".to_string()),
        anomaly_category,
        claimed_amount_idr,
        claimed_reference_code,
        claimed_sender_name,
        mutation_summary,
        discrepancy_evidence,
        agent_reasoning: row.agent_reasoning,
        message_text: row.message_text,
    };

    let pdf_bytes = tokio::task::spawn_blocking(move || render_iasc_pdf(&pdf_data))
        .await
        .map_err(|_| AppError::internal("gagal merender PDF IASC"))??;
    let disposition = format!("attachment; filename=\"iasc-bundle-{}.pdf\"", row.id);

    let mut resp = (StatusCode::OK, pdf_bytes).into_response();
    resp.headers_mut().insert(
        header::CONTENT_TYPE,
        HeaderValue::from_static("application/pdf"),
    );
    if let Ok(val) = HeaderValue::from_str(&disposition) {
        resp.headers_mut().insert(header::CONTENT_DISPOSITION, val);
    }
    Ok(resp)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn renders_valid_pdf_with_masked_phone_and_synthetic_banner() {
        let data = IascPdfData {
            approval_id: Uuid::new_v4(),
            chat_id: Uuid::new_v4(),
            approval_status: "APPROVED".to_string(),
            source_channel: "WEB_SIMULATOR".to_string(),
            sender_display_name: "Hendra Wijaya [DATA SINTETIS DEMO]".to_string(),
            sender_phone_masked: mask_phone("6281200000103"),
            received_at: Utc::now(),
            decided_at: Some(Utc::now()),
            created_at: Utc::now(),
            receipt_sha256: "a".repeat(64),
            anomaly_category: "UNVERIFIED_MUTATION".to_string(),
            claimed_amount_idr: Some(360_000),
            claimed_reference_code: "REF-FAKE-999".to_string(),
            claimed_sender_name: "Hendra Wijaya".to_string(),
            mutation_summary: "NIHIL - Tidak ditemukan mutasi kredit yang cocok".to_string(),
            discrepancy_evidence: "Nominal Rp360.000 dan REF-FAKE-999 nihil di bank_mutations."
                .to_string(),
            agent_reasoning: "Ditahan agar kuota 18 box tidak terpakai oleh struk belum terverifikasi."
                .to_string(),
            message_text: "Pesan 8 box Nasi Kebuli Ayam, sudah transfer Rp360.000".to_string(),
        };

        let bytes = render_iasc_pdf(&data).unwrap();
        assert!(bytes.starts_with(b"%PDF-"));
        assert!(bytes.len() > 500);
        assert_eq!(data.sender_phone_masked, "62812****0103");
        assert_eq!(format_idr(360_000), "Rp360.000");
    }

    #[test]
    fn renders_multi_page_pdf_when_content_exceeds_single_a4_page() {
        let long_text = "Bukti ketidaksesuaian pembayaran sangat panjang untuk menguji pagination. "
            .repeat(60);
        let data = IascPdfData {
            approval_id: Uuid::new_v4(),
            chat_id: Uuid::new_v4(),
            approval_status: "APPROVED".to_string(),
            source_channel: "WEB_SIMULATOR".to_string(),
            sender_display_name: "Hendra Wijaya [DATA SINTETIS DEMO]".to_string(),
            sender_phone_masked: mask_phone("6281200000103"),
            received_at: Utc::now(),
            decided_at: Some(Utc::now()),
            created_at: Utc::now(),
            receipt_sha256: "b".repeat(64),
            anomaly_category: "UNVERIFIED_MUTATION".to_string(),
            claimed_amount_idr: Some(360_000),
            claimed_reference_code: "REF-LONG-001".to_string(),
            claimed_sender_name: "Hendra Wijaya".to_string(),
            mutation_summary: "NIHIL".to_string(),
            discrepancy_evidence: long_text.clone(),
            agent_reasoning: long_text.clone(),
            message_text: long_text,
        };
        let bytes = render_iasc_pdf(&data).unwrap();
        assert!(bytes.starts_with(b"%PDF-"));
        let as_str = String::from_utf8_lossy(&bytes);
        let page_boxes = as_str.matches("/MediaBox").count();
        assert!(page_boxes >= 2, "expected >= 2 PDF pages, got {page_boxes}");
    }

    /// Live DB integration test for S3: post-COMMIT META_WA outbox resilience,
    /// `GET /api/approvals/{id}/iasc-bundle.pdf`, and `POST /api/audit-logs/{id}/retry-outbound`.
    /// Run with: `cargo test --manifest-path backend/Cargo.toml s3_pdf_and_outbox_live -- --ignored --nocapture`
    #[tokio::test]
    #[ignore]
    async fn s3_pdf_and_outbox_live() {
        let _ = dotenvy::from_filename("../.env");
        let _ = dotenvy::dotenv();
        let mut config = crate::config::Config::from_env().expect("env required");
        // Force invalid WA token so post-COMMIT outbox deterministically records FAILED (T-11)
        config.wa_phone_number_id = String::new();
        config.wa_permanent_token = String::new();

        let db = crate::db::connect(&config.database_url)
            .await
            .expect("db connect");
        let state = AppState {
            db: db.clone(),
            config: std::sync::Arc::new(config),
            http: reqwest::Client::new(),
            login_limiter: std::sync::Arc::new(crate::rate_limit::RateLimiter::new(
                10,
                std::time::Duration::from_secs(60),
            )),
            agent_limiter: std::sync::Arc::new(crate::rate_limit::RateLimiter::new(
                10,
                std::time::Duration::from_secs(60),
            )),
        };
        let session = AuthSession {
            email: state.config.demo_owner_email.clone(),
            expires_at: chrono::Utc::now() + chrono::Duration::hours(1),
        };

        let _ = crate::demo::reset(
            session.clone(),
            State(state.clone()),
            axum::Json(crate::demo::DemoResetRequest {
                scenario: crate::demo::ScenarioTag::ScenarioA,
            }),
        )
        .await
        .expect("demo reset");

        let chat_id: Uuid = sqlx::query_scalar(
            "INSERT INTO incoming_chats (
                source_channel, external_message_id, sender_phone, sender_display_name,
                message_text, receipt_sha256, processing_status
             ) VALUES (
                'META_WA', 'wamid.s3.live.001', '6281200000103',
                'Hendra Uji [DATA SINTETIS DEMO]', 'Pesan 8 box, bukti transfer terlampir',
                $1, 'AWAITING_APPROVAL'
             ) RETURNING id",
        )
        .persistent(false)
        .bind("a".repeat(64))
        .fetch_one(&db)
        .await
        .unwrap();

        let run_id: Uuid = sqlx::query_scalar(
            "INSERT INTO agent_runs (goal_prompt, scenario_tag, run_status)
             VALUES ('S3 live test', 'SCENARIO_A', 'AWAITING_HUMAN')
             RETURNING id",
        )
        .persistent(false)
        .fetch_one(&db)
        .await
        .unwrap();

        let approval_id: Uuid = sqlx::query_scalar(
            "INSERT INTO pending_approvals (
                agent_run_id, chat_id, risk_level, tool_name, agent_proposed_payload, agent_reasoning
             ) VALUES ($1, $2, 'HIGH', 'propose_fraud_hold_and_report', $3, 'Mutasi nihil di bank_mutations')
             RETURNING id",
        )
        .persistent(false)
        .bind(run_id)
        .bind(chat_id)
        .bind(serde_json::json!({
            "anomaly_category": "UNVERIFIED_MUTATION",
            "claimed_amount_idr": 360000,
            "claimed_reference_code": "REF-FAKE-999",
            "discrepancy_evidence": "Nominal Rp360.000 tidak ditemukan.",
            "draft_hold_reply": "Pesanan ditahan sementara untuk verifikasi mutasi."
        }))
        .fetch_one(&db)
        .await
        .unwrap();

        // 1. Decide high -> DB commits & post-COMMIT Meta WA outbox marks FAILED without rolling back DB
        let decided = crate::approvals::decide_high(
            session.clone(),
            State(state.clone()),
            Path(approval_id),
            axum::Json(crate::approvals::HighApprovalDecisionRequest {
                action: crate::approvals::HighAction::ApproveHold,
                draft_hold_reply: None,
            }),
        )
        .await
        .expect("decide_high")
        .0;
        assert!(decided.iasc_pdf_ready);
        assert_eq!(decided.outbound_delivery_status, "FAILED");

        // 2. Download IASC PDF bundle -> 200 application/pdf, valid %PDF- bytes
        let pdf_resp = download_iasc_bundle(session.clone(), State(state.clone()), Path(approval_id))
            .await
            .expect("download_iasc_bundle");
        assert_eq!(pdf_resp.status(), StatusCode::OK);
        assert_eq!(
            pdf_resp
                .headers()
                .get(header::CONTENT_TYPE)
                .and_then(|v| v.to_str().ok()),
            Some("application/pdf")
        );
        let body_bytes = axum::body::to_bytes(pdf_resp.into_body(), 1024 * 1024)
            .await
            .unwrap();
        assert!(body_bytes.starts_with(b"%PDF-"));
        assert!(body_bytes.len() > 500);

        // Non-existent approval -> 404
        let missing =
            download_iasc_bundle(session.clone(), State(state.clone()), Path(Uuid::new_v4())).await;
        assert_eq!(missing.unwrap_err().code, "NOT_FOUND");

        // 3. Retry outbound on FAILED row -> accepted (200)
        let retry_res = crate::outbox::retry_outbound(
            session.clone(),
            State(state.clone()),
            Path(decided.audit_id),
        )
        .await
        .expect("retry_outbound on FAILED")
        .0;
        assert_eq!(retry_res.audit_id, decided.audit_id);
        assert_eq!(retry_res.outbound_delivery_status, "FAILED");

        // Mark SENT manually and verify retry_outbound rejects with 409 CONFLICT
        sqlx::query("UPDATE executed_orders_audit SET outbound_delivery_status = 'SENT' WHERE id = $1")
            .persistent(false)
            .bind(decided.audit_id)
            .execute(&db)
            .await
            .unwrap();

        let retry_sent = crate::outbox::retry_outbound(
            session.clone(),
            State(state.clone()),
            Path(decided.audit_id),
        )
        .await;
        assert_eq!(retry_sent.unwrap_err().code, "CONFLICT");

        // Clean up back to SCENARIO_A
        let _ = crate::demo::reset(
            session,
            State(state),
            axum::Json(crate::demo::DemoResetRequest {
                scenario: crate::demo::ScenarioTag::ScenarioA,
            }),
        )
        .await
        .expect("final demo reset");
    }
}
