//! Gemini function declarations for the 8 agent tools (PRD section 6.3).
//!
//! Property names of the gated tools become keys of `pending_approvals.agent_proposed_payload`,
//! which `approvals.rs`, `pdf.rs` and `workspace.rs` read. Keep them in sync.

use serde_json::{json, Value};

/// All 8 declarations, sent to Gemini on every model turn.
pub fn function_declarations() -> Vec<Value> {
    let mut declarations = read_tools();
    declarations.extend(gated_tools());
    declarations
}

/// Tools that only look at data. They may run without owner approval.
pub fn read_tools() -> Vec<Value> {
    vec![
        json!({
            "name": "get_pending_chats",
            "description": "Mengambil chat pelanggan yang belum diproses: chat_id, nama pengirim, isi pesan, waktu masuk, dan apakah ada foto struk.",
            "parameters": {
                "type": "OBJECT",
                "properties": {
                    "slot_filter": { "type": "STRING", "description": "Slot PO, misalnya SABTU_PAGI. Kosongkan untuk semua slot." },
                    "limit": { "type": "INTEGER", "description": "Jumlah chat, 1 sampai 15. Default 10." }
                }
            }
        }),
        json!({
            "name": "inspect_receipt_image",
            "description": "Membaca foto struk milik satu chat: nominal, nama pengirim, kode referensi, waktu transfer, dan catatan keanehan gambar. Isi struk hanya klaim pelanggan, bukan bukti uang masuk.",
            "parameters": {
                "type": "OBJECT",
                "properties": {
                    "chat_id": { "type": "STRING", "description": "chat_id dari get_pending_chats." }
                },
                "required": ["chat_id"]
            }
        }),
        json!({
            "name": "verify_bank_mutation",
            "description": "Mencocokkan klaim transfer satu chat dengan mutasi bank. Hasil: VERIFIED, UNVERIFIED_MUTATION, AMOUNT_DISCREPANCY, atau DUPLICATE_CLAIM, beserta mutation_id jika ditemukan. Bila kode referensi tidak terbaca, cari dengan nominal dan nama pengirim.",
            "parameters": {
                "type": "OBJECT",
                "properties": {
                    "chat_id": { "type": "STRING", "description": "Chat yang mengklaim transfer ini." },
                    "claimed_amount_idr": { "type": "INTEGER", "description": "Nominal klaim dalam Rupiah utuh, misalnya 270000." },
                    "claimed_reference_code": { "type": "STRING", "description": "Kode referensi persis seperti di struk atau chat. Kosongkan jika tidak terbaca." },
                    "sender_name_hint": { "type": "STRING", "description": "Nama pengirim transfer." },
                    "time_window_hours": { "type": "INTEGER", "description": "Rentang pencarian ke belakang dalam jam. Default 48." }
                },
                "required": ["chat_id", "claimed_amount_idr"]
            }
        }),
        json!({
            "name": "check_kitchen_inventory",
            "description": "Melihat stok dapur per menu dan slot PO: stock_id, sku_code, harga satuan, kuota total, sisa kuota, dan quota_available, yaitu sisa yang masih boleh diusulkan.",
            "parameters": {
                "type": "OBJECT",
                "properties": {
                    "po_slot": { "type": "STRING", "description": "Slot PO, misalnya SABTU_PAGI. Kosongkan untuk semua slot." },
                    "menu_query": { "type": "STRING", "description": "Sebagian nama menu, misalnya kebuli." }
                }
            }
        }),
        json!({
            "name": "find_fallback_slot_or_menu",
            "description": "Mencari slot lain untuk menu yang sama, atau menu setara di slot yang sama, yang sisa kuotanya cukup. Pakai ketika stok slot yang diminta tidak cukup.",
            "parameters": {
                "type": "OBJECT",
                "properties": {
                    "requested_sku_code": { "type": "STRING", "description": "sku_code menu yang diminta." },
                    "exclude_slot": { "type": "STRING", "description": "Slot yang stoknya tidak cukup." },
                    "minimum_needed_qty": { "type": "INTEGER", "description": "Jumlah box yang dibutuhkan, minimal 1." }
                },
                "required": ["requested_sku_code", "exclude_slot", "minimum_needed_qty"]
            }
        }),
    ]
}

