import { useRef, useState } from 'react'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useSectionReveal } from '../../hooks/useSectionReveal'
import { DecryptedText } from '../ui/text-animations/DecryptedText'
import { VariableProximity } from '../ui/text-animations/VariableProximity'
import { ClosingIsometricGrid } from './ClosingIsometricGrid'
import type { ClosingDemoTile } from './ClosingIsometricGrid'
import { SectionBadge } from './shared/SectionBadge'

// 4 cohesive pastel-to-vivid tile palettes inside the dark tray (painter's order u + v ascending)
const MINT = {
  top: '#a7f3d0',
  left: '#34d399',
  right: '#10b981',
  activeTop: '#22c55e',
  activeLeft: '#15803d',
  activeRight: '#166534',
  ink: '#064e3b',
  activeInk: '#ffffff',
}

const AMBER = {
  top: '#fde68a',
  left: '#fbbf24',
  right: '#d97706',
  activeTop: '#f59e0b',
  activeLeft: '#b45309',
  activeRight: '#92400e',
  ink: '#451a03',
  activeInk: '#ffffff',
}

const CORAL = {
  top: '#fecaca',
  left: '#f87171',
  right: '#dc2626',
  activeTop: '#dc2626',
  activeLeft: '#991b1b',
  activeRight: '#7f1d1d',
  ink: '#450a0a',
  activeInk: '#ffffff',
}

const ICE = {
  top: '#e0f2fe',
  left: '#7dd3fc',
  right: '#0284c7',
  activeTop: '#ffffff',
  activeLeft: '#94a3b8',
  activeRight: '#64748b',
  ink: '#082f49',
  activeInk: '#0f172a',
}

