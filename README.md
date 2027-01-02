<div align="center">
  <img src="./frontend/public/favicon.svg" alt="Ledgino" width="52" height="52" />

  <h1>Ledgino</h1>

  <p><strong>Buku kas rekonsiliasi pesanan dan kuota pre-order untuk UMKM kuliner.</strong></p>

  <p>
    Ledgino membaca pesan pesanan dan foto bukti transfer, mencocokkannya langsung ke mutasi rekening masuk, lalu menyiapkan usulan alokasi kuota dapur. Perubahan stok dan pesan balasan ke pembeli tidak pernah berjalan otomatis tanpa persetujuan pemilik usaha.
  </p>

  <p>
    <img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/react/react-original.svg" alt="React" title="React" height="30" />&nbsp;&nbsp;
    <img src="https://skillicons.dev/icons?i=ts" alt="TypeScript" title="TypeScript" height="30" />&nbsp;&nbsp;
    <img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/vitejs/vitejs-original.svg" alt="Vite" title="Vite" height="30" />&nbsp;&nbsp;
    <img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/tailwindcss/tailwindcss-original.svg" alt="Tailwind CSS" title="Tailwind CSS" height="30" />&nbsp;&nbsp;
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://cdn.simpleicons.org/threedotjs/FFFFFF" />
      <source media="(prefers-color-scheme: light)" srcset="https://cdn.simpleicons.org/threedotjs/0F172A" />
      <img src="https://cdn.simpleicons.org/threedotjs/FFFFFF" alt="Three.js" title="Three.js" height="30" />
    </picture>&nbsp;&nbsp;
    <img src="https://cdn.simpleicons.org/greensock/88CE02" alt="GSAP" title="GSAP" height="30" />&nbsp;&nbsp;
    <img src="https://skillicons.dev/icons?i=rust&theme=dark" alt="Rust" title="Rust" height="30" />&nbsp;&nbsp;
    <img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/postgresql/postgresql-original.svg" alt="PostgreSQL" title="PostgreSQL" height="30" />&nbsp;&nbsp;
    <img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/supabase/supabase-original.svg" alt="Supabase" title="Supabase" height="30" />&nbsp;&nbsp;
    <img src="https://cdn.simpleicons.org/googlegemini/8E75B2" alt="Google Gemini" title="Google Gemini" height="30" />&nbsp;&nbsp;
    <img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/docker/docker-original.svg" alt="Docker" title="Docker" height="30" />&nbsp;&nbsp;
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://cdn.simpleicons.org/railway/FFFFFF" />
      <source media="(prefers-color-scheme: light)" srcset="https://cdn.simpleicons.org/railway/0F172A" />
      <img src="https://cdn.simpleicons.org/railway/FFFFFF" alt="Railway" title="Railway" height="30" />
    </picture>&nbsp;&nbsp;
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://cdn.simpleicons.org/vercel/FFFFFF" />
      <source media="(prefers-color-scheme: light)" srcset="https://cdn.simpleicons.org/vercel/0F172A" />
      <img src="https://cdn.simpleicons.org/vercel/FFFFFF" alt="Vercel" title="Vercel" height="30" />
    </picture>
  </p>

  <p>
    <a href="https://ledgino.web.id"><strong>Buka Aplikasi</strong></a>
    &nbsp;·&nbsp;
    <a href="https://ledgino.web.id/register"><strong>Daftar Akun</strong></a>
    &nbsp;·&nbsp;
    <a href="https://ledgino.web.id/preview"><strong>Pratinjau Tanpa Login</strong></a>
    &nbsp;·&nbsp;
    <a href="https://ledgino-production.up.railway.app/api/health"><strong>Status Backend</strong></a>
  </p>
</div>

<p align="center">
  <img src="./assets/readme/ledgino-flow.png" alt="Diagram arsitektur dan alur rekonsiliasi Ledgino: Inbox Web (aktif) dan WhatsApp Cloud API (adapter siap, belum aktif penuh karena verifikasi Meta) masuk ke Agen Gemini (8 Tools) dengan pengecekan PostgreSQL RLS, menuju Gerbang Pemilik HITL (Zero Auto-Deduct), lalu bercabang ke Kuota Terkunci &amp; Tiket Masak (Batch) atau Kuota Ditahan &amp; PDF IASC (1-per-1)" width="100%" />
</p>

