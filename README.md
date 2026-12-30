# Ledgino

**Ledgino** adalah sistem _Autonomous AI Agent_ dengan _Risk-Tiered Human-in-the-Loop (HITL)_ untuk membantu operasional usaha katering _Pre-Order_ (PO) UMKM dalam memverifikasi pesan pesanan, mencocokkan bukti transfer terhadap mutasi rekening secara deterministik, menangani konflik kuota stok dapur (_Adaptive Re-Planning_), serta menyiapkan bundel bukti ketidaksesuaian pembayaran (PDF siap lapor IASC) tanpa pernah mengeksekusi perubahan stok atau pesan keluar tanpa persetujuan pemilik.

> **Kepatuhan Data & Privasi**: Seluruh data pesanan, mutasi, dan bukti transfer bawaan aplikasi adalah **100% data sintetis fiktif** berlabel `[DATA SINTETIS DEMO]`. Nomor telepon disamarkan (`62812****0101`) pada respons API dan dokumen PDF.

---

## 1. Key Features

- **Autonomous AI Agent (8 Native Function-Calling Tools)**:
  - **5 Read Tools**: `get_pending_chats`, `inspect_receipt_image` (dengan _JSON receipt cache_ di `extracted_receipt_cache`), `verify_bank_mutation` (pencocokan deterministik SQL `WHERE`), `check_kitchen_inventory`, dan `find_fallback_slot_or_menu`.
  - **3 Gated Write Tools**: `propose_confirm_and_allocate`, `propose_reschedule_offer`, dan `propose_fraud_hold_and_report`. Agen dibatasi `MAX_STEPS = 6` dan `MAX_TOOL_CALLS = 16`, serta hanya boleh mengantrekan usulan ke `pending_approvals`.
- **Adaptive Re-Planning & Live SSE Trace**:
  - Menangani defisit stok semu (Skenario A: 25 box diminta vs 18 box stok, 8 box tak terverifikasi disaring sehingga 17 box valid tetap terpenuhi), konflik kuota penuh (Skenario B: 20 box valid vs 15 box stok -> FIFO 15 box + penawaran slot cadangan `MINGGU_SORE` untuk 5 box), dan klaim bukti transfer ganda (Skenario C: `DUPLICATE_CLAIM`).
  - Streaming langkah penalaran agen secara _real-time_ via SSE (`GET /api/agent/runs/:id/stream`) dengan _keep-alive_ 10 detik dan replay atomik `Last-Event-ID`.
- **Risk-Tiered Human-in-the-Loop (HITL) & ACID Transaction**:
  - **High-Risk Hard Gate** (1-per-1, tanpa _Approve All_) untuk anomali pembayaran (`UNVERIFIED_MUTATION`, `AMOUNT_DISCREPANCY`, `DUPLICATE_CLAIM`, `SUSPECTED_TAMPERING`).
  - **Medium-Risk Editable Batch Gate** untuk alokasi stok & penawaran pindah slot (pemilik dapat mengubah kuantitas, catatan dapur, atau draf balasan sebelum eksekusi).
  - Eksekusi transaksi basis data atomik (`SELECT ... FOR UPDATE`, _check constraint_ kuota stok, penguncian `claimed_by_chat_id`, dan pencatatan `human_edit_diff` di `executed_orders_audit`).
- **Dual-Mode Messaging Contract & Outbox Retry**:
  - **Simulator Inbox Web (`WEB_SIMULATOR`)** sebagai kanal utama pengujian dan demo (termasuk kompresi gambar struk `<canvas>` sisi klien `<= 768px`, `< 250 KB`).
  - **Meta WhatsApp Cloud API Adapter (`META_WA`)** _integration-ready_ (`GET/POST /api/webhooks/meta` dengan verifikasi HMAC `X-Hub-Signature-256`, unduh media 2-langkah, dan _post-commit outbox retry_ `POST /api/audit-logs/:id/retry-outbound`).
- **Generator PDF Bukti IASC (`printpdf`)**:
  - Menghasilkan dokumen PDF ringkasan bukti ketidaksesuaian pembayaran lengkap dengan tajuk simulasi data sintetis, hash `SHA-256` struk, perbandingan klaim vs mutasi, dan penyamaran nomor telepon.

---

## 2. Tech Stack & Architecture

| Lapisan                              | Teknologi                                                                                     |
| :----------------------------------- | :-------------------------------------------------------------------------------------------- |
| **Backend API & Agent Orchestrator** | Rust (Axum, Tokio, SQLx, Reqwest, `printpdf`, `hmac`/`sha2`, `image`)                         |
| **Database**                         | PostgreSQL / Supabase (6 tabel inti + `owner_accounts`, Supavisor Session Pooler port `5432`) |
| **AI Model**                         | Gemini Flash-Lite REST API (_native function calling_ + vision ekstraksi struk)               |
| **Frontend SPA**                     | React 19, TypeScript, Vite, Tailwind CSS, React Router                                        |
| **Deployment**                       | Railway (Docker _multi-stage_ Rust _always-on_) & Vercel (SPA rewrite)                        |

