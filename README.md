<div align="center">
  <img src="./frontend/public/favicon.svg" alt="Ledgino" width="52" height="52" />

  <h1>Ledgino</h1>

  <p><strong>Buku kas rekonsiliasi pesanan dan kuota pre-order untuk UMKM kuliner.</strong></p>

  <p>
    Ledgino membaca pesan pesanan dan foto bukti transfer, mencocokkannya langsung ke mutasi masuk, lalu menyiapkan usulan alokasi kuota dapur. Perubahan stok dan pesan balasan ke pembeli tidak pernah jalan otomatis tanpa persetujuan pemilik usaha.
  </p>

  <p>
    <img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/react/react-original.svg" alt="React" title="React" height="32" />&nbsp;&nbsp;
    <img src="https://skillicons.dev/icons?i=ts" alt="TypeScript" title="TypeScript" height="32" />&nbsp;&nbsp;
    <img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/vitejs/vitejs-original.svg" alt="Vite" title="Vite" height="32" />&nbsp;&nbsp;
    <img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/tailwindcss/tailwindcss-original.svg" alt="Tailwind CSS" title="Tailwind CSS" height="32" />&nbsp;&nbsp;
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://cdn.simpleicons.org/threedotjs/FFFFFF" />
      <source media="(prefers-color-scheme: light)" srcset="https://cdn.simpleicons.org/threedotjs/0F172A" />
      <img src="https://cdn.simpleicons.org/threedotjs/FFFFFF" alt="Three.js" title="Three.js" height="32" />
    </picture>&nbsp;&nbsp;
    <img src="https://cdn.simpleicons.org/greensock/88CE02" alt="GSAP" title="GSAP" height="32" />&nbsp;&nbsp;
    <img src="https://skillicons.dev/icons?i=rust&theme=dark" alt="Rust" title="Rust" height="32" />&nbsp;&nbsp;
    <img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/postgresql/postgresql-original.svg" alt="PostgreSQL" title="PostgreSQL" height="32" />&nbsp;&nbsp;
    <img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/supabase/supabase-original.svg" alt="Supabase" title="Supabase" height="32" />&nbsp;&nbsp;
    <img src="https://cdn.simpleicons.org/googlegemini/8E75B2" alt="Google Gemini" title="Google Gemini" height="32" />&nbsp;&nbsp;
    <img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/docker/docker-original.svg" alt="Docker" title="Docker" height="32" />&nbsp;&nbsp;
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://cdn.simpleicons.org/railway/FFFFFF" />
      <source media="(prefers-color-scheme: light)" srcset="https://cdn.simpleicons.org/railway/0F172A" />
      <img src="https://cdn.simpleicons.org/railway/FFFFFF" alt="Railway" title="Railway" height="32" />
    </picture>&nbsp;&nbsp;
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://cdn.simpleicons.org/vercel/FFFFFF" />
      <source media="(prefers-color-scheme: light)" srcset="https://cdn.simpleicons.org/vercel/0F172A" />
      <img src="https://cdn.simpleicons.org/vercel/FFFFFF" alt="Vercel" title="Vercel" height="32" />
    </picture>
  </p>

  <p>
    <a href="https://ledgino.web.id"><strong>Buka Aplikasi</strong></a>
    &nbsp;·&nbsp;
    <a href="https://ledgino.web.id/preview"><strong>Pratinjau Tanpa Login</strong></a>
    &nbsp;·&nbsp;
    <a href="https://ledgino-production.up.railway.app/api/health"><strong>Status Backend</strong></a>
  </p>
</div>

> **Catatan data demo:** Seluruh pesanan, mutasi, dan bukti transfer bawaan memakai data fiktif berlabel `[DATA SINTETIS DEMO]`. Nomor telepon pembeli disamarkan (`62812****0101`) pada API dan laporan PDF.

---

## Masalah yang Diselesaikan

Saat pre-order ramai menjelang jam tutup, pemilik dapur sering kewalahan mengecek tangkapan layar transfer satu per satu di chat. Bukti transfer editan atau struk yang dikirim ulang mudah lolos, memotong kuota masakan, dan membuat pembeli yang benar-benar membayar justru ditolak.

