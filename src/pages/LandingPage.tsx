import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  FileCheck2,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react'
import { PublicHeader } from '../components/PublicHeader'

const WORKFLOW_ROWS = [
  {
    title: 'Verifikasi Struk vs Mutasi Bank Nyata',
    description:
      'Mencocokkan nominal dan kode referensi pada bukti transfer pelanggan terhadap mutasi kredit rekening sebelum kuota terkunci.',
    icon: ShieldCheck,
    badgeBg: 'bg-[#ecf3f4] text-[#0d2e30]',
  },
  {
    title: 'Adaptive Re-Planning Saat Kuota Kurang',
    description:
      'Menunda penolakan saat permintaan melebihi stok dapur agar pembayaran tervalidasi lebih dulu lalu menawarkan slot pengganti.',
    icon: RefreshCw,
    badgeBg: 'bg-[#f5d451] text-[#0d2e30]',
  },
  {
    title: 'Gerbang HITL & Bundel PDF Indikasi IASC',
    description:
      'Pesanan berisiko tinggi wajib diverifikasi satu-per-satu oleh pemilik dan menghasilkan PDF bukti ketidaksesuaian siap audit.',
    icon: FileCheck2,
    badgeBg: 'bg-[#f9ebfa] text-[#0d2e30]',
  },
] as const