```text
[React/Vite SPA (Vercel)]
        │  HTTPS + Bearer Token + SSE (fetch ReadableStream)
        ▼
[Rust Axum Backend (Railway)] ──► [Gemini REST API (Function Calling & Vision)]
        │  SQLx (Session Pooler :5432, ACID FOR UPDATE)
        ▼
[PostgreSQL / Supabase (6 Core Tables + owner_accounts)]
```

---

## 3. Prerequisites

- **Rust** `1.83+` / `stable` (`rustup`)
- **Node.js** `20+` & `npm`
- **PostgreSQL 15+** atau proyek **Supabase** (gunakan **Session Pooler port `5432`** untuk kompatibilitas `sqlx` konkuren)
- **Gemini API Key** (`GEMINI_API_KEY`)

---

## 4. Environment Variables

Jangan pernah memasukkan file `.env` asli atau nilai `JUDGE_ACCESS_CODE` ke repositori publik. Gunakan templat [backend/.env.example](./backend/.env.example) dan [frontend/.env.example](./frontend/.env.example):

### Backend (`backend/.env.example` / Railway Variables)

| Variabel                                                                       |  Wajib   | Keterangan                                                                              |
| :----------------------------------------------------------------------------- | :------: | :-------------------------------------------------------------------------------------- |
| `DATABASE_URL`                                                                 |    Ya    | URI PostgreSQL / Supabase Supavisor **Session Pooler (`:5432`)**                        |
| `PORT`                                                                         |  Tidak   | Port HTTP Axum (default `8080`)                                                         |
| `CORS_ALLOWED_ORIGINS`                                                         |    Ya    | Daftar origin FE dipisahkan koma (mis. `http://localhost:5173,https://<domain-vercel>`) |
| `GEMINI_API_KEY`                                                               |    Ya    | Kunci API Gemini untuk _function calling_ & ekstraksi struk                             |
| `GEMINI_MODEL`                                                                 |  Tidak   | Nama model Gemini (default `gemini-3.5-flash-lite`)                                     |
| `DEMO_OWNER_EMAIL`                                                             |  Tidak   | Email akun demo juri (default `demo-juri@ledgino`)                                      |
| `DEMO_OWNER_PASSWORD`                                                          |    Ya    | Kata sandi akun demo juri                                                               |
| `AUTH_TOKEN_SECRET`                                                            |    Ya    | Secret acak minimal 32 byte untuk tanda tangan HMAC-SHA256 sesi 24 jam                  |
| `JUDGE_ACCESS_CODE`                                                            | Opsional | Kode privat bypass _rate-limit_ agen (`X-Judge-Code`); simpan privat di Dashboard Lomba |
| `WA_VERIFY_TOKEN`, `WA_APP_SECRET`, `WA_PHONE_NUMBER_ID`, `WA_PERMANENT_TOKEN` | Opsional | Kredensial Meta WA Cloud API (tidak wajib untuk mode Simulator Inbox Web)               |

### Frontend (`frontend/.env.example` / Vercel Variables)

| Variabel                 | Wajib | Keterangan                                                                 |
| :----------------------- | :---: | :------------------------------------------------------------------------- |
| `VITE_API_BASE_URL`      |  Ya   | URL backend API (lokal: `http://localhost:8080`; produksi: URL Railway)    |
| `VITE_ENABLE_AUTH_GUARD` |  Ya   | Set `true` di produksi agar seluruh rute terproteksi mewajibkan sesi aktif |

---

## 5. Installation & Local Setup

### 1. Clone Repositori & Migrasi Database

```bash
git clone https://github.com/zaaammmmm/Ledgino.git
cd Ledgino
```

Jalankan skema migrasi di `backend/migrations/` (`0001_init.sql` dan migrasi lanjutan) pada database PostgreSQL/Supabase Anda.

### 2. Jalankan Backend (Rust Axum)

```bash
cp backend/.env.example .env
# Isi DATABASE_URL (:5432), GEMINI_API_KEY, DEMO_OWNER_PASSWORD, AUTH_TOKEN_SECRET di .env

cd backend
cargo run
```

Verifikasi kesehatan server:

```bash
curl -s http://localhost:8080/api/health
# Output: {"status":"ok","db":"up"}
```

### 3. Jalankan Frontend (React + Vite)

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Buka `http://localhost:5173`.

### 4. Menjalankan Pengujian Backend

```bash
cd backend

# Unit test cepat (tanpa DB & tanpa kuota Gemini — 30 tests)
cargo test

# Integration test DB & Gemini live (wajib --test-threads=1; mereset tabel demo)
AGENT_TEST_DATABASE_URL="$DATABASE_URL" cargo test -- --ignored --test-threads=1 --nocapture
```

---

## 6. Usage Example (Alur 5 Langkah Demo Juri)