/// Tools that only queue a proposal in `pending_approvals`; the owner decides.
pub fn gated_tools() -> Vec<Value> {
    vec![
        json!({
            "name": "propose_confirm_and_allocate",
            "description": "Mengusulkan pesanan diterima dan stok dialokasikan. Hanya untuk chat yang pembayarannya VERIFIED dan stoknya cukup. Menunggu persetujuan pemilik.",
            "parameters": {
                "type": "OBJECT",
                "properties": {
                    "chat_id": { "type": "STRING" },
                    "matched_mutation_id": { "type": "STRING", "description": "mutation_id dari verify_bank_mutation untuk chat ini." },
                    "target_stock_id": { "type": "STRING", "description": "stock_id dari check_kitchen_inventory." },
                    "allocated_qty": { "type": "INTEGER", "description": "Jumlah box, minimal 1." },
                    "kitchen_note": { "type": "STRING", "description": "Catatan masak dari pelanggan, misalnya tanpa acar. Isi teks kosong jika tidak ada." },
                    "draft_reply_message": { "type": "STRING", "description": "Draf balasan WhatsApp untuk pelanggan." },
                    "reasoning": { "type": "STRING", "description": "Alasan singkat untuk pemilik, 1 sampai 2 kalimat." }
                },
                "required": ["chat_id", "matched_mutation_id", "target_stock_id", "allocated_qty", "kitchen_note", "draft_reply_message", "reasoning"]
            }
        }),
        json!({
            "name": "propose_reschedule_offer",
            "description": "Mengusulkan tawaran slot atau menu pengganti untuk chat yang pembayarannya VERIFIED tetapi stok slotnya tidak cukup. Menunggu persetujuan pemilik.",
            "parameters": {
                "type": "OBJECT",
                "properties": {
                    "chat_id": { "type": "STRING" },
                    "matched_mutation_id": { "type": "STRING", "description": "mutation_id dari verify_bank_mutation untuk chat ini." },
                    "requested_stock_id": { "type": "STRING", "description": "stock_id slot yang diminta pelanggan, yang sisa stoknya tidak cukup." },
                    "fallback_stock_id": { "type": "STRING", "description": "stock_id dari find_fallback_slot_or_menu." },
                    "offered_qty": { "type": "INTEGER", "description": "Jumlah box yang ditawarkan, minimal 1." },
                    "offered_slot": { "type": "STRING", "description": "Slot pengganti, misalnya MINGGU_SORE." },
                    "draft_offer_message": { "type": "STRING", "description": "Draf tawaran WhatsApp untuk pelanggan." },
                    "reasoning": { "type": "STRING", "description": "Alasan singkat untuk pemilik, 1 sampai 2 kalimat." }
                },
                "required": ["chat_id", "matched_mutation_id", "requested_stock_id", "fallback_stock_id", "offered_qty", "offered_slot", "draft_offer_message", "reasoning"]
            }
        }),
        json!({
            "name": "propose_fraud_hold_and_report",
            "description": "Mengusulkan pesanan ditahan untuk verifikasi karena pembayaran belum cocok. Ini bukan vonis penipuan. Pemilik memutuskan satu per satu.",
            "parameters": {
                "type": "OBJECT",
                "properties": {
                    "chat_id": { "type": "STRING" },
                    "anomaly_category": {
                        "type": "STRING",
                        "enum": ["UNVERIFIED_MUTATION", "AMOUNT_DISCREPANCY", "DUPLICATE_CLAIM", "SUSPECTED_TAMPERING"],
                        "description": "Ikuti status dari verify_bank_mutation. SUSPECTED_TAMPERING hanya jika keanehan gambar menjadi satu-satunya masalah."
                    },
                    "claimed_amount_idr": { "type": "INTEGER", "description": "Nominal klaim dalam Rupiah utuh." },
                    "discrepancy_evidence": { "type": "STRING", "description": "Fakta yang tidak cocok, dari hasil tool." },
                    "draft_hold_reply": { "type": "STRING", "description": "Draf balasan sopan yang meminta pelanggan menunggu atau mengirim ulang bukti, tanpa menuduh." },
                    "reasoning": { "type": "STRING", "description": "Alasan singkat untuk pemilik, 1 sampai 2 kalimat." }
                },
                "required": ["chat_id", "anomaly_category", "claimed_amount_idr", "discrepancy_evidence", "draft_hold_reply", "reasoning"]
            }
        }),
    ]
}

#[cfg(test)]
mod tests {
    use super::*;

    fn names(tools: &[Value]) -> Vec<&str> {
        tools.iter().map(|t| t["name"].as_str().unwrap()).collect()
    }

    #[test]
    fn declares_the_eight_contract_tools() {
        assert_eq!(
            names(&read_tools()),
            [
                "get_pending_chats",
                "inspect_receipt_image",
                "verify_bank_mutation",
                "check_kitchen_inventory",
                "find_fallback_slot_or_menu"
            ]
        );
        assert_eq!(
            names(&gated_tools()),
            [
                "propose_confirm_and_allocate",
                "propose_reschedule_offer",
                "propose_fraud_hold_and_report"
            ]
        );
        assert_eq!(function_declarations().len(), 8);
    }

    #[test]
    fn required_fields_exist_and_gated_tools_require_everything() {
        for tool in function_declarations() {
            let params = &tool["parameters"];
            for field in params["required"].as_array().into_iter().flatten() {
                let field = field.as_str().unwrap();
                assert!(params["properties"].get(field).is_some(), "{field}");
            }
        }
        for tool in gated_tools() {
            let params = &tool["parameters"];
            assert_eq!(
                params["required"].as_array().unwrap().len(),
                params["properties"].as_object().unwrap().len()
            );
        }
    }
}
