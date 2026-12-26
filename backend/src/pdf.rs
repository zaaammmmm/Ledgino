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
    let layer = doc.get_page(page1).get_layer(layer1);
    let font_regular = doc
        .add_builtin_font(BuiltinFont::Helvetica)
        .map_err(|_| AppError::internal("gagal memuat font PDF Helvetica"))?;
    let font_bold = doc
        .add_builtin_font(BuiltinFont::HelveticaBold)
        .map_err(|_| AppError::internal("gagal memuat font PDF HelveticaBold"))?;

    let left_x = 15.0_f32;
    let mut y = 282.0_f32;

    let write_block = |y: &mut f32,
                       text: &str,
                       size: f32,
                       bold: bool,
                       max_chars: usize,
                       line_step: f32| {
        let font = if bold { &font_bold } else { &font_regular };
        for line in wrap_text(text, max_chars) {
            if *y < 18.0 {
                break;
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
    _session: AuthSession,
    State(state): State<AppState>,
    Path(approval_id): Path<Uuid>,
) -> Result<Response, AppError> {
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
         WHERE p.id = $1",
    )
    .persistent(false)
    .bind(approval_id)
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

    let pdf_bytes = render_iasc_pdf(&pdf_data)?;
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
}
