# DESIGN.md: Ledgino

> Sumber kebenaran visual untuk Frontend & UI/UX **Ledgino** (Meja Kerja Rekonsiliasi Mutasi Pembayaran dan Alokasi Kuota Pre-Order UMKM Kuliner).
> Menggantikan arah visual sementara pada `PRD.md` Bab 8.1 dan 8.2.

---

## 1. Design Read & Dials

**Pembacaan Desain**: Meja kerja rekonsiliasi mutasi dan kuota dapur untuk pemilik UMKM kuliner sistem Pre-Order. Memadukan permukaan terang lega (`#F8F9FA` / `#FFFFFF`), blok jangkar Deep Navy (`#0C324A`), aksen hangat Cream (`#FEF1D5`) dan Sky Blue (`#679CBC`), serta aksen tegas Crimson (`#C11720`) dan Deep Maroon (`#7A070B`) untuk aksi utama dan gerbang risiko tinggi.

| Area | ENERGY | RHYTHM | MOTION | Alasan |
| :--- | :---: | :---: | :---: | :--- |
| **Landing Page (`/`)** | 2 (Balanced) | 2 (Balanced) | 2 (Scroll/Transitions) | 6 section editorial bergantian gelap-terang (atmosfer hero gelap ala Flockwise + kartu miring ala Daytake) untuk menjelaskan masalah struk palsu dan alur adaptif tanpa terasa seperti template AI. |
| **Login (`/login`), Dashboard (`/dashboard`), Preview (`/preview`)** | 1 (Calm) | 1 (Uniform) | 1 (Hover/State) | Tata letak kartu kontras ala Corbel (floating dark rail, pill nav, kartu gelap/putih/cream, gauge kuota) yang memprioritaskan kecepatan baca nominal Rupiah dan keputusan HITL. |

### Alasan Satu Baris Keputusan Utama (R-31)

- **Palet 5 Warna**: Latar `#F8F9FA`/`#FFFFFF` menjaga ruang kerja tetap lega, `#0C324A` menjadi jangkar kontras tinggi, `#FEF1D5` memberi kehangatan buku kas kuliner, `#679CBC` menandai sorotan adaptif, `#C11720` memfokuskan aksi utama, dan `#7A070B` memisahkan gerbang risiko tinggi secara tegas.
- **Tipografi**: `Poppins` (600/700) memberi struktur judul yang kuat dan modern, `Inter` (`tabular-nums`) menjaga keterbacaan teks panjang serta meluruskan angka Rupiah di tabel/KPI, dan `DM Mono` dibatasi khusus kode referensi bank serta nomor HP tersamar.
- **Tata Letak 3-Panel (`/dashboard`)**: Pemilik UMKM wajib membandingkan bukti sumber (kiri), jejak penalaran SSE agen (tengah), dan gerbang persetujuan manusia (kanan) dalam satu bidang pandang.
- **Spasi & Radius**: Skala spasi bertingkat (`8px` dalam item, `16px` antar kartu, `24px` antar panel) dengan radius terukur (`999px` pill nav/CTA utama, `22px-24px` kartu Corbel, `12px` input/tombol bahaya, `4px` badge status) agar hierarki bentuk jelas.
- **Elevasi & Ikon**: Kartu duduk datar dengan border `1px`; bayangan hanya diterapkan pada modal pratinjau struk. Ikon menggunakan SVG fungsional berbobot konsisten tanpa emoji atau ikon sparkle/robot.

---

## 2. Token Warna & Verifikasi Kontras WCAG AA

### 2.1 Tabel Kontras Terverifikasi

| Peran Token | CSS Variable | Hex | Pasangan Teks | Rasio Kontras | Status WCAG AA |
| :--- | :--- | :--- | :--- | :---: | :--- |
| **Canvas Utama** | `--canvas` | `#F8F9FA` | `#0C324A` | `12.71 : 1` | Lulus (AAA) |
| **Permukaan Kartu** | `--surface` | `#FFFFFF` | `#0C324A` | `13.37 : 1` | Lulus (AAA) |
| **Permukaan Hangat (Cream)** | `--cream` | `#FEF1D5` | `#0C324A` | `11.94 : 1` | Lulus (AAA) |
| **Blok Gelap / Hero / Rail** | `--ink` | `#0C324A` | `#FEF1D5` / `#FFFFFF` | `11.94 : 1` / `13.37 : 1` | Lulus (AAA) |
| **Teks Sekunder** | `--slate` | `#355872` | di `#FEF1D5` / `#FFFFFF` | `6.72 : 1` / `7.53 : 1` | Lulus (AA) |
| **Aksi Utama (Primary CTA)** | `--accent-primary` | `#C11720` | `#FFFFFF` | `6.16 : 1` | Lulus (AA) |
| **High-Risk Gate & Hover CTA** | `--maroon` / `--danger` | `#7A070B` | `#FFFFFF` / `#FEF1D5` | `11.01 : 1` / `9.83 : 1` | Lulus (AAA) |
| **Sorotan Adaptif / Medium-Risk** | `--sky` / `--sky-soft` | `#679CBC` / `#EBF3F8` | `#0C324A` di `#EBF3F8` | `11.80 : 1` | Lulus (AAA) |
| **Status Mutasi Terverifikasi** | `--success` | `#166534` | `#FFFFFF` | `7.13 : 1` | Lulus (AAA) |

