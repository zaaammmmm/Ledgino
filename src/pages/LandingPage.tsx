import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileCheck2,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react'
import { PublicHeader } from '../components/PublicHeader'

export function LandingPage() {
  useEffect(() => {
    document.title = 'Ledgino — Meja Kerja Rekonsiliasi Pre-Order UMKM'
    return () => {
      document.title = 'Ledgino'
    }
  }, [])

  return (
    <div className="min-h-dvh bg-[#FAF8F5] text-[#1C1917] flex flex-col">
      <PublicHeader />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 lg:py-16 space-y-16">
        <section className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="space-y-6 lg:col-span-6 lg:pt-2">
            <h1 className="text-[clamp(2rem,1.4rem+2.5vw,3.25rem)] font-extrabold leading-[1.1] tracking-[-0.03em] text-[#1C1917] text-balance">
              Rekonsiliasi mutasi &amp; kuota pre-order tanpa salah alokasi.
            </h1>

            <p className="max-w-[60ch] text-base sm:text-lg leading-relaxed text-[#57534E]">
              Meja kerja buku kas untuk UMKM kuliner. Cocokkan bukti transfer,
              deteksi selisih mutasi bank, dan atur ulang kuota dapur lewat
              verifikasi manusia satu-per-satu sebelum pesanan disetujui.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to="/login"
                className="inline-flex min-h-12 items-center gap-2 rounded bg-[#166534] px-5 py-3 text-base font-semibold text-white shadow-sm hover:bg-[#14532D] transition-colors"
              >
                Masuk dengan Akun Demo Juri
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
              <Link
                to="/preview"
                className="inline-flex min-h-12 items-center justify-center rounded border border-[#78716C] bg-white px-5 py-3 text-base font-semibold text-[#1C1917] hover:bg-[#F3EFE8] transition-colors"
              >
                Lihat Tinjauan Baca-Saja
              </Link>
            </div>

            <dl className="grid grid-cols-3 divide-x divide-[#78716C]/35 border-y border-[#78716C]/40 py-4 text-sm">
              <div className="pr-3">
                <dt className="text-xs font-medium text-[#57534E]">
                  Batas Penalaran
                </dt>
                <dd className="mt-0.5 font-mono text-base font-semibold tabular-nums text-[#1C1917]">
                  &le; 6 Langkah
                </dd>
              </div>
              <div className="px-3">
                <dt className="text-xs font-medium text-[#57534E]">
                  Gerbang Risiko
                </dt>
                <dd className="mt-0.5 font-semibold text-[#1C1917]">
                  HITL Wajib
                </dd>
              </div>
              <div className="pl-3">
                <dt className="text-xs font-medium text-[#57534E]">
                  Privasi Uji
                </dt>
                <dd className="mt-0.5 font-mono text-xs sm:text-sm font-semibold text-[#166534]">
                  [DATA SINTETIS DEMO]
                </dd>
              </div>
            </dl>
          </div>

          <aside
            aria-label="Cuplikan Lembar Rekonsiliasi Buku Kas"
            className="lg:col-span-6 rounded-md border border-[#78716C] bg-white shadow-[0_14px_34px_-16px_rgba(28,25,23,0.18)]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-double border-[#78716C] px-5 py-3.5 bg-[#FAF8F5]">
              <span className="font-mono text-xs font-semibold text-[#1C1917]">
                BUKU KAS HARIAN · DAPUR KEBULI IBU SARI
              </span>
              <span className="rounded bg-[#166534] px-2 py-0.5 font-mono text-[11px] font-semibold text-white">
                [DATA SINTETIS DEMO]
              </span>
            </div>

            <div className="divide-y divide-[#78716C]/30">
              <div className="flex items-start justify-between gap-4 px-5 py-4">
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-1.5 text-sm font-semibold text-[#166534]">
                    <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
                    <span>Mutasi Terverifikasi · Lot Kloter Pagi</span>
                  </div>
                  <p className="text-sm text-[#57534E]">
                    Pesanan #PO-104 (12 box Kebuli Ayam) cocok dengan kredit
                    mutasi bank.
                  </p>
                </div>
                <span className="shrink-0 font-mono text-sm font-semibold tabular-nums text-[#1C1917]">
                  Rp 420.000
                </span>
              </div>

              <div className="bg-[#FFFBEB] px-5 py-4 space-y-1">
                <div className="flex items-center gap-1.5 text-sm font-semibold text-[#92400E]">
                  <RefreshCw className="size-4 shrink-0" aria-hidden="true" />
                  <span>Adaptive Re-Planning Aktif</span>
                </div>
                <p className="text-sm text-[#92400E]/95 leading-relaxed">
                  Total permintaan <span className="font-mono font-semibold tabular-nums">25</span>{' '}
                  box melebihi stok <span className="font-mono font-semibold tabular-nums">18</span>{' '}
                  box. Agen memverifikasi seluruh mutasi lebih dulu sebelum
                  membagi alokasi.
                </p>
              </div>

              <div className="bg-[#FEF2F2] px-5 py-4 flex items-start justify-between gap-4">
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-1.5 text-sm font-semibold text-[#991B1B]">
                    <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />
                    <span>[RISIKO TINGGI: SELISIH MUTASI]</span>
                  </div>
                  <p className="text-sm text-[#991B1B]">
                    Struk mengklaim Ref <span className="font-mono">TRF-88219</span>,
                    tidak ditemukan di tabel mutasi bank. Ditahan untuk bundel
                    IASC.
                  </p>
                </div>
                <span className="shrink-0 rounded bg-[#991B1B] px-2 py-0.5 font-mono text-[11px] font-semibold text-white">
                  HOLD 1-PER-1
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#78716C]/40 bg-[#FAF8F5] px-5 py-3 text-xs text-[#57534E]">
              <span>Keluaran: Tiket Dapur · Outbox WA · PDF IASC · Audit Log</span>
              <Link
                to="/preview"
                className="font-semibold text-[#166534] underline hover:text-[#14532D]"
              >
                Buka jejak lengkap &rarr;
              </Link>
            </div>
          </aside>
        </section>

        <section
          aria-labelledby="workflow-heading"
          className="border-t-2 border-double border-[#78716C]/70 pt-10"
        >
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="lg:col-span-4 space-y-2">
              <h2
                id="workflow-heading"
                className="text-xl font-bold tracking-tight text-[#1C1917]"
              >
                Dari chat masuk hingga audit transaksi tanpa celah.
              </h2>
              <p className="text-sm leading-relaxed text-[#57534E]">
                Agen otonom memeriksa stok dan mutasi secara paralel, tetapi
                keputusan final selalu berada di tangan pemilik UMKM.
              </p>
            </div>

            <div className="lg:col-span-8 divide-y divide-[#78716C]/35 border-y border-[#78716C]/35 bg-white px-5 sm:px-6">
              <div className="flex items-start gap-4 py-4">
                <ShieldCheck
                  className="mt-0.5 size-5 shrink-0 text-[#166534]"
                  aria-hidden="true"
                />
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-[#1C1917]">
                    Verifikasi Struk vs Mutasi Bank Nyata
                  </h3>
                  <p className="text-sm text-[#57534E] leading-relaxed">
                    Membandingkan nominal dan kode referensi pada gambar struk
                    dengan mutasi kredit bank sebelum kuota dapur terkunci.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4 py-4">
                <RefreshCw
                  className="mt-0.5 size-5 shrink-0 text-[#92400E]"
                  aria-hidden="true"
                />
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-[#1C1917]">
                    Adaptive Re-Planning saat Kuota Kurang
                  </h3>
                  <p className="text-sm text-[#57534E] leading-relaxed">
                    Ketika pesanan masuk melebihi kapasitas produksi, agen
                    menunda penolakan untuk memvalidasi pembayaran sah dan
                    menawarkan slot pengganti.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4 py-4">
                <FileCheck2
                  className="mt-0.5 size-5 shrink-0 text-[#991B1B]"
                  aria-hidden="true"
                />
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-[#1C1917]">
                    Gerbang HITL &amp; Bundel PDF Indikasi IASC
                  </h3>
                  <p className="text-sm text-[#57534E] leading-relaxed">
                    Pesanan berisiko tinggi wajib ditinjau satu-per-satu dan
                    menghasilkan berkas PDF bukti ketidaksesuaian lengkap
                    dengan jejak audit.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#78716C]/35 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4 text-xs text-[#57534E] sm:px-6">
          <span>Ledgino · Sistem Rekonsiliasi Pre-Order UMKM Kuliner</span>
          <span>100% Data Sintetis Demo · Tanpa Merek Pihak Ketiga</span>
        </div>
      </footer>
    </div>
  )
}
