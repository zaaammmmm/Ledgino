import { useEffect, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  FileWarning,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { BrandMark } from '../components/BrandMark'
import { ScenarioSimulator } from '../components/Landing/ScenarioSimulator'
import { PublicHeader } from '../components/PublicHeader'
import { AnimatedCounter } from '../components/ui/AnimatedCounter'
import { useRevealOnScroll } from '../components/ui/useRevealOnScroll'

const FIELD_EVIDENCE = [
  {
    source: 'OJK & IASC (iasc.ojk.go.id)',
    metric: '~800 ribu laporan',
    detail:
      'Laporan penipuan transaksi keuangan di Indonesia mendekati 800.000 kasus dengan kerugian melampaui Rp9,1 triliun.',
  },
  {
    source: 'Bank Indonesia & ASPI (2024-2025)',
    metric: 'Peringatan resmi',
    detail:
      'Imbauan kewaspadaan terhadap tangkapan layar bukti transfer editan yang menyasar pedagang kuliner saat antrean padat.',
  },
  {
    source: 'Kasus PO Kuliner UMKM (2024-2025)',
    metric: 'Kerugian ganda',
    detail:
      'Bahan segar terlanjur dimasak untuk pesanan fiktif sekaligus menutup slot kuota pelanggan asli.',
  },
] as const

export function LandingPage() {
  const [heroMode, setHeroMode] = useState<'cocok' | 'selisih'>('selisih')
  const [holdRiskEnabled, setHoldRiskEnabled] = useState(true)

  const [problemRef, problemVisible] = useRevealOnScroll()
  const [workbenchRef, workbenchVisible] = useRevealOnScroll()
  const [gateRef, gateVisible] = useRevealOnScroll()

  useEffect(() => {
    document.title = 'Ledgino | Buku Kas Rekonsiliasi & Kuota Pre-Order Kuliner'
    return () => {
      document.title = 'Ledgino'
    }
  }, [])

  const totalQuota = 18
  const validAllocated = holdRiskEnabled ? 17 : 10
  const wastedQuota = holdRiskEnabled ? 0 : 8
  const remainingQuota = totalQuota - validAllocated - wastedQuota

  return (
    <div className="min-h-dvh bg-canvas text-ink flex flex-col">
      <PublicHeader />

      <main className="flex-1">
        {/* 1. Hero Terang Asimetris (#F7F7F5) + Tumpukan Kartu Buku Kas Gelap (#0F2233) */}
        <section className="bg-canvas py-12 lg:py-16">
          <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12">
            <div className="space-y-6 lg:col-span-6">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-ink">
                <span className="wayfarer-star size-3 bg-accent" aria-hidden="true" />
                <span className="text-accent">00</span>
                <span>Rekonsiliasi Mutasi &amp; Kuota PO Kuliner</span>
              </div>

              <h1 className="text-[clamp(2rem,4.5vw,3.25rem)] font-bold leading-[1.08] tracking-[-0.03em] text-ink text-balance">
                Cocokkan struk ke mutasi bank sebelum kuota dapur terpotong.
              </h1>

              <p className="max-w-[50ch] font-serif text-base sm:text-lg leading-relaxed text-ink-muted">
                Ledgino membaca foto bukti bayar, memeriksa catatan mutasi, dan
                menahan pesanan bermasalah agar pemilik usaha memutuskan alokasi
                dengan tenang.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  to="/login"
                  className="inline-flex min-h-11 items-center justify-center rounded-full bg-ink px-6 py-2.5 text-sm sm:text-base font-semibold text-white transition-all duration-200 hover:-translate-y-px hover:bg-ink-hover"
                >
                  Coba Akun Demo
                </Link>
                <Link
                  to="/preview"
                  className="inline-flex min-h-11 items-center justify-center rounded-full border border-hairline bg-surface px-6 py-2.5 text-sm sm:text-base font-semibold text-ink transition-all duration-200 hover:-translate-y-px hover:bg-subtle"
                >
                  Lihat Tinjauan
                </Link>
              </div>
            </div>

            {/* Interactive dark stacked ledger cards (#0B1220 Night) */}
            <div
              data-surface="dark"
              className="lg:col-span-6 space-y-4 rounded-[22px] bg-night p-5 sm:p-6 text-on-night"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div
                  role="group"
                  aria-label="Pilih contoh kartu pemeriksaan"
                  className="inline-flex rounded-[10px] bg-white/10 p-1"
                >
                  <button
                    type="button"
                    aria-pressed={heroMode === 'selisih'}
                    onClick={() => setHeroMode('selisih')}
                    className={`min-h-11 rounded-[8px] px-3.5 py-1.5 text-sm font-semibold transition-colors duration-150 ${
                      heroMode === 'selisih'
                        ? 'bg-accent text-white'
                        : 'text-white/80 hover:text-white'
                    }`}
                  >
                    Selisih
                  </button>
                  <button
                    type="button"
                    aria-pressed={heroMode === 'cocok'}
                    onClick={() => setHeroMode('cocok')}
                    className={`min-h-11 rounded-[8px] px-3.5 py-1.5 text-sm font-semibold transition-colors duration-150 ${
                      heroMode === 'cocok'
                        ? 'bg-accent text-white'
                        : 'text-white/80 hover:text-white'
                    }`}
                  >
                    Cocok
                  </button>
                </div>

                <span className="rounded-[6px] bg-white/12 px-2.5 py-1 text-xs font-semibold text-white/85">
                  [DATA SINTETIS DEMO]
                </span>
              </div>

              {/* Stacked cards with smooth transform transition */}
              <div className="relative min-h-[248px] pt-2">
                {/* Back card: Cocok */}
                <article
                  aria-hidden={heroMode !== 'cocok'}
                  className={`rounded-[14px] border p-5 transition-all duration-[320ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    heroMode === 'cocok'
                      ? 'relative z-20 translate-y-0 scale-100 border-safe-border bg-surface text-ink opacity-100'
                      : 'pointer-events-none absolute inset-x-3 top-0 z-10 -translate-y-1 scale-[0.96] border-white/15 bg-white/10 text-white/60 opacity-70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-[6px] border border-safe-border bg-safe-bg px-2.5 py-1 text-xs font-semibold text-safe">
                      <CheckCircle2 className="size-4" strokeWidth={1.75} aria-hidden="true" />
                      Cocok Mutasi Bank
                    </span>
                    <span className="font-mono text-xs text-ink-muted">
                      TRF-2027-OK12
                    </span>
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-3 tabular-nums">
                    <div>
                      <p className="text-xs text-ink-muted">Klaim Struk</p>
                      <p className="mt-0.5 text-xl font-bold text-ink">
                        Rp 270.000
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-ink-muted">Mutasi Masuk</p>
                      <p className="mt-0.5 text-xl font-bold text-safe">
                        Rp 270.000
                      </p>
                    </div>
                  </div>
                  <p className="mt-4 border-t border-hairline pt-3 text-sm text-ink-muted">
                    6 box Kebuli Ayam (SABTU_PAGI) siap masuk daftar setuju batch.
                  </p>
                </article>

                {/* Front card: Selisih */}
                <article
                  aria-hidden={heroMode !== 'selisih'}
                  className={`rounded-[14px] border p-5 transition-all duration-[320ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    heroMode === 'selisih'
                      ? 'relative z-20 translate-y-0 scale-100 border-risk-border bg-surface text-ink opacity-100'
                      : 'pointer-events-none absolute inset-x-3 top-0 z-10 -translate-y-1 scale-[0.96] border-white/15 bg-white/10 text-white/60 opacity-70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-[6px] border border-risk-border bg-risk-bg px-2.5 py-1 text-xs font-semibold text-risk">
                      <AlertTriangle className="size-4" strokeWidth={1.75} aria-hidden="true" />
                      Perlu Verifikasi
                    </span>
                    <span className="font-mono text-xs text-ink-muted">
                      TRF-2027-FAKE01
                    </span>
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-3 tabular-nums">
                    <div>
                      <p className="text-xs text-ink-muted">Klaim Struk</p>
                      <p className="mt-0.5 text-xl font-bold text-ink">
                        Rp 350.000
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-ink-muted">Catatan Bank</p>
                      <p className="mt-0.5 text-xl font-bold text-risk">
                        Tidak ditemukan
                      </p>
                    </div>
                  </div>
                  <p className="mt-4 border-t border-hairline pt-3 text-sm text-ink-muted">
                    8 box ditahan 1-per-1 agar kuota pelanggan sah tetap aman.
                  </p>
                </article>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Alur Masalah (#masalah, latar #FFFFFF) */}
        <section
          id="masalah"
          ref={problemRef}
          data-visible={problemVisible}
          aria-labelledby="problem-heading"
          className="reveal-section border-y border-hairline bg-surface py-12 lg:py-16"
        >
          <div className="mx-auto max-w-6xl space-y-10 px-4 sm:px-6">
            <div className="max-w-2xl space-y-2">
              <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-ink">
                <span className="wayfarer-star size-3 bg-accent" aria-hidden="true" />
                <span className="text-accent">01</span>
                <span>Masalah</span>
              </p>
              <h2
                id="problem-heading"
                className="text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-ink"
              >
                Mengapa kuota pre-order sering bocor di jam sibuk.
              </h2>
              <p className="font-serif text-base text-ink-muted">
                Mencatat pesanan dari urutan chat tanpa mencocokkan mutasi bank
                membuat bukti transfer editan menghabiskan kapasitas dapur.
              </p>
            </div>

            {/* 3 horizontal nodes connected by animated SVG path */}
            <div className="relative">
              <svg
                aria-hidden="true"
                viewBox="0 0 900 32"
                className="pointer-events-none hidden md:block absolute top-11 left-0 w-full h-8"
                preserveAspectRatio="none"
              >
                <path
                  d="M 140 16 L 760 16"
                  fill="none"
                  stroke="var(--accent)"
                  strokeWidth="2"
                  strokeLinecap="round"
                  className="svg-draw-line"
                />
              </svg>

              <ol className="relative grid grid-cols-1 gap-4 md:grid-cols-3">
                {[
                  {
                    step: '01',
                    title: 'Struk Masuk',
                    desc: 'Puluhan foto bukti transfer datang bersamaan menjelang tutup PO.',
                    tone: 'border-hairline bg-canvas text-ink',
                  },
                  {
                    step: '02',
                    title: 'Kuota Terpotong',
                    desc: 'Struk tidak cocok terlanjur dicatat sebagai pesanan masuk.',
                    tone: 'border-wait-border bg-wait-bg text-wait',
                  },
                  {
                    step: '03',
                    title: 'Slot Pelanggan Asli Hilang',
                    desc: 'Bahan terlanjur dimasak sementara pembeli sah ditolak.',
                    tone: 'border-risk-border bg-risk-bg text-risk',
                  },
                ].map((node) => (
                  <li
                    key={node.step}
                    className="rounded-[14px] border border-hairline bg-surface p-5 space-y-2.5"
                  >
                    <span
                      className={`inline-flex items-center rounded-[6px] border px-2.5 py-0.5 font-mono text-xs font-semibold ${node.tone}`}
                    >
                      Tahap {node.step}
                    </span>
                    <h3 className="text-lg font-semibold text-ink">
                      {node.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-ink-muted">
                      {node.desc}
                    </p>
                  </li>
                ))}
              </ol>
            </div>

            {/* 3 verified factual PRD references */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {FIELD_EVIDENCE.map((item) => (
                <article
                  key={item.source}
                  className="rounded-[14px] border border-hairline bg-canvas p-5 space-y-2"
                >
                  <p className="text-xs font-semibold text-ink-muted">
                    {item.source}
                  </p>
                  <p className="font-display text-xl font-bold tabular-nums text-risk">
                    {item.metric}
                  </p>
                  <p className="text-sm leading-relaxed text-ink-muted">
                    {item.detail}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 3. Workbench Skenario Interaktif (#cara-kerja, latar #F7F7F5) */}
        <section
          id="cara-kerja"
          ref={workbenchRef}
          data-visible={workbenchVisible}
          aria-labelledby="workbench-heading"
          className="reveal-section bg-canvas py-12 lg:py-16"
        >
          <div className="mx-auto max-w-6xl space-y-6 px-4 sm:px-6">
            <div className="max-w-2xl space-y-2">
              <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-ink">
                <span className="wayfarer-star size-3 bg-accent" aria-hidden="true" />
                <span className="text-accent">02</span>
                <span>Cara Kerja</span>
              </p>
              <h2
                id="workbench-heading"
                className="text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-ink"
              >
                Lihat cara Ledgino menyaring tiga skenario nyata.
              </h2>
              <p className="font-serif text-base text-ink-muted">
                Pilih tab skenario untuk melihat perubahan sisa kuota, hasil
                pencocokan bank, dan keputusan yang disiapkan untuk pemilik.
              </p>
            </div>

            <ScenarioSimulator />
          </div>
        </section>

        {/* 4. Gerbang Keputusan (#alur-verifikasi, latar #FFFFFF) */}
        <section
          id="alur-verifikasi"
          ref={gateRef}
          data-visible={gateVisible}
          aria-labelledby="gate-heading"
          className="reveal-section border-t border-hairline bg-surface py-12 lg:py-16"
        >
          <div className="mx-auto max-w-6xl space-y-8 px-4 sm:px-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="max-w-2xl space-y-2">
                <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-ink">
                  <span className="wayfarer-star size-3 bg-accent" aria-hidden="true" />
                  <span className="text-accent">03</span>
                  <span>Alur Verifikasi</span>
                </p>
                <h2
                  id="gate-heading"
                  className="text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-ink"
                >
                  Keputusan akhir selalu berada di tangan pemilik.
                </h2>
                <p className="font-serif text-base text-ink-muted">
                  Aksi berisiko dipisahkan secara jelas agar Anda dapat meninjau
                  selisih satu per satu dan menyetujui pesanan valid secara cepat.
                </p>
              </div>

              {/* Small impact toggle showing direct effect on remaining quota */}
              <div
                role="group"
                aria-label="Simulasi dampak gerbang risiko terhadap sisa kuota"
                className="inline-flex items-center gap-1 rounded-[10px] border border-hairline bg-canvas p-1"
              >
                <button
                  type="button"
                  aria-pressed={holdRiskEnabled}
                  onClick={() => setHoldRiskEnabled(true)}
                  className={`min-h-11 rounded-[8px] px-3 py-1.5 text-xs font-semibold transition-colors ${
                    holdRiskEnabled
                      ? 'bg-accent text-white'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  Tahan 8 Box Bermasalah
                </button>
                <button
                  type="button"
                  aria-pressed={!holdRiskEnabled}
                  onClick={() => setHoldRiskEnabled(false)}
                  className={`min-h-11 rounded-[8px] px-3 py-1.5 text-xs font-semibold transition-colors ${
                    !holdRiskEnabled
                      ? 'bg-risk text-white'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  Tanpa Gerbang Risiko
                </button>
              </div>
            </div>

            {/* Live quota impact strip */}
            <div className="rounded-[14px] border border-hairline bg-canvas p-5 space-y-3 tabular-nums">
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span className="font-semibold text-ink">
                  Dampak ke Kuota Kloter Pagi ({totalQuota} box)
                </span>
                <span className="font-semibold text-ink">
                  Pelanggan Sah:{' '}
                  <AnimatedCounter
                    value={validAllocated}
                    className="text-safe"
                  />{' '}
                  box · Terbuang:{' '}
                  <AnimatedCounter value={wastedQuota} className="text-risk" />{' '}
                  box · Sisa:{' '}
                  <AnimatedCounter value={remainingQuota} /> box
                </span>
              </div>
              <div className="flex h-3 w-full overflow-hidden rounded-full bg-subtle">
                <div
                  className="h-full bg-safe transition-[width] duration-[400ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
                  style={{ width: `${(validAllocated / totalQuota) * 100}%` }}
                />
                <div
                  className="h-full bg-risk transition-[width] duration-[400ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
                  style={{ width: `${(wastedQuota / totalQuota) * 100}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <article className="rounded-[14px] border border-risk-border bg-risk-bg p-6 space-y-3">
                <span className="inline-flex items-center gap-1.5 rounded-[6px] bg-risk px-2.5 py-1 text-xs font-semibold text-white">
                  <FileWarning className="size-4" strokeWidth={1.75} aria-hidden="true" />
                  Risiko Tinggi · Wajib 1-per-1
                </span>
                <h3 className="text-lg font-semibold text-ink">
                  Penahanan Verifikasi &amp; Bundel PDF IASC
                </h3>
                <p className="text-sm leading-relaxed text-ink-muted">
                  Menampilkan perbandingan berdampingan antara klaim struk dan
                  catatan bank tanpa tombol setuju massal dan tanpa vonis
                  otomatis.
                </p>
              </article>

              <article className="rounded-[14px] border border-hairline bg-surface p-6 space-y-3">
                <span className="inline-flex items-center gap-1.5 rounded-[6px] border border-safe-border bg-safe-bg px-2.5 py-1 text-xs font-semibold text-safe">
                  <ShieldCheck className="size-4" strokeWidth={1.75} aria-hidden="true" />
                  Risiko Sedang · Persetujuan Batch
                </span>
                <h3 className="text-lg font-semibold text-ink">
                  Alokasi Valid &amp; Koreksi Porsi Dapur
                </h3>
                <p className="text-sm leading-relaxed text-ink-muted">
                  Pemilik dapat mengubah jumlah box dengan kontrol tambah/kurang,
                  menambah catatan dapur, dan menyetujui beberapa pesanan sah
                  sekaligus.
                </p>
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent">
                  <SlidersHorizontal className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                  Terkunci aman dengan transaksi basis data SQLx FOR UPDATE
                </p>
              </article>
            </div>
          </div>
        </section>
      </main>

      {/* 5. Footer Ringkas Gelap (#0B1220 Night) */}
      <footer
        data-surface="dark"
        className="bg-night text-on-night"
      >
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6 px-4 py-8 sm:px-6">
          <div className="space-y-1.5">
            <BrandMark tone="dark" size="sm" />
            <p className="text-xs text-white/75">
              [DATA SINTETIS DEMO] · Tech League 2026 · Buku Kas Rekonsiliasi PO Kuliner
            </p>
          </div>

          <nav
            aria-label="Navigasi Footer"
            className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-medium text-white/85"
          >
            <a href="#masalah" className="min-h-11 inline-flex items-center hover:text-white">
              Masalah
            </a>
            <a href="#cara-kerja" className="min-h-11 inline-flex items-center hover:text-white">
              Cara Kerja
            </a>
            <a href="#alur-verifikasi" className="min-h-11 inline-flex items-center hover:text-white">
              Alur Verifikasi
            </a>
            <Link to="/preview" className="min-h-11 inline-flex items-center hover:text-white">
              Tinjauan
            </Link>
            <Link to="/login" className="min-h-11 inline-flex items-center text-accent-soft hover:text-white">
              Masuk Demo
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  )
}