const CLOSING_DEMO_TILES: readonly ClosingDemoTile[] = [
  // u + v = 0
  {
    id: 'mutasi-01',
    u: 0,
    v: 0,
    label: 'MUTASI',
    sub: '07:56',
    category: 'Mutasi bank',
    meta: 'SABTU_PAGI · 07:56',
    summary:
      'Agen menarik mutasi kredit rekening usaha sebagai satu-satunya acuan uang masuk.',
    tone: 'safe',
    ...MINT,
  },
  // u + v = 1
  {
    id: 'geser-02',
    u: 1,
    v: 0,
    label: 'GESER',
    sub: 'SORE',
    category: 'Kuota penuh',
    meta: 'MINGGU_PAGI · +5 BOX',
    summary:
      'Saat kloter pagi 15/15 penuh, 5 box pembeli sah disiapkan geser ke kloter sore.',
    tone: 'wait',
    ...AMBER,
  },
  {
    id: 'struk-03',
    u: 0,
    v: 1,
    label: 'STRUK',
    sub: '07:59',
    category: 'Struk masuk',
    meta: 'SABTU_PAGI · IBU RATNA',
    summary:
      'Foto bukti transfer Rp 270.000 terbaca otomatis beserta jumlah 6 box pesanan.',
    tone: 'info',
    ...ICE,
  },
  // u + v = 2
  {
    id: 'kuota-04',
    u: 2,
    v: 0,
    label: 'KUOTA',
    sub: '17/18',
    category: 'Kuota aman',
    meta: 'KLOTER PAGI · 18 BOX',
    summary:
      '17 box pembeli sah terlindungi penuh, 0 box bocor ke pesanan fiktif, sisa 1 box utuh.',
    tone: 'safe',
    ...MINT,
  },
  {
    id: 'cocok-05',
    u: 1,
    v: 1,
    label: 'COCOK',
    sub: '6 BOX',
    category: 'Mutasi cocok',
    meta: 'PAK HENDRA · RP 270RB',
    summary:
      'Nominal foto struk cocok dengan kredit bank dan langsung masuk daftar siap setujui.',
    tone: 'safe',
    ...MINT,
  },
  {
    id: 'cek-06',
    u: 0,
    v: 2,
    label: 'CEK',
    sub: 'BANK',
    category: 'Verifikasi bank',
    meta: 'OTOMATIS · < 3 DETIK',
    summary:
      'Setiap foto struk dari chat dibandingkan ke mutasi rekening sebelum menyentuh kuota.',
    tone: 'info',
    ...ICE,
  },
  // u + v = 3 (includes focal left-edge vivid tile index 9!)
  {
    id: 'ganda-07',
    u: 3,
    v: 0,
    label: 'GANDA',
    sub: 'REF 8841',
    category: 'Klaim ganda',
    meta: 'REF-8841 · 2 PENGIRIM',
    summary:
      'Foto bukti transfer yang dikirim ulang langsung ditolak karena mutasi sudah terkunci.',
    tone: 'wait',
    ...AMBER,
  },
  {
    id: 'sore-08',
    u: 2,
    v: 1,
    label: 'KLOTER',
    sub: '5/12',
    category: 'Kloter sore',
    meta: 'MINGGU_SORE · TERSEDIA',
    summary:
      'Draf alokasi pindah kloter disiapkan agen lengkap dengan pesan konfirmasi pembeli.',
    tone: 'wait',
    ...AMBER,
  },
  {
    id: 'sah-09',
    u: 1,
    v: 2,
    label: 'SAH',
    sub: '5 BOX',
    category: 'Pesanan sah',
    meta: 'MBAK NADIA · RP 225RB',
    summary:
      'Pembeli sah yang sudah transfer tetap mendapat slot tanpa tergeser pesanan fiktif.',
    tone: 'safe',
    ...MINT,
  },
  {
    id: 'selisih-10',
    u: 0,
    v: 3,
    label: 'SELISIH',
    sub: 'RP 0',
    category: 'Struk editan',
    meta: 'WAJIB 1-PER-1 · 8 BOX',
    summary:
      'Struk editan Rp 350.000 tanpa mutasi masuk langsung ditahan sebelum memotong kuota dapur.',
    tone: 'risk',
    ...CORAL,
  },
  // u + v = 4
  {
    id: 'draf-11',
    u: 3,
    v: 1,
    label: 'BALAS',
    sub: 'DRAF',
    category: 'Draf balasan',
    meta: 'SIAP KIRIM CHAT',
    summary:
      'Agen menyiapkan draf konfirmasi sopan untuk pesanan yang perlu dicek ulang.',
    tone: 'wait',
    ...AMBER,
  },
  {
    id: 'tahan-12',
    u: 2,
    v: 2,
    label: 'TAHAN',
    sub: '1×1',
    category: 'Karantina selisih',
    meta: 'TANPA SETUJU MASSAL',
    summary:
      'Pesanan bermasalah tidak pernah bisa disetujui massal dan wajib diperiksa 1-per-1.',
    tone: 'risk',
    ...CORAL,
  },
  {
    id: 'bukti-13',
    u: 1,
    v: 3,
    label: 'BUKTI',
    sub: 'PDF',
    category: 'Berkas bukti',
    meta: 'BUNDEL LAPORAN IASC',
    summary:
      'Perbandingan foto struk dan catatan mutasi dirangkum rapi menjadi berkas bukti PDF.',
    tone: 'safe',
    ...MINT,
  },
  // u + v = 5
  {
    id: 'kunci-14',
    u: 3,
    v: 2,
    label: 'KUNCI',
    sub: 'AMAN',
    category: 'Kunci kuota',
    meta: 'SETUJUI SEKALIGUS',
    summary:
      'Pesanan yang mutasinya cocok dapat dikoreksi porsinya lalu dikunci ke antrean masak.',
    tone: 'safe',
    ...MINT,
  },
  {
    id: 'rekap-15',
    u: 2,
    v: 3,
    label: 'REKAP',
    sub: 'DAPUR',
    category: 'Rekap dapur',
    meta: 'KLOTER PAGI · SIAP MASAK',
    summary:
      'Daftar produksi dapur hanya memuat pesanan sah yang sudah disetujui pemilik.',
    tone: 'info',
    ...ICE,
  },
  // u + v = 6
  {
    id: 'pemilik-16',
    u: 3,
    v: 3,
    label: 'PEMILIK',
    sub: 'PUTUS',
    category: 'Kendali akhir',
    meta: 'KEPUTUSAN PEMILIK',
    summary:
      'Agen bekerja di belakang menyiapkan usulan; keputusan akhir selalu di tangan pemilik.',
    tone: 'wait',
    ...AMBER,
  },
]

const TONE_TEXT: Record<ClosingDemoTile['tone'], string> = {
  safe: 'text-safe',
  risk: 'text-risk',
  wait: 'text-wait',
  info: 'text-info',
}

