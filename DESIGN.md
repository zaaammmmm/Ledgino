# Design System — Ledgino

> Sumber acuan sementara dari `planning/PRD.md` Bab 8.1–8.5 (siap direvisi bila versi final dari tim tersedia).

## 1. Arah Desain

- **Landing Page (`/`)**: `ENERGY 2 / RHYTHM 2 / MOTION 2` — editorial 6 bagian tanpa testimoni, logo, atau angka fiktif.
- **Operasional (`/login`, `/dashboard`, `/preview`)**: `ENERGY 1 / RHYTHM 1 / MOTION 1` — meja kerja rekonsiliasi mutasi dan kuota dapur UMKM kuliner dengan kontras tinggi dan tata letak datar yang tenang.
- **Larangan visual**: Nol gradien biru-ungu, nol glassmorphism menyeluruh, nol animasi berdenyut tanpa fungsi, nol emoji atau ikon sparkle/robot dekoratif.

## 2. Token Warna (Terverifikasi WCAG AA)

| Token | Hex | Peran | Pasangan Kontras |
| :--- | :--- | :--- | :--- |
| `--color-canvas` | `#F8F9FA` | Latar halaman utama | `#0C324A` (`12.71:1`) |
| `--color-surface` | `#FFFFFF` | Kartu putih & form | `#0C324A` (`13.37:1`) |
| `--color-navy` | `#0C324A` | Teks primer, blok gelap hero, rail, kartu jangkar | `#FFFFFF` (`13.37:1`) / `#FEF1D5` (`11.94:1`) |
| `--color-navy-muted` | `#355872` | Teks sekunder & metadata | `#FFFFFF` (`7.53:1`) / `#FEF1D5` (`6.72:1`) |
| `--color-cream` | `#FEF1D5` | Kartu hangat buku kas kuliner | `#0C324A` (`11.94:1`) |
| `--color-crimson` | `#C11720` | Tombol aksi utama (Primary CTA) | `#FFFFFF` (`6.16:1`) |
| `--color-maroon` | `#7A070B` | Hover CTA primer, header & tombol *High-Risk Fraud Gate* | `#FFFFFF` (`11.01:1`) / `#FEF1D5` (`9.83:1`) |
| `--color-sky` | `#679CBC` | Aksen batas / penanda *Adaptive Re-Planning* | — |
| `--color-sky-tint` | `#EBF3F8` | Latar sorotan *Adaptive Re-Planning* & *Medium-Risk* | `#0C324A` (`11.80:1`) |
| `--color-valid` | `#166534` | Lencana mutasi terverifikasi | `#FFFFFF` (`7.13:1`) |

Status wajib disertai label teks eksplisit & ikon (`aria-hidden="true"`), tidak pernah mengandalkan warna saja (`[RISIKO TINGGI: SELISIH MUTASI]`, `[PERLU KONFIRMASI KUOTA]`).

## 3. Tipografi

- **Display / Judul (`--font-display`)**: `Poppins` (600 SemiBold, 700 Bold).
- **Body & Nominal Rupiah (`--font-sans`)**: `Inter` (400, 500, 600, 700) dengan `tabular-nums` pada KPI dan nominal Rupiah.
- **Kode Referensi & Masking HP (`--font-mono`)**: `DM Mono` (400, 500) — dibatasi khusus kode referensi bank, ID event, payload JSON, dan nomor ponsel tersamar (`62812****0101`).

## 4. Radius, Spasi, & Elevasi

- **Radius**: `4px` lencana status, `12px` input & tombol bahaya, `22px–24px` kartu utama, `999px` pill nav & CTA utama.
- **Spasi**: `8px` di dalam item, `16px` antar kartu usulan, `24px` pemisah antar panel.
- **Kartu & Elevasi**: Kartu duduk datar dengan garis batas `1px` (`#0C324A/15`); bayangan elevasi dibatasi pada modal pratinjau gambar struk.

## 5. Rute & Aksesibilitas

- `/` — Landing Page Publik (6 bagian editorial + simulasi interaktif 3 skenario).
- `/login` — Gerbang Masuk Akun Demo Juri (kartu split `#0C324A` & `#FFFFFF`).
- `/dashboard` — Meja Kerja 3-Panel (`ProtectedRoute`).
- `/preview` — Tinjauan Baca-Saja Tanpa Login (`GET /api/preview/showcase`).
- Bidang sentuh minimal `44×44 px`, fokus papan ketik `:focus-visible` `2px`, dan menghormati `@media (prefers-reduced-motion: reduce)`.