Ledgino menyaring pesanan sebelum menyentuh kuota dapur lewat tiga skenario utama:

- **Struk tanpa mutasi masuk (Skenario A):** Saat permintaan 25 box melebihi stok 18 box, agen menunda penolakan dan mencocokkan semua struk ke mutasi lebih dulu. Pesanan 8 box tanpa dana masuk ditahan, sehingga 17 box pembeli sah tetap aman terpenuhi.
- **Kuota penuh (Skenario B):** Saat seluruh 20 box punya mutasi valid namun stok pagi hanya 15 box, agen mengisi 15 box di kloter utama dan menyiapkan tawaran pindah jadwal untuk 5 box sisanya ke kloter sore.
- **Bukti transfer dikirim ulang (Skenario C):** Satu catatan mutasi hanya bisa diklaim sekali. Jika kode referensi yang sama dikirim nomor lain, klaim kedua langsung ditahan.

---

## Cara Kerja

1. **Pesan dan struk masuk** melalui Simulator Inbox Web atau webhook WhatsApp Business.
2. **Agen AI memeriksa data** dengan mengekstrak nominal dan kode referensi dari gambar struk, mencocokkannya ke catatan mutasi di database, lalu mengecek sisa kuota dapur.
3. **Pemilik memegang keputusan akhir** di halaman Persetujuan:
   - Pesanan bermasalah (tanpa mutasi, selisih nominal, atau klaim ganda) ditinjau **satu per satu** tanpa tombol setujui semua.
   - Pesanan valid bisa disetujui sekaligus, dengan opsi mengubah jumlah box, catatan dapur, atau draf balasan sebelum dikirim.
4. **Luaran tercatat rapi:** tiket masak per kloter, log pesan keluar dengan fitur kirim ulang, riwayat perbandingan usulan agen vs koreksi pemilik, serta bundel bukti PDF siap lapor IASC (lengkap dengan hash `SHA-256` struk).

---

## Cara Mencoba Demo