export function ClosingCtaSection() {
  // Default to left-edge focal tile (index 9: "SELISIH · RP 0") matching aifordevs.org highlight placement
  const [activeIndex, setActiveIndex] = useState(9)
  const sectionRef = useRef<HTMLElement | null>(null)
  const activeTile = CLOSING_DEMO_TILES[activeIndex]

  useSectionReveal(sectionRef, { start: 'top 76%', stagger: 0.12 })

  return (
    <section
      id="coba-sekarang"
      ref={sectionRef}
      aria-labelledby="closing-cta-heading"
      className="border-t border-ink/15 bg-[#38bdf8] py-16 text-ink lg:py-20"
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        {/* Main CTA + 4x4 Black-Tray Isometric Matrix */}
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center lg:gap-8">
          {/* Left: Editorial headline with architectural rules + CTA + white preview strip */}
          <div className="space-y-6 lg:col-span-5">
            <div className="space-y-4">
              <div data-reveal>
                <SectionBadge label="Coba Sekarang" />
              </div>

              <h2
                id="closing-cta-heading"
                className="font-display text-[clamp(2rem,3.9vw,3.4rem)] font-medium leading-[1.12] tracking-[-0.032em] text-ink"
              >
                <span className="block overflow-hidden">
                  <span
                    data-reveal-line
                    className="inline-block border-b border-ink/25 pb-1"
                  >
                    <VariableProximity
                      label="Uji setiap kloter PO"
                      containerRef={sectionRef}
                      fromWeight={480}
                      toWeight={800}
                      radius={140}
                    />
                  </span>
                </span>
                <span className="block overflow-hidden">
                  <span
                    data-reveal-line
                    className="inline-block border-b border-ink/25 pb-1"
                  >
                    <VariableProximity
                      label="di buku kas demo."
                      containerRef={sectionRef}
                      fromWeight={480}
                      toWeight={800}
                      radius={140}
                    />
                  </span>
                </span>
              </h2>

              <p
                data-reveal
                className="max-w-[50ch] text-base leading-relaxed text-ink/85"
              >
                Akun demo sudah memuat skenario struk editan, kuota penuh, dan
                klaim ganda. Tanpa daftar, langsung pakai.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                to="/login"
                data-reveal
                className="hero-cta-primary inline-flex min-h-11 items-center gap-2 bg-ink px-5 py-2.5 text-sm font-medium text-white transition-colors"
              >
                <span className="relative z-10">Daftar Sekarang</span>
              </Link>

              <a
                href="#cara-kerja"
                data-reveal
                className="group inline-flex min-h-11 items-center gap-2 bg-surface px-5 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-canvas"
              >
                <span>Lihat Cara Kerja</span>
                <ArrowRight
                  className="size-4 text-ink-muted transition-transform duration-300 group-hover:translate-x-0.5 group-hover:text-ink"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </a>
            </div>

            {/* White interactive preview strip synced to the 16 isometric tiles */}
            <Link
              to="/login"
              data-reveal
              aria-live="polite"
              className="group block bg-surface p-4 shadow-[0_6px_20px_rgba(15,23,42,0.08)] transition-colors hover:bg-canvas sm:p-5"
            >
              <div className="flex items-center justify-between gap-3 text-xs tabular-nums">
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span
                    className={`font-semibold ${TONE_TEXT[activeTile.tone]}`}
                  >
                    {activeTile.category}
                  </span>
                  <span aria-hidden="true" className="text-ink/25">
                    ·
                  </span>
                  <span className="font-medium text-ink-muted">
                    <DecryptedText
                      text={activeTile.meta}
                      trigger="change"
                      durationMs={620}
                    />
                  </span>
                </p>

                <ArrowUpRight
                  className="size-4 shrink-0 text-ink-muted transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-ink"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </div>

              <p className="mt-2 min-h-[2.75rem] line-clamp-2 text-sm font-medium leading-snug text-ink sm:text-[15px]">
                {activeTile.summary}
              </p>
            </Link>
          </div>

          {/* Right / Bottom: 4x4 Black-Tray Isometric Matrix */}
          <div className="lg:col-span-7">
            <ClosingIsometricGrid
              tiles={CLOSING_DEMO_TILES}
              activeIndex={activeIndex}
              onSelect={setActiveIndex}
            />
          </div>
        </div>
      </div>
    </section>
  )
}
