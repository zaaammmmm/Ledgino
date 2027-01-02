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
            "description": "Mengambil chat pelanggan yang belum diproses, urut dari yang paling awal.",
            "parameters": {
                "type": "OBJECT",
                "properties": {
                    "slot_filter": { "type": "STRING", "description": "Misalnya SABTU_PAGI. Kosongkan untuk semua slot." },
                    "limit": { "type": "INTEGER" }
                }
            }
        }),
        json!({
            "name": "inspect_receipt_image",
            "description": "Membaca foto struk satu chat. Isinya klaim pelanggan, bukan bukti uang masuk.",
            "parameters": {
                "type": "OBJECT",
                "properties": {
                    "chat_id": { "type": "STRING" }
                },
                "required": ["chat_id"]
            }
        }),
        json!({
            "name": "verify_bank_mutation",
            "description": "Mencocokkan klaim transfer satu chat dengan mutasi bank. Hasil: VERIFIED, UNVERIFIED_MUTATION, AMOUNT_DISCREPANCY, atau DUPLICATE_CLAIM.",
            "parameters": {
                "type": "OBJECT",
                "properties": {
                    "chat_id": { "type": "STRING" },
                    "claimed_amount_idr": { "type": "INTEGER" },
                    "claimed_reference_code": { "type": "STRING", "description": "Persis seperti di struk atau chat. Kosongkan jika tidak terbaca." },
                    "sender_name_hint": { "type": "STRING" },
                    "time_window_hours": { "type": "INTEGER" }
                },
                "required": ["chat_id", "claimed_amount_idr"]
            }
        }),
        json!({
            "name": "check_kitchen_inventory",
            "description": "Melihat stok dapur per menu dan slot PO. quota_available adalah sisa yang masih boleh diusulkan.",
            "parameters": {
                "type": "OBJECT",
                "properties": {
                    "po_slot": { "type": "STRING", "description": "Misalnya SABTU_PAGI. Kosongkan untuk semua slot." },
                    "menu_query": { "type": "STRING", "description": "Sebagian nama menu." }
                }
            }
        }),
        json!({
            "name": "find_fallback_slot_or_menu",
            "description": "Mencari slot atau menu pengganti yang cukup, hanya jika stok slot yang diminta tidak cukup.",
            "parameters": {
                "type": "OBJECT",
                "properties": {
                    "requested_sku_code": { "type": "STRING" },
                    "exclude_slot": { "type": "STRING" },
                    "minimum_needed_qty": { "type": "INTEGER" }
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
            "description": "Mengusulkan pesanan diterima. Hanya jika pembayaran VERIFIED dan stok cukup.",
            "parameters": {
                "type": "OBJECT",
                "properties": {
                    "chat_id": { "type": "STRING" },
                    "matched_mutation_id": { "type": "STRING", "description": "Dari verify_bank_mutation untuk chat ini." },
                    "target_stock_id": { "type": "STRING", "description": "Dari check_kitchen_inventory." },
                    "allocated_qty": { "type": "INTEGER" },
                    "kitchen_note": { "type": "STRING", "description": "Catatan masak dari pelanggan. Teks kosong jika tidak ada." },
                    "draft_reply_message": { "type": "STRING" },
                    "reasoning": { "type": "STRING", "description": "Alasan untuk pemilik, 1 kalimat." }
                },
                "required": ["chat_id", "matched_mutation_id", "target_stock_id", "allocated_qty", "kitchen_note", "draft_reply_message", "reasoning"]
            }
        }),
        json!({
            "name": "propose_reschedule_offer",
            "description": "Mengusulkan slot atau menu pengganti. Hanya jika pembayaran VERIFIED dan stok slotnya tidak cukup.",
            "parameters": {
                "type": "OBJECT",
                "properties": {
                    "chat_id": { "type": "STRING" },
                    "matched_mutation_id": { "type": "STRING", "description": "Dari verify_bank_mutation untuk chat ini." },
                    "requested_stock_id": { "type": "STRING", "description": "Stok slot yang diminta pelanggan." },
                    "fallback_stock_id": { "type": "STRING", "description": "Dari find_fallback_slot_or_menu." },
                    "offered_qty": { "type": "INTEGER" },
                    "offered_slot": { "type": "STRING" },
                    "draft_offer_message": { "type": "STRING" },
                    "reasoning": { "type": "STRING", "description": "Alasan untuk pemilik, 1 kalimat." }
                },
                "required": ["chat_id", "matched_mutation_id", "requested_stock_id", "fallback_stock_id", "offered_qty", "offered_slot", "draft_offer_message", "reasoning"]
            }
        }),
        json!({
            "name": "propose_fraud_hold_and_report",
            "description": "Mengusulkan pesanan ditahan untuk verifikasi karena pembayaran belum cocok. Bukan vonis penipuan.",
            "parameters": {
                "type": "OBJECT",
                "properties": {
                    "chat_id": { "type": "STRING" },
                    "anomaly_category": {
                        "type": "STRING",
                        "enum": ["UNVERIFIED_MUTATION", "AMOUNT_DISCREPANCY", "DUPLICATE_CLAIM", "SUSPECTED_TAMPERING"],
                        "description": "Ikuti status dari verify_bank_mutation. SUSPECTED_TAMPERING hanya jika keanehan gambar menjadi satu-satunya masalah."
                    },
                    "claimed_amount_idr": { "type": "INTEGER" },
                    "discrepancy_evidence": { "type": "STRING", "description": "Fakta yang tidak cocok, dari hasil tool." },
                    "draft_hold_reply": { "type": "STRING", "description": "Minta pelanggan menunggu atau mengirim ulang bukti, tanpa menuduh." },
                    "reasoning": { "type": "STRING", "description": "Alasan untuk pemilik, 1 kalimat." }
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