1. Buka [ledgino.web.id/login](https://ledgino.web.id/login), tekan **Pakai Kredensial Demo** (`demo-juri@ledgino`), lalu masuk. Alternatif tanpa login tersedia di [ledgino.web.id/preview](https://ledgino.web.id/preview).
2. Di halaman **Dashboard**, buka panel **Detail Teknis Agen (untuk Juri)**, pilih **Skenario A**, lalu tekan **Reset Data Demo**.
3. Tekan **Jalankan Agen** dan pantau jejak pemeriksaan struk, mutasi, serta penyesuaian rencana secara langsung lewat aliran SSE.
4. Buka halaman **Persetujuan** untuk menahan pesanan anomali (1 per 1) dan menyetujui pesanan valid (opsional ubah jumlah box atau catatan dapur).
5. Buka halaman **Laporan** untuk melihat tiket masak, log pesan keluar, riwayat audit, dan mengunduh bundel PDF bukti IASC.

---

## Menjalankan di Lokal

**Kebutuhan dasar:** Rust `1.83+`, Node.js `20+`, PostgreSQL `15+` atau Supabase (Session Pooler port `5432`), dan `GEMINI_API_KEY`.

### 1. Clone dan migrasi database

```bash
git clone https://github.com/zaaammmmm/Ledgino.git
cd Ledgino
```

Jalankan berkas SQL di `backend/migrations/` (dimulai dari `0001_init.sql`) pada database PostgreSQL atau Supabase Anda.

### 2. Jalankan backend

```bash
cp backend/.env.example .env
# Isi DATABASE_URL (:5432), GEMINI_API_KEY, DEMO_OWNER_PASSWORD, AUTH_TOKEN_SECRET di .env

cd backend
cargo run
```

Cek status server:

```bash
curl -s http://localhost:8080/api/health
# {"status":"ok","db":"up"}
```

### 3. Jalankan frontend

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Aplikasi berjalan di `http://localhost:5173`.

### 4. Pengujian backend

```bash
cd backend

# Unit test lokal (30 test, tanpa DB dan tanpa kuota Gemini)
cargo test

# Integration test langsung ke DB dan Gemini (mereset tabel demo)
AGENT_TEST_DATABASE_URL="$DATABASE_URL" cargo test -- --ignored --test-threads=1 --nocapture
```

<details>
<summary>Daftar Environment Variables (Backend & Frontend)</summary>

Jangan simpan berkas `.env` asli atau `JUDGE_ACCESS_CODE` ke repositori publik. Gunakan templat [backend/.env.example](./backend/.env.example) dan [frontend/.env.example](./frontend/.env.example).

#### Backend (`backend/.env.example`)

| Variabel | Wajib | Keterangan |
| :-- | :-: | :-- |
| `DATABASE_URL` | Ya | URI PostgreSQL atau Supabase Session Pooler (`:5432`) |
| `PORT` | Tidak | Port HTTP Axum (default `8080`) |
| `CORS_ALLOWED_ORIGINS` | Ya | Origin frontend dipisahkan koma |
| `GEMINI_API_KEY` | Ya | Kunci API Gemini untuk pemanggilan fungsi dan ekstraksi struk |
| `GEMINI_MODEL` | Tidak | Nama model Gemini (default `gemini-3.5-flash-lite`) |
| `DEMO_OWNER_EMAIL` | Tidak | Email akun demo (default `demo-juri@ledgino`) |
| `DEMO_OWNER_PASSWORD` | Ya | Kata sandi akun demo |
| `AUTH_TOKEN_SECRET` | Ya | Secret acak minimal 32 byte untuk tanda tangan sesi HMAC-SHA256 |
| `JUDGE_ACCESS_CODE` | Opsional | Kode privat bypass batas laju agen (`X-Judge-Code`) |
| `WA_VERIFY_TOKEN`, `WA_APP_SECRET`, `WA_PHONE_NUMBER_ID`, `WA_PERMANENT_TOKEN` | Opsional | Kredensial Meta WhatsApp Cloud API |

#### Frontend (`frontend/.env.example`)

| Variabel | Wajib | Keterangan |
| :-- | :-: | :-- |
| `VITE_API_BASE_URL` | Ya | URL backend API (`http://localhost:8080` atau URL Railway) |
| `VITE_ENABLE_AUTH_GUARD` | Ya | Set `true` di produksi agar rute terproteksi mewajibkan sesi aktif |

</details>

---

## Catatan Integrasi dan Uji Langsung

- **WhatsApp Cloud API (`Error 131031`):** Akun Meta Business tim terkunci karena verifikasi dokumen legalitas badan usaha (NIB, akta pendirian, NPWP badan, dan email domain bisnis). Demo produksi memakai **Simulator Inbox Web (`WEB_SIMULATOR`)** yang menjalankan kontrak pesan, agen AI, transaksi database atomik, outbox, dan generator PDF yang sama. Adapter **Meta WA (`META_WA`)** tetap terpasang dan lulus unit test mock Graph API (`webhooks::tests::*`, `outbox::tests::retries_meta_wa_outbound_from_failure_to_sent`).
- **Hasil uji live:** Skenario A selesai dalam 4 langkah (14 pemanggilan tool, sekitar 16,6k token) dan Skenario B dalam 5 langkah (12 pemanggilan tool, sekitar 20,4k token), keduanya memicu penyesuaian rencana dengan 0 galat database lewat Supabase Session Pooler (`:5432`).

---

## Tim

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
      <td>Inisialisasi proyek dan sistem desain frontend, seluruh halaman Landing Page beserta ilustrasi dan animasinya, halaman Login dan Daftar (visual 3D interaktif), halaman Onboarding, Pratinjau, dan Laporan (4 tab + unduh PDF), panel jejak agen, identitas logo/favicon, SEO, serta perapihan struktur kode</td>
    </tr>
  </tbody>
</table>

---

## Lisensi

Proyek ini menggunakan lisensi MIT. Lihat berkas [LICENSE](./LICENSE).