> **Catatan alur & demo:** Garis putus-putus pada **WhatsApp Cloud API** menandakan adapter sudah siap dan lulus uji mock, tetapi belum terintegrasi penuh di produksi karena verifikasi akun Meta Business ([detail integrasi](#catatan-integrasi-whatsapp-cloud-api)). Demo produksi berjalan melalui **Inbox Web** memakai data fiktif `[DATA SINTETIS DEMO]` dengan nomor telepon tersamarkan (`62812****0101`).

---

## Fitur Utama

Saat pre-order ramai menjelang jam tutup, pemilik dapur sering kewalahan mengecek tangkapan layar transfer satu per satu di chat. Bukti transfer editan atau struk yang dikirim ulang mudah lolos dan menghabiskan kuota masakan pembeli sah. Ledgino menyelesaikan masalah ini melalui enam mekanisme inti:

- **Rekonsiliasi Struk ke Mutasi Berbasis Agen AI:** Mengekstrak nominal dan kode referensi dari foto struk, mencocokkannya langsung ke mutasi rekening di database, dan memverifikasi sisa kuota dapur sebelum menyusun usulan tindakan.
- **Tiga Skenario Perlindungan Kuota Nyata:**
  - *Struk tanpa mutasi masuk (Skenario A):* Saat permintaan 25 box melebihi stok 18 box, pesanan 8 box tanpa dana masuk ditahan lebih dulu agar 17 box pembeli sah tetap terpenuhi.
  - *Kuota penuh (Skenario B):* Saat seluruh 20 box punya mutasi valid namun stok pagi 15 box, agen mengisi 15 box kloter utama dan menyiapkan tawaran geser 5 box ke kloter sore.
  - *Bukti transfer dikirim ulang (Skenario C):* Satu catatan mutasi hanya bisa diklaim sekali sehingga klaim kedua dari nomor lain otomatis ditahan.
- **Kontrol Mode Manual dan Real-Time Auto-Run:** Pemilik dapat menjalankan pemeriksaan agen secara manual (0 token saat idle) atau menyalakan mode Real-Time sehingga agen berjalan otomatis saat pesan masuk dengan pembaruan latar belakang di ruang kerja.
- **Gerbang Persetujuan Bertingkat (Human-in-the-Loop):** Pesanan bermasalah (tanpa mutasi, selisih nominal, atau klaim ganda) wajib ditinjau **satu per satu** tanpa tombol setujui semua; pesanan valid bisa disetujui sekaligus dengan opsi sunting jumlah box, catatan dapur, dan draf balasan.
- **Luaran Operasional dan Bundel Bukti PDF IASC:** Menghasilkan tiket masak per kloter, log pesan keluar (outbox) dengan kirim ulang, riwayat perbandingan usulan agen vs suntingan pemilik, serta berkas PDF bukti siap lapor IASC lengkap dengan hash `SHA-256` struk.
- **Multi-Tenant per Pemilik dan Simulator Inbox Web:** Mendukung pendaftaran akun pemilik baru (`/register`), onboarding usaha (`/onboarding`), isolasi data per akun (RLS PostgreSQL), serta Simulator Inbox Web yang menjalankan kontrak identik dengan adapter WhatsApp Cloud API.

---

## Tech Stack

| Lapisan | Teknologi & Versi | Peran Utama |
| :--- | :--- | :--- |
| **Frontend** | React `19`, TypeScript `6`, Vite `8`, Tailwind CSS `4`, React Router `7` | Antarmuka publik, autentikasi, onboarding, meja kerja operasional, dan pratinjau |
| **Visual & Motion** | Three.js `0.188`, GSAP `3.15`, Lenis `1.3`, Lucide Icons | Visual isometrik interaktif, diorama 3D kasir/dapur, dan gulir halus |
| **Backend API** | Rust `1.101.0`, Axum `0.8`, SQLx `0.8`, Tokio `1`, Argon2 `0.5`, `printpdf 0.7` | REST API, autentikasi HMAC-SHA256 + Argon2, transaksi ACID, SSE trace, dan generator PDF |
| **AI Agent** | Google Gemini API (`gemini-3.5-flash-lite`) | Function calling 8 tool, ekstraksi gambar struk, dan adaptasi rencana berbatas langkah |
| **Database** | PostgreSQL `15+` / Supabase (Supavisor Session Pooler `:5432`) | Penyimpanan terisolasi RLS per pemilik, mutasi, kuota, dan audit log |
| **Hosting & Runtime** | Vercel (Frontend), Railway + Docker (Backend) | Deployment produksi HTTPS, 5 lapis security headers CSP, dan healthcheck otomatis |

---

## Prasyarat Sistem

Pastikan perangkat lokal Anda memenuhi prasyarat berikut sebelum menjalankan proyek:

- **Rust toolchain:** `1.101.0` (mengikuti [backend/rust-toolchain.toml](./backend/rust-toolchain.toml)) beserta `cargo`
- **Node.js & npm:** Node.js `20+` dan `npm 10+`
- **Database:** PostgreSQL `15+` lokal atau proyek Supabase (gunakan URI **Session Pooler IPv4 port `5432`**)
- **Git** dan **Kunci API Gemini** (`GEMINI_API_KEY`) dari Google AI Studio
- **Docker** *(opsional)* bila ingin membangun image backend dari [backend/Dockerfile](./backend/Dockerfile)

---

## Environment Variables

Jangan pernah menyimpan berkas `.env` asli atau nilai `JUDGE_ACCESS_CODE` ke repositori publik. Gunakan templat [backend/.env.example](./backend/.env.example) dan [frontend/.env.example](./frontend/.env.example).

### Backend (`backend/.env.example`)

| Variabel | Keterangan |
| :--- | :--- |
| `DATABASE_URL` | URI PostgreSQL atau Supabase Session Pooler (`:5432`) |
| `PORT` | Port HTTP server Axum (default `8080`) |
| `CORS_ALLOWED_ORIGINS` | Daftar origin frontend dipisahkan koma (misal `http://localhost:5173`) |
| `GEMINI_API_KEY` | Kunci API Google Gemini untuk ekstraksi struk dan pemanggilan tool |
| `GEMINI_MODEL` | Nama model Gemini (default `gemini-3.5-flash-lite`) |
| `DEMO_OWNER_EMAIL` | Email akun demo bawaan (default `demo-juri@ledgino`) |
| `DEMO_OWNER_PASSWORD` | Kata sandi akun demo |
| `AUTH_TOKEN_SECRET` | Secret acak minimal 32 byte untuk penandatanganan token HMAC-SHA256 |
| `JUDGE_ACCESS_CODE` | Kode privat bypass batas laju agen 10 eksekusi/jam/IP (`X-Judge-Code`) |
| `WA_VERIFY_TOKEN`, `WA_APP_SECRET`, `WA_PHONE_NUMBER_ID`, `WA_PERMANENT_TOKEN` | Kredensial Meta WhatsApp Cloud API |

### Frontend (`frontend/.env.example`)

| Variabel | Keterangan |
| :--- | :--- |
| `VITE_API_BASE_URL` | URL backend API (`http://localhost:8080` untuk lokal atau URL Railway produksi) |
| `VITE_ENABLE_AUTH_GUARD` | Set `true` di produksi agar rute terproteksi selalu mewajibkan sesi aktif |
| `VITE_ENABLE_DEMO_LOGIN` | Set `true` hanya saat masa demo/penjurian agar tombol isi cepat demo tampil di `/login` |
| `VITE_DEMO_OWNER_EMAIL` | Email yang diisikan oleh tombol isi cepat demo di `/login` |
| `VITE_DEMO_OWNER_PASSWORD` | Kata sandi yang diisikan oleh tombol isi cepat demo di `/login` |

---

## Getting Started (Menjalankan di Lokal)

### 1. Clone repositori dan jalankan migrasi database

```bash
git clone https://github.com/zaaammmmm/Ledgino.git
cd Ledgino
```

Jalankan kelima berkas migrasi di `backend/migrations/` secara berurutan pada PostgreSQL atau Supabase SQL Editor:
1. `0001_init.sql`
2. `0002_fe_extensions.sql`
3. `0003_owner_scoping.sql`
4. `0004_auto_run_toggle.sql`
5. `0005_unique_whatsapp_number.sql`

### 2. Jalankan backend (Rust / Axum)

```bash
cp backend/.env.example backend/.env
# Isi DATABASE_URL (:5432), GEMINI_API_KEY, DEMO_OWNER_PASSWORD, AUTH_TOKEN_SECRET di backend/.env

cd backend
cargo run
```

Verifikasi backend aktif di `http://localhost:8080`:

```bash
curl -s http://localhost:8080/api/health
# Output: {"status":"ok","db":"up"}
```

### 3. Jalankan frontend (React / Vite)

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Aplikasi berjalan di `http://localhost:5173`. Untuk pemeriksaan kualitas lokal:

```bash
# Frontend lint & production build
cd frontend && npm run lint && npm run build

# Backend unit test (63 test, tanpa DB dan tanpa kuota Gemini)
cd backend && cargo test

# Backend integration test langsung ke DB dan Gemini (mereset tabel demo)
cd backend && AGENT_TEST_DATABASE_URL="$DATABASE_URL" cargo test -- --ignored --test-threads=1 --nocapture
```

---

## Contoh Penggunaan (Usage Example)

### A. Alur Cepat di Antarmuka Web

1. Buka [ledgino.web.id/login](https://ledgino.web.id/login), tekan **Pakai Kredensial Demo** (`demo-juri@ledgino`), lalu klik **Masuk** (atau daftar akun baru di [ledgino.web.id/register](https://ledgino.web.id/register)).
2. Di halaman **Dashboard**, buka bagian **Kontrol Juri**, pilih **Skenario A**, lalu tekan **Reset Demo** untuk memuat 4 pesan masuk dan 18 box kuota awal.
3. Pilih **Mode Manual** (default, 0 token saat idle) lalu tekan **Periksa Pesanan** (atau aktifkan **Mode Real-Time** agar agen berjalan otomatis setiap pesan baru masuk) dan pantau jejak langkah agen via SSE secara langsung.
4. Buka halaman **Persetujuan** (`/persetujuan`) untuk menahan pesanan anomali secara 1-per-1 dan menyetujui pesanan valid (opsional ubah jumlah box atau catatan dapur).
5. Buka halaman **Laporan** (`/laporan`) untuk meninjau tiket masak, log pesan keluar, jejak putusan, serta mengunduh bundel bukti PDF IASC.

### B. Contoh Panggilan API Publik (`curl`)

Cek kesehatan layanan dan ambil cuplikan audit agen tanpa login:

```bash
# 1. Cek kesehatan server dan koneksi PostgreSQL
curl -s https://ledgino-production.up.railway.app/api/health
# {"status":"ok","db":"up"}

# 2. Ambil data pratinjau Skenario A (digunakan halaman /preview)
curl -s https://ledgino-production.up.railway.app/api/preview/showcase
```

Contoh ringkasan respons `GET /api/preview/showcase`:

```json
{
  "scenario_title": "Skenario A: PO Sabtu Pagi — Defisit Semu 25 vs 18 Box & Penyaringan Struk Tidak Cocok",
  "metrics": {
    "quota_total": 18,
    "quota_allocated": 17,
    "held_orders": 1,
    "steps_taken": 3,
    "max_steps": 6,
    "total_tokens": 2840
  }
}
```

### Catatan Integrasi WhatsApp Cloud API

Akun Meta Business tim terkunci pada `Error 131031` karena verifikasi dokumen legalitas badan usaha (NIB, akta pendirian, NPWP badan, dan email domain bisnis). Demo produksi memakai **Simulator Inbox Web (`WEB_SIMULATOR`)** yang menjalankan kontrak pesan, agen AI, transaksi database ACID, outbox, dan generator PDF yang sama. Adapter **Meta WA (`META_WA`)** tetap terpasang dan lulus unit test mock Graph API (`webhooks::tests::*` dan `outbox::tests::retries_meta_wa_outbound_from_failure_to_sent`).

---

## Demo Credentials

Akses demo produksi disediakan untuk memudahkan pengujian oleh juri maupun pengulas tanpa perlu menyiapkan database lokal:

| Akses | Tautan / Cara Pakai | Keterangan |
| :--- | :--- | :--- |
| **Akun Demo Juri (Login Penuh)** | Buka [ledgino.web.id/login](https://ledgino.web.id/login) lalu klik **Pakai Kredensial Demo** | Email akun: `demo-juri@ledgino`. Kata sandi disuntikkan aman melalui variabel lingkungan Vercel (`VITE_ENABLE_DEMO_LOGIN=true`) dan tidak disimpan dalam bentuk teks polos di repositori publik. |
| **Pratinjau Tanpa Login** | Buka [ledgino.web.id/preview](https://ledgino.web.id/preview) | Mode baca-saja yang langsung memuat jejak audit agen dan perbandingan keputusan dari Live API. |
| **Daftar Akun Pemilik Baru** | Buka [ledgino.web.id/register](https://ledgino.web.id/register) | Membuat akun pemilik UMKM terisolasi (sandi minimal 8 karakter) lengkap dengan alur onboarding. |
| **Bypass Rate-Limit Juri (Opsional)** | Panel **Kontrol Juri** di `/dashboard` (header `X-Judge-Code`) | Mengatasi batas pengaman 10 eksekusi agen per jam per IP; kode privat `JUDGE_ACCESS_CODE` dibagikan terpisah pada lembar submisi juri. |

---

## Tim Pengembang

<table>
  <thead>
    <tr>
      <th align="center" width="72">Profil</th>
      <th align="left">Nama</th>
      <th align="left">Peran</th>
      <th align="left">Tanggung Jawab</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td align="center" width="72">
        <a href="https://github.com/zaaammmmm">
          <img src="https://avatars.githubusercontent.com/zaaammmmm?s=120" width="48" alt="Zamroni" />
        </a>
      </td>
      <td><strong>Zamroni</strong><br /><a href="https://github.com/zaaammmmm">@zaaammmmm</a></td>
      <td>Backend, Database &amp; PM</td>
      <td>Arsitektur backend Rust dan database Supabase, sistem akun serta registrasi pemilik, transaksi persetujuan pesanan, pengiriman balasan dan generator PDF bukti IASC, webhook simulator serta adapter WhatsApp, deployment server, dan dokumentasi</td>
    </tr>
    <tr>
      <td align="center" width="72">
        <a href="https://github.com/NUGRAHA18">
          <img src="https://avatars.githubusercontent.com/NUGRAHA18?s=120" width="48" alt="Agung" />
        </a>
      </td>
      <td><strong>Agung</strong><br /><a href="https://github.com/NUGRAHA18">@NUGRAHA18</a></td>
      <td>AI Agent Engineer</td>
      <td>Integrasi model Gemini dan 8 tool pemeriksaan struk, mutasi, serta stok dapur, pengamanan prompt, alur kerja agen berbatas langkah dengan penyesuaian rencana, dan aliran jejak proses agen secara langsung</td>
    </tr>
    <tr>
      <td align="center" width="72">
        <a href="https://github.com/arhmath">
          <img src="https://avatars.githubusercontent.com/arhmath?s=120" width="48" alt="Arham" />
        </a>
      </td>
      <td><strong>Arham</strong><br /><a href="https://github.com/arhmath">@arhmath</a></td>
      <td>UI/UX &amp; Frontend</td>
      <td>Desain dan pengembangan area kerja utama (Dashboard, Pesanan, Persetujuan, Stok &amp; E-Wallet, dan Profil), visual 3D dapur serta grafik kuota, notifikasi, panduan tur pengguna, data demo, dan integrasi frontend ke API backend</td>
    </tr>
    <tr>
      <td align="center" width="72">
        <a href="https://github.com/Wissasono11">
          <img src="https://avatars.githubusercontent.com/Wissasono11?s=120" width="48" alt="Bayu" />
        </a>
      </td>
      <td><strong>Bayu</strong><br /><a href="https://github.com/Wissasono11">@Wissasono11</a></td>
      <td>Frontend</td>
      <td>Inisialisasi proyek dan sistem desain frontend, seluruh halaman Landing Page beserta ilustrasi dan animasinya, halaman Login dan Daftar (visual 3D interaktif), halaman Onboarding, Pratinjau, dan Laporan (4 tab + unduh PDF), panel jejak agen, identitas logo/favicon, SEO, audit performa Lighthouse, serta kualitas non-fungsional frontend</td>
    </tr>
  </tbody>
</table>

---

## Lisensi & Acknowledgments

### Lisensi

Proyek ini dirilis di bawah **Lisensi MIT**. Lihat berkas [LICENSE](./LICENSE) untuk rincian lengkap.

### Acknowledgments

- **Google Developer Group on Campus (GDGoC) IPB** atas ruang pengembangan dan kompetisi yang mendorong kelahiran Ledgino.
- **OJK & Indonesia Anti-Scam Centre (IASC)**, **Bank Indonesia**, serta **ASPI Indonesia** sebagai rujukan publik mengenai penanganan modus bukti transfer palsu pada ekosistem pembayaran digital nasional.
- Komunitas open-source di balik **React**, **Vite**, **Tailwind CSS**, **Three.js**, **GSAP**, **Lenis**, **Rust**, **Axum**, **SQLx**, **printpdf**, dan **PostgreSQL / Supabase** yang menopang seluruh tumpukan teknologi Ledgino.
