# Ledgino API Contract (21 Endpoints — Aligned with FE)

Sumber tipe TypeScript bersama: [`contracts/api.ts`](./api.ts).
Format error seragam di semua endpoint:

```json
{
  "error": {
    "code": "VALIDATION_ERROR | UNAUTHORIZED | NOT_FOUND | CONFLICT | RATE_LIMITED | INTERNAL",
    "message": "Pesan ringkas untuk pengguna"
  }
}
```

## Header & Auth
- Endpoint terproteksi wajib mengirim `Authorization: Bearer <token>` (token HMAC-SHA256 berumur 24 jam dari `POST /api/auth/login`).
- Khusus `GET /api/agent/runs/:id/stream`: klien FE dianjurkan menggunakan `fetch()` + `ReadableStream` dengan `Authorization: Bearer <token>` dan `Last-Event-ID`; backend juga mendukung fallback query `?token=<token>` untuk klien `EventSource`.
- Bypass rate-limit `POST /api/agent/run`: kirim header `X-Judge-Code: <JUDGE_ACCESS_CODE>`.

## Daftar 21 Endpoint

| # | Method & Path | Auth | Status Utama | Owner | Catatan |
| :-: | :--- | :--- | :--- | :-: | :--- |
| 1 | `GET /api/health` | Publik | `200`, `503` | `ZMR` | Cek Axum + `SELECT 1` Postgres |
| 2 | `POST /api/auth/login` | Publik | `200`, `401`, `429` | `ZMR` | Cek Akun Demo env atau tabel `owner_accounts`; rate-limit 10 / 15 menit / IP |
| 3 | `POST /api/auth/register` | Publik | `201`, `400`, `409`, `429` | `ZMR` | Daftar akun pemilik UMKM baru ke `owner_accounts` & terbitkan token sesi |
| 4 | `GET /api/auth/session` | Bearer | `200`, `401` | `ZMR` | Cek validitas token saat boot FE |
| 5 | `POST /api/auth/logout` | Bearer | `200`, `401` | `ZMR` | Konfirmasi logout sisi klien |
| 6 | `GET /api/profile` | Bearer | `200`, `401` | `ZMR` | Ambil profil UMKM (`business_name`, `category`, `whatsapp_number`, `ewallet_provider`, `ewallet_number`) |
| 7 | `PUT /api/profile` | Bearer | `200`, `400`, `401` | `ZMR` | Simpan/ubah profil UMKM & rekening/e-wallet untuk akun aktif |
| 8 | `GET /api/preview/showcase` | Publik | `200` | `ZMR` | Baca-saja tanpa login untuk `/preview` & QR Poster (`PreviewShowcaseResponse`) |
| 9 | `GET /api/workspace/state` | Bearer | `200`, `401` | `ZMR` | Tanpa kolom base64 `receipt_image_data`; `stocks` menyertakan `category` |
| 10 | `POST /api/stocks` | Bearer | `201`, `400`, `409` | `ZMR` | Tambah slot kuota stok baru (`KitchenStock`) dari drawer `/stok` |
| 11 | `GET /api/chats/:id/receipt` | Bearer | `200`, `404` | `ZMR` | Ambil gambar struk satu pesan |
| 12 | `POST /api/demo/reset` | Bearer | `200`, `409` | `ZMR` | Seed `SCENARIO_A`/`B`/`C`; tolak `409` jika ada run `RUNNING` |
| 13 | `POST /api/webhooks/incoming` | Bearer | `201`, `400`, `409` | `ZMR` | Simulator Inbox Web; gambar opsional (`null` atau `< 250 KB`, `<= 768px`) |
| 14 | `GET /api/webhooks/meta` | Meta | `200`, `403` | `ZMR` | Verifikasi `hub.verify_token` -> kembalikan `hub.challenge` |
| 15 | `POST /api/webhooks/meta` | Meta HMAC | `200`, `400`, `401` | `ZMR` | Validasi `X-Hub-Signature-256`; unduh media 2-langkah |
| 16 | `POST /api/agent/run` | Bearer | `202`, `400`, `409`, `429` | `AGN`+`ZMR` | Single-flight lock (`409`); limit 10/jam/IP (`X-Judge-Code` bypass) |
| 17 | `GET /api/agent/runs/:id/stream` | Bearer / `?token=` | `200` SSE, `401`, `404` | `AGN` | Keep-alive 10s, `seq` atomik, replay `Last-Event-ID` |
| 18 | `POST /api/approvals/batch-medium` | Bearer | `200`, `400`, `404`, `409` | `ZMR` | 1 transaksi SQLx ACID (`FOR UPDATE`), mendukung edit manusia |
| 19 | `POST /api/approvals/:id/decide-high` | Bearer | `200`, `400`, `404`, `409` | `ZMR` | Individual 1-per-1 (tolak batch), 1 transaksi SQLx ACID |
| 20 | `POST /api/audit-logs/:id/retry-outbound` | Bearer | `200`, `404`, `409` | `ZMR` | Kirim ulang Meta WA pada status `PENDING`/`FAILED` |
| 21 | `GET /api/approvals/:id/iasc-bundle.pdf` | Bearer | `200` PDF, `404` | `ZMR` | `Content-Type: application/pdf`, masking HP `62812****0101` |

## Bentuk Payload JSON Dinamis (Backend Aktual)

### `PendingApproval.agent_proposed_payload` (berdasarkan `tool_name`)
- `propose_confirm_and_allocate`: `{ chat_id, matched_mutation_id, target_stock_id, allocated_qty, kitchen_note, draft_reply_message }`
- `propose_reschedule_offer`: `{ chat_id, matched_mutation_id, fallback_stock_id, offered_qty, offered_slot, draft_offer_message }`
- `propose_fraud_hold_and_report`: `{ chat_id, anomaly_category, claimed_amount_idr, discrepancy_evidence, draft_hold_reply }`

### `ExecutedOrderAudit.human_edit_diff`
- Kosong (`{}`) bila `APPROVED_AS_IS` atau `REJECTED_BY_HUMAN`.
- Bila `APPROVED_WITH_EDIT`, setiap field yang diubah berbentuk `{ "<field>": { "before": <lama>, "after": <baru> } }`.

### `ExecutedOrderAudit.outbound_payload_log`
- Disetujui: `{ channel, to_masked, recipient_name, body, message_body, last_attempt_at?, meta_response?, last_error? }`.
- Ditolak (`REJECTED_BY_HUMAN`): `{ skipped: true, reason: "REJECTED_BY_HUMAN" }`.