1. **Masuk di `/login`**: Klik tombol **Pakai Kredensial Demo (`demo-juri@ledgino`)** lalu tekan **Masuk** (atau tinjau halaman baca-saja publik di `/preview` tanpa login).
2. **Pilih Skenario di `/dashboard`**: Buka laci **Detail Teknis Agen (untuk Juri)**, pilih **Skenario A** (Defisit Semu: 25 box diminta vs 18 box stok, 1 struk tidak cocok mutasi), lalu tekan **Reset Data Demo**.
3. **Jalankan Agen & Amati SSE**: Masukkan atau pilih preset _Goal Prompt_, lalu klik **Jalankan Agen**. Amati pemanggilan paralel _read tools_ dan blok **Perubahan Rencana Adaptif (`REPLAN`)** secara _real-time_ saat pembayaran tidak valid disaring.
4. **Eksekusi Gerbang HITL di `/persetujuan`**:
   - Tinjau kartu **High-Risk Hard Gate** (1-per-1) untuk menahan pesanan anomali & menyiapkan bukti IASC.
   - Tinjau **Medium-Risk Editable Batch Gate** (opsional ubah catatan/kuantitas), lalu klik **Setujui & Eksekusi Pilihan**.
5. **Periksa Luaran di `/laporan`**: Lihat **Tiket Masak**, **Pesan Terkirim (Outbox Log)**, **Riwayat Audit** (perbandingan Usulan Agen vs Koreksi Manusia), dan unduh **Bundel Bukti PDF IASC**.

---

## 7. Live Deployment & Demo Links

- **Live Frontend (Vercel)**: _(lengkapi URL produksi Vercel sebelum pengumpulan)_
- **Public Read-Only Preview**: `<URL-Vercel>/preview`
- **Backend Health Endpoint**: `https://ledgino-production.up.railway.app/api/health`
- **Video Demonstrasi (One-Take 90–180 detik)**: _(lengkapi tautan video sebelum pengumpulan)_

---

## 8. Known Constraints & Verification Notes

- **Meta WhatsApp Cloud API (`Error 131031: Business Account locked`)**: Akun Meta Business tim terkunci oleh persyaratan verifikasi dokumen legalitas badan usaha resmi (NIB OSS, Akta Pendirian PT/CV + SK Kemenkumham, NPWP Badan, rekening koran/tagihan utilitas perusahaan, serta email domain bisnis). Oleh karena itu:
  - Kanal demo & pengujian produksi menggunakan **Simulator Inbox Web (`WEB_SIMULATOR`)** yang memakai kontrak `NormalizedIncomingMessage`, agen AI, transaksi ACID HITL, outbox, dan generator PDF yang sama persis.
  - Adapter **Meta WA (`META_WA`)** (`webhooks.rs` HMAC + unduh media 2-langkah, `outbox.rs` retry `FAILED -> SENT`) tetap utuh dan terverifikasi lewat unit test otomatis mock Graph API (`outbox::tests::retries_meta_wa_outbound_from_failure_to_sent`, `webhooks::tests::*`).
- **Benchmark Aktual Pengujian Live**: Skenario A selesai dalam 4 langkah (14 _tool calls_, ~16,6k token total) dan Skenario B dalam 5 langkah (12 _tool calls_, ~20,4k token total) dengan `replan_triggered = true` dan 0 galat basis data melalui Supabase Session Pooler (`:5432`).

---

## 9. Team & Roles

| Kode      | Nama        | GitHub                                         | Peran                   | Lingkup Tanggung Jawab                                                                                                                                                                                                       |
| :-------- | :---------- | :--------------------------------------------- | :---------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`ZMR`** | **Zamroni** | [@zaaammmmm](https://github.com/zaaammmmm)     | Backend + Database + PM | Skema database Supabase, Rust Axum + SQLx, Auth HMAC, Webhook Simulator & adapter Meta WA, Transaksi ACID HITL, generator PDF `printpdf`, Deploy Railway, kontrol ruang lingkup & dokumentasi                                |
| **`AGN`** | **Agung**   | [@NUGRAHA18](https://github.com/NUGRAHA18)     | AI Agent Engineer       | _Native function calling_ Gemini REST API di Rust, 8 _tools_ (5 _read_ + 3 _gated write_), loop `MAX_STEPS = 6` & _Adaptive Re-Planning_, SSE + replay `Last-Event-ID`, anti _prompt injection_, _benchmark_ token & latensi |
| **`ARH`** | **Arham**   | [@arhmath](https://github.com/arhmath)         | UI/UX + Frontend        | Token desain WCAG AA, scaffold React/Vite/Tailwind, `AppShell` responsif, Landing Page `/`, `/dashboard`, `/pesanan`, `/persetujuan`, `/stok`, Deploy Vercel, desain Poster 4:5 ber-QR `/preview`                            |
| **`BYU`** | **Bayu**    | [@Wissasono11](https://github.com/Wissasono11) | Frontend                | Routing SPA + `ProtectedRoute` + `vercel.json`, klien HTTP/Auth & SSE `fetch()` `ReadableStream`, `/login`, `/preview`, `/laporan` (4 tab), QA E2E, Proposal Teknis, & Video Demo _one-take_                                 |

---

## 10. License

Proyek ini dilisensikan di bawah lisensi MIT. Lihat berkas [LICENSE](./LICENSE) untuk detail lengkap.
