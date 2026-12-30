# Ledgino Frontend

Antarmuka web SPA (React 19 + TypeScript + Vite + Tailwind CSS) untuk **Ledgino**.

Lihat dokumentasi lengkap, arsitektur, dan panduan demo juri di [README utama](../README.md).

## Menjalankan Lokal

```bash
cp .env.example .env
npm install
npm run dev
```

## Skrip Utama

- `npm run dev` — jalankan server pengembangan Vite (`http://localhost:5173`)
- `npm run build` — cek tipe TypeScript (`tsc -b`) dan build produksi
- `npm run lint` — jalankan ESLint
- `npm run preview` — pratinjau hasil build lokal

## Variabel Lingkungan (`.env.example`)

- `VITE_API_BASE_URL` — URL backend API (`http://localhost:8080` lokal; URL Railway di Vercel)
- `VITE_ENABLE_AUTH_GUARD` — set `true` di produksi