export function LandingPage() {
  useEffect(() => {
    document.title = 'Ledgino — Rekonsiliasi Mutasi & Pre-Order UMKM'
    return () => {
      document.title = 'Ledgino'
    }
  }, [])

  return (
    <div className="min-h-dvh bg-[#f5f5f4] text-[#0d2e30] flex flex-col">
      <PublicHeader />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-8 pb-12 sm:px-6 lg:pt-14 space-y-12 lg:space-y-16">
        <section className="space-y-8">
          <div className="max-w-3xl space-y-6">
            <h1 className="text-[clamp(2.25rem,1.4rem+3.2vw,4.6rem)] font-semibold leading-[1.04] tracking-[-0.025em] text-[#0d2e30] text-balance">
              Rekonsiliasi mutasi dan kuota pre-order dalam satu alur.
            </h1>

            <p className="max-w-[56ch] text-base sm:text-xl leading-[1.45] text-[#4f6364]">
              Meja kerja operasional untuk UMKM kuliner. Cocokkan struk transfer
              dengan mutasi bank, atur ulang kuota dapur secara adaptif, dan
              sahkan setiap keputusan berisiko lewat kendali manusia.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to="/login"
                className="pill-bounce inline-flex min-h-14 items-center gap-2 rounded-full bg-[#0d2e30] px-7 py-3.5 text-base font-semibold text-white hover:bg-[#092123]"
              >
                Masuk Akun Demo Juri
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
              <Link
                to="/preview"
                className="pill-bounce inline-flex min-h-14 items-center justify-center rounded-full bg-white px-7 py-3.5 text-base font-semibold text-[#0d2e30] shadow-[0_4px_24px_rgba(13,46,48,0.06)] hover:bg-[#eef0f0]"
              >
                Buka Tinjauan Baca-Saja
              </Link>
            </div>
          </div>

          <div className="inline-flex max-w-full flex-wrap items-center gap-2 rounded-full bg-white p-2 pl-4 shadow-[0_8px_50px_rgba(0,0,0,0.05)]">
            <span className="inline-flex items-center gap-2 text-sm font-medium text-[#0d2e30]">
              <span
                aria-hidden="true"
                className="size-2.5 rounded-full bg-[#00b72b]"
              />
              Aktif:
            </span>
            <span className="rounded-full bg-[#f5f5f4] px-3.5 py-1.5 text-xs sm:text-sm font-medium text-[#0d2e30]">
              Verifikasi Mutasi
            </span>
            <span className="rounded-full bg-[#f5d451] px-3.5 py-1.5 text-xs sm:text-sm font-semibold text-[#0d2e30]">
              Adaptive Re-Planning
            </span>
            <span className="rounded-full bg-[#f5f5f4] px-3.5 py-1.5 text-xs sm:text-sm font-medium text-[#0d2e30]">
              HITL 1-per-1
            </span>
            <span className="rounded-full bg-[#0d2e30] px-3.5 py-1.5 font-mono text-xs font-medium text-white">
              [DATA SINTETIS DEMO]
            </span>
          </div>
        </section>

        <section
          aria-labelledby="hub-heading"
          className="rounded-[25px] md:rounded-[38px] bg-[#f5d451] p-6 sm:p-10 lg:p-14 space-y-8"
        >
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-2xl space-y-3">
              <h2
                id="hub-heading"
                className="text-[clamp(1.75rem,1.25rem+2.2vw,3.25rem)] font-bold leading-[1.06] tracking-[-0.025em] text-[#0d2e30]"
              >
                Buku kas harian yang membaca bukti transfer dan stok secara
                serentak.
              </h2>
              <p className="text-base sm:text-lg leading-relaxed text-[#0d2e30]/80">
                Contoh skenario Dapur Kebuli Ibu Sari: permintaan 25 box masuk
                saat kuota tersisa 18 box, disertai satu bukti transfer tidak
                cocok.
              </p>
            </div>

            <Link
              to="/preview"
              className="pill-bounce inline-flex min-h-12 shrink-0 items-center gap-2 rounded-full bg-[#0d2e30] px-6 py-3 text-sm font-semibold text-white hover:bg-[#092123]"
            >
              Lihat Jejak Lengkap
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <article className="flex flex-col justify-between gap-5 rounded-[22px] bg-white p-6">
              <div className="space-y-3">
                <div className="inline-flex items-center gap-2 rounded-full bg-[#ecf3f4] px-3 py-1 text-xs font-semibold text-[#0d2e30]">
                  <CheckCircle2 className="size-3.5 text-[#0a6630]" aria-hidden="true" />
                  Mutasi Terverifikasi
                </div>
                <h3 className="text-lg font-semibold text-[#0d2e30]">
                  Alokasi 12 Box Kloter Pagi
                </h3>
                <p className="text-sm leading-relaxed text-[#4f6364]">
                  Pesanan #PO-104 cocok dengan kredit mutasi bank dan langsung
                  siap disetujui batch di gerbang kuota.
                </p>
              </div>
              <p className="font-mono text-xl font-semibold tabular-nums text-[#0d2e30]">
                Rp 420.000
              </p>
            </article>

            <article className="flex flex-col justify-between gap-5 rounded-[22px] bg-white p-6">
              <div className="space-y-3">
                <div className="inline-flex items-center gap-2 rounded-full bg-[#f5d451]/60 px-3 py-1 text-xs font-semibold text-[#0d2e30]">
                  <RefreshCw className="size-3.5 text-[#0d2e30]" aria-hidden="true" />
                  Adaptive Re-Planning
                </div>
                <h3 className="text-lg font-semibold text-[#0d2e30]">
                  Tunda Penolakan Kuota
                </h3>
                <p className="text-sm leading-relaxed text-[#4f6364]">
                  Total permintaan 25 box melebihi stok 18 box. Agen memvalidasi
                  seluruh struk lebih dulu sebelum membagi alokasi.
                </p>
              </div>
              <p className="font-mono text-xl font-semibold tabular-nums text-[#0d2e30]">
                18 / 18 box
              </p>
            </article>

            <article className="flex flex-col justify-between gap-5 rounded-[22px] bg-[#0d2e30] p-6 text-white">
              <div className="space-y-3">
                <div className="inline-flex items-center gap-2 rounded-full bg-[#991b1b] px-3 py-1 text-xs font-semibold text-white">
                  <AlertTriangle className="size-3.5" aria-hidden="true" />
                  [RISIKO TINGGI: SELISIH MUTASI]
                </div>
                <h3 className="text-lg font-semibold text-white">
                  Tahan &amp; Siapkan Bukti IASC
                </h3>
                <p className="text-sm leading-relaxed text-[#c6d2d3]">
                  Klaim Ref <span className="font-mono text-white">TRF-88219</span>{' '}
                  tidak ditemukan pada mutasi bank. Wajib tinjauan manusia 1-per-1.
                </p>
              </div>
              <p className="font-mono text-sm font-semibold text-[#00b72b]">
                HOLD 1-PER-1 · PDF SIAP
              </p>
            </article>
          </div>
        </section>

        <section
          aria-labelledby="solutions-heading"
          className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start"
        >
          <div className="space-y-5 lg:col-span-5 lg:sticky lg:top-28">
            <h2
              id="solutions-heading"
              className="text-[clamp(1.6rem,1.25rem+1.4vw,2.5rem)] font-semibold leading-[1.08] tracking-[-0.02em] text-[#0d2e30]"
            >
              Dirancang untuk kecepatan dapur dan ketelitian pembukuan.
            </h2>
            <p className="text-base leading-relaxed text-[#4f6364]">
              Setiap langkah penalaran agen terekam secara kronologis, sementara
              eksekusi akhir tetap berada di bawah kendali pemilik usaha.
            </p>
            <Link
              to="/preview"
              className="pill-bounce inline-flex min-h-12 items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-[#0d2e30] shadow-[0_4px_20px_rgba(13,46,48,0.05)] hover:bg-[#eef0f0]"
            >
              Jelajahi Mode Baca-Saja
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="lg:col-span-7 rounded-[25px] lg:rounded-[35px] bg-[#e6e6e3] p-3 sm:p-4 space-y-2.5">
            {WORKFLOW_ROWS.map((row) => {
              const Icon = row.icon
              return (
                <div
                  key={row.title}
                  className="flex items-start gap-4 rounded-[15px] bg-white p-4 sm:p-5 transition-transform duration-200 hover:scale-[1.01]"
                >
                  <span
                    className={`inline-flex size-12 shrink-0 items-center justify-center rounded-[10px] ${row.badgeBg}`}
                  >
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1 space-y-1">
                    <h3 className="text-base font-semibold text-[#0d2e30]">
                      {row.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-[#4f6364]">
                      {row.description}
                    </p>
                  </div>
                </div>
              )
            })}
          </div>
        </section>

        <section
          aria-labelledby="cta-heading"
          className="rounded-[25px] md:rounded-[38px] bg-[#0d2e30] px-6 py-12 text-center text-white sm:px-12 lg:py-16 space-y-6"
        >
          <h2
            id="cta-heading"
            className="mx-auto max-w-[20ch] text-[clamp(1.85rem,1.25rem+2.5vw,3.5rem)] font-semibold leading-[1.05] tracking-[-0.025em] text-white"
          >
            Uji alur rekonsiliasi penuh langsung dari peramban.
          </h2>
          <p className="mx-auto max-w-[54ch] text-base sm:text-lg leading-relaxed text-[#c6d2d3]">
            Masuk memakai Akun Demo Juri untuk mencoba Simulator Inbox Web,
            stream SSE penalaran agen, dan unduhan PDF IASC — atau buka halaman
            tinjauan tanpa login.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              to="/login"
              className="pill-bounce inline-flex min-h-14 items-center gap-2 rounded-full bg-[#00b72b] px-7 py-3.5 text-base font-semibold text-[#0d2e30] hover:bg-[#00a226]"
            >
              Masuk Akun Demo Juri
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <Link
              to="/preview"
              className="pill-bounce inline-flex min-h-14 items-center justify-center rounded-full bg-white px-7 py-3.5 text-base font-semibold text-[#0d2e30] hover:bg-[#eef0f0]"
            >
              Tinjauan Tanpa Login
            </Link>
          </div>
        </section>
      </main>

      <footer className="mx-auto w-full max-w-6xl px-4 pb-8 sm:px-6">
        <div className="rounded-[25px] lg:rounded-[35px] bg-white px-6 py-6 sm:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <span className="text-base font-bold text-[#0d2e30]">Ledgino</span>
            <div className="flex flex-wrap items-center gap-5 text-sm font-medium text-[#4f6364]">
              <Link to="/" className="hover:text-[#0d2e30]">
                Beranda
              </Link>
              <Link to="/preview" className="hover:text-[#0d2e30]">
                Tinjauan Baca-Saja
              </Link>
              <Link to="/login" className="hover:text-[#0d2e30]">
                Akun Demo Juri
              </Link>
            </div>
          </div>
          <div className="my-5 h-px bg-[#627778]/20" />
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4f6364]">
            <span>Meja Kerja Rekonsiliasi Pre-Order UMKM Kuliner</span>
            <span>100% Data Sintetis Demo · Tanpa Merek Pihak Ketiga</span>
          </div>
        </div>
      </footer>
    </div>
  )
}