> **Catatan Kontras `#679CBC`**: Rasio `#0C324A` di atas `#679CBC` solid adalah `4.49 : 1` (lulus teks besar `>= 18px` dan komponen non-teks). Untuk teks isi normal (`14px-16px`), gunakan tint `--sky-soft` (`#EBF3F8`) dengan teks `#0C324A`.
> **Sinyal Status Non-Warna**: Kartu *High-Risk* wajib memuat teks eksplisit `[RISIKO TINGGI: SELISIH MUTASI]` dan *Medium-Risk* memuat `[PERLU KONFIRMASI KUOTA]`.

### 2.2 CSS Variables (Tailwind CSS 4 `@theme` Ready)

```css
:root {
  --canvas: #F8F9FA;
  --cream: #FEF1D5;
  --surface: #FFFFFF;
  --ink: #0C324A;
  --ink-soft: #14415E;
  --slate: #355872;
  --sky: #679CBC;
  --sky-soft: #EBF3F8;
  --accent-primary: #C11720;
  --accent-primary-hover: #7A070B;
  --danger: #7A070B;
  --danger-soft: #FDF2F2;
  --success: #166534;
  --success-soft: #ECFDF3;
  --border: rgba(12, 50, 74, 0.14);

  --font-head: 'Poppins', sans-serif;
  --font-sans: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
  --font-code: 'DM Mono', monospace;
}
```

---

## 3. Tipografi

- **Heading (`Poppins`, 600 & 700)**: Semua judul hero, judul section, judul panel, dan angka gauge besar. `letter-spacing: -0.02em` sampai `-0.025em`.
- **Body, UI, & Angka KPI (`Inter`, 400 / 500 / 600 / 700)**: Teks isi, tombol, label form, dan seluruh nominal Rupiah / kuota box memakai `font-variant-numeric: tabular-nums`.
- **Kode Referensi (`DM Mono`, 400 / 500)**: Khusus kode mutasi bank (`TRF-2027-FAKE01`) dan nomor ponsel tersamar (`62812****0101`).

| Level | Ukuran Responsif | Font & Weight | Penggunaan |
| :--- | :--- | :--- | :--- |
| **Hero H1** | `clamp(2.4rem, 4.8vw, 4rem)` | `Poppins 700` | Headline utama Landing Page |
| **Section H2** | `clamp(1.85rem, 3.4vw, 2.75rem)` | `Poppins 700` | Judul bagian Landing Page & halaman |
| **Panel Title H3** | `1.0625rem` - `1.25rem` | `Poppins 600/700` | Judul kartu & panel meja kerja |
| **Body & UI** | `0.9375rem` - `1rem` | `Inter 400/500` | Pesan chat, penalaran agen, label form |
| **KPI & Nominal** | `1rem` - `1.85rem` | `Inter 600` (`tabular-nums`) | Nominal Rupiah, sisa kuota box |
| **Referensi / Masking** | `0.8125rem` | `DM Mono 500` | Kode referensi mutasi & nomor tersamar |

---

## 4. Arsitektur 4 Rute

### 4.1 `/` Landing Page (6 Section Editorial)

1. **Hero Gelap (`#0C324A`)**: Pendar hangat `#C11720`/`#679CBC`, H1 `Poppins Bold`, 2 CTA spesifik (`Masuk Akun Demo Juri` -> `/login`, `Lihat Meja Kerja 3-Panel` -> `/preview`), dan tumpukan kartu miring Skenario A.
2. **Masalah & Bukti Nyata (`#F8F9FA`)**: Split asimetris memuat 3 fakta terverifikasi PRD Bab 2.1 (OJK/IASC `~800 ribu laporan`, BI/ASPI, dan kerugian ganda PO kuliner) dengan angka disorot `#7A070B`.
3. **Simulasi Interaktif 3 Skenario (`#0C324A`)**: Tab switcher nyata untuk Skenario A (Defisit Semu), Skenario B (Reschedule Slot), dan Skenario C (Klaim Ulang Struk) dengan kartu sorotan `#FEF1D5`.
4. **Risk-Tiered HITL (`#FFFFFF`)**: Perbandingan 2 kolom antara *Medium-Risk Editable Batch Gate* (kartu `#FEF1D5`) dan *High-Risk Individual Hard Gate 1-per-1 + PDF IASC* (kartu `#0C324A`).
5. **Kanal Ganda & Jaminan Teknis (`#F8F9FA`)**: Meta WA Cloud API + Simulator Web (1 kontrak JSON), `SQLx FOR UPDATE`, batas 6 langkah + cache struk, serta jejak audit perbandingan.
6. **Closing CTA (`#0C324A`) & Footer**: Tautan nyata ke `/login` dan `/preview`, keterangan `[DATA SINTETIS DEMO]` Tech League 2026.

### 4.2 `/login` Autentikasi Akun Demo Juri

- Kartu split gelap (`#0C324A`) dan putih (`#FFFFFF`), 1 peran pemilik UMKM (tanpa sign-up publik / lupa kata sandi sesuai PRD Bab 3.2).
- Input ber-`<label>` jelas, toggle `Tampilkan`/`Sembunyikan` kata sandi, tombol `Isi Otomatis Akun Demo Juri`, tombol utama `Masuk ke Meja Kerja` (`#C11720`, teks `#FFFFFF`), dan tautan nyata ke `/preview`.

### 4.3 `/dashboard` Meja Kerja 3-Panel Terproteksi (Gaya Kartu Corbel)

- **Shell**: Floating dark vertical rail (`#0C324A`) + Top Bar kendali (identitas sesi, pemilih skenario, reset, *Goal Prompt*, tombol `Jalankan Agen`, metrik `Langkah: X/6` & `Token: N`, `Kode Akses Juri`).
- **Baris Ringkasan & Gauge**: 4 kartu KPI kontras (`#0C324A`, `#FFFFFF`, `#FEF1D5`) + kartu gauge setengah lingkaran *Integritas Kuota Dapur*.
- **Meja Kerja 3-Panel**:
  - **Panel Kiri (30%)**: Tab `Inbox Chat` (+ modal pratinjau struk & `+ Tambah Pesan Uji`) dan Tab `Mutasi Bank & Stok Dapur`.
  - **Panel Tengah (34%)**: Live SSE *Agent Reasoning & Tool Trace* dengan blok sorotan *Adaptive Re-Planning* (`#EBF3F8`, border kiri `#679CBC`).
  - **Panel Kanan (36%)**:
    - *High-Risk Gate* 1-per-1 (header `#7A070B`, perbandingan struk vs mutasi, tanpa tombol *Approve All*).
    - *Medium-Risk Gate* editable batch (checkbox, koreksi qty, catatan dapur, edit balasan, tombol `Setujui & Eksekusi Pilihan`).
    - 4 Tab Luaran: `Tiket Dapur`, `Webhook Outbox Log` (dengan `Kirim Ulang Pesan`), `Bukti PDF IASC`, dan `Audit Log`.

### 4.4 `/preview` Tinjauan Baca-Saja Tanpa Login

- Khusus pemindai QR Code Poster 4:5 (mobile-first), memuat `GET /api/preview/showcase` tanpa memicu Gemini atau mengubah DB, dilengkapi CTA ke `/login` dan `/`.

---

## 5. Responsif, Aksesibilitas, & 5 UI States

- **3 Breakpoint (PRD Bab 8.5)**:
  - Desktop (`>= 1200px`): 3-panel penuh (`30% / 34% / 36%`) + floating rail kiri.
  - Tablet (`768px - 1199px`): 2 kolom utama (Panel Tengah + Panel Kanan) + Panel Kiri menjadi drawer dengan `aria-expanded`.
  - Mobile (`< 768px`): 1 kolom penuh dengan *segmented panel switcher* tetap (`Inbox & Stok`, `Jejak Agen`, `Persetujuan (N)`). Nol *horizontal scroll*.
- **Aksesibilitas**: Tap target minimal `44 x 44 px`, jarak antar tombol `>= 8 px`, `cursor: pointer` pada kontrol aktif, `:focus-visible` `2px solid #0C324A` (atau `#FEF1D5` di atas gelap), `Escape` menutup modal dan mengembalikan fokus, serta menghormati `prefers-reduced-motion: reduce`.
- **5 UI States Wajib (PRD Bab 8.6)**: Empty, Loading (`aria-live="polite"`), Error (dengan tombol pemulihan nyata), Auth-Error/Session Expired, dan Rate-Limit HTTP 429 (langsung menawarkan kolom `Kode Akses Juri`).

---

## 6. Larangan Keras (Anti-Slop & Kepatuhan PRD)

- **Nol karakter em dash** pada seluruh teks antarmuka.
- **Nol angka, testimoni, atau logo pelanggan fiktif** di Landing Page.
- **Nol gradien biru-ungu, glow menyeluruh, atau glassmorphism pada semua kartu**.
- **Nol tombol Approve All** pada *High-Risk Gate* dan **nol label vonis "Penipu"** otomatis di UI.
- **Nol tautan atau tombol mati** (semua kontrol wajib berfungsi nyata).
