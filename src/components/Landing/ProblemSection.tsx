import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

interface ProblemLayer {
  id: string
  num: string
  shortLabel: string
  title: string
  summary: string
  panelBg: string
  panelFg: string
  panelMuted: string
  panelDivider: string
  isDarkPanel: boolean
  activeDot: string
  slab: {
    topActive: [string, string]
    leftActive: [string, string]
    rightActive: [string, string]
    topIdle: [string, string]
    leftIdle: string
    rightIdle: string
  }
  demoHeaderLeft: string
  demoHeaderRight: string
  chips: Array<{ label: string; value: string }>
  measureLabel: string
  measureText: string
}

const PROBLEM_LAYERS: ProblemLayer[] = [
  {
    id: 'struk-masuk',
    num: '01',
    shortLabel: 'Struk Masuk',
    title: 'Struk Masuk',
    summary:
      'Puluhan foto bukti transfer datang bersamaan di chat menjelang tutup PO tanpa sempat dicocokkan satu per satu.',
    panelBg: '#bae6fd',
    panelFg: '#0b1220',
    panelMuted: '#1e3a5f',
    panelDivider: 'rgba(11, 18, 32, 0.2)',
    isDarkPanel: false,
    activeDot: '#38bdf8',
    slab: {
      topActive: ['#67d1fb', '#1fa2e0'],
      leftActive: ['#0b76b4', '#054c78'],
      rightActive: ['#075585', '#033556'],
      topIdle: ['#eef8ff', '#d6eefe'],
      leftIdle: '#bae6fd',
      rightIdle: '#8fd5fb',
    },
    demoHeaderLeft: 'ANTREAN CHAT · 07:56-08:05',
    demoHeaderRight: '4 FOTO MASUK',
    chips: [
      { label: 'Foto tanpa cek mutasi', value: '04' },
      { label: 'Tangkapan layar editan', value: '01' },
    ],
    measureLabel: 'TITIK RAWAN TAHAP INI',
    measureText: 'Nominal hanya dibaca dari gambar chat, bukan dari kredit bank.',
  },
  {
    id: 'kuota-terpotong',
    num: '02',
    shortLabel: 'Kuota Terpotong',
    title: 'Kuota Terpotong',
    summary:
      'Satu bukti transfer editan tanpa mutasi masuk terlanjur dicatat sebagai pesanan sah dan langsung memakan 8 box.',
    panelBg: '#fde077',
    panelFg: '#0f172a',
    panelMuted: '#5c3c00',
    panelDivider: 'rgba(15, 23, 42, 0.22)',
    isDarkPanel: false,
    activeDot: '#f59e0b',
    slab: {
      topActive: ['#fde282', '#f0b62a'],
      leftActive: ['#de870e', '#a95b05'],
      rightActive: ['#a35607', '#713803'],
      topIdle: ['#fffbeb', '#fef0be'],
      leftIdle: '#fde68a',
      rightIdle: '#fcd34d',
    },
    demoHeaderLeft: 'KUOTA KLOTER · SABTU_PAGI',
    demoHeaderRight: '8 / 18 BOX BOCOR',
    chips: [
      { label: 'Klaim tanpa mutasi', value: 'Rp 350rb' },
      { label: 'Jatah dapur terpotong', value: '08 box' },
    ],
    measureLabel: 'TITIK RAWAN TAHAP INI',
    measureText: 'Stok dapur berkurang sebelum uang benar-benar masuk rekening.',
  },
  {
    id: 'slot-hilang',
    num: '03',
    shortLabel: 'Slot Hilang',
    title: 'Slot Pelanggan Asli Hilang',
    summary:
      'Bahan segar terlanjur dimasak untuk pesanan fiktif sementara pembeli sah yang sudah transfer terpaksa ditolak.',
    panelBg: '#0b1220',
    panelFg: '#f8fafc',
    panelMuted: '#cbd5e1',
    panelDivider: 'rgba(248, 250, 252, 0.18)',
    isDarkPanel: true,
    activeDot: '#f87171',
    slab: {
      topActive: ['#f87171', '#dc2626'],
      leftActive: ['#b91c1c', '#7f1d1d'],
      rightActive: ['#991b1b', '#5f1313'],
      topIdle: ['#fff1f2', '#ffe0e2'],
      leftIdle: '#fecaca',
      rightIdle: '#fca5a5',
    },
    demoHeaderLeft: 'DAMPAK AKHIR · KERUGIAN GANDA',
    demoHeaderRight: '5 BOX SAH DITOLAK',
    chips: [
      { label: 'Bahan fiktif terlanjur masak', value: '08 box' },
      { label: 'Pembeli sah tertolak', value: '05 box' },
    ],
    measureLabel: 'TITIK RAWAN TAHAP INI',
    measureText: 'Biaya bahan hangus sekaligus omzet pelanggan asli melayang.',
  },
] as const

const FIELD_EVIDENCE = [
  {
    source: 'OJK & IASC',
    meta: 'iasc.ojk.go.id · Skala Nasional',
    metric: '~800 ribu laporan',
    subMetric: 'Kerugian > Rp 9,1 triliun',
    detail:
      'Laporan penipuan transaksi keuangan di Indonesia mendekati 800.000 kasus dengan nilai kerugian melampaui Rp9,1 triliun.',
  },
  {
    source: 'Bank Indonesia & ASPI',
    meta: 'Imbauan Resmi · 2024-2025',
    metric: 'Peringatan resmi',
    subMetric: 'Modus struk transfer editan',
    detail:
      'Imbauan kewaspadaan terhadap tangkapan layar bukti transfer editan yang menyasar pedagang kuliner saat antrean padat.',
  },
  {
    source: 'Kasus PO Kuliner UMKM',
    meta: 'Observasi Lapangan · 2024-2025',
    metric: 'Kerugian ganda',
    subMetric: 'Bahan hangus + kuota habis',
    detail:
      'Bahan segar terlanjur dimasak untuk pesanan fiktif sekaligus menutup slot kuota pelanggan asli yang sudah transfer.',
  },
] as const

// Isometric diamond slab geometry (desktop viewBox 0 0 560 440; compact viewBox 228 18 312 408)
const SLAB_CX = 376
const SLAB_YS = [104, 214, 324] as const
const SLAB_RX = 136
const SLAB_RY = 76
const SLAB_THICK = 16

function diamondPts(cx: number, cy: number, rx: number, ry: number) {
  return `${cx},${cy - ry} ${cx + rx},${cy} ${cx},${cy + ry} ${cx - rx},${cy}`
}

// Local 30° isometric projection relative to a slab center (safe interior: u, v in [-4.3, 4.3])
function sIso(
  cx: number,
  cy: number,
  u: number,
  v: number,
  z = 0,
): [number, number] {
  return [
    Math.round((cx + (u - v) * 15.4) * 10) / 10,
    Math.round((cy + (u + v) * 8.5 - z * 13.5) * 10) / 10,
  ]
}

function pts(coords: Array<[number, number]>) {
  return coords.map(([x, y]) => `${x},${y}`).join(' ')
}

function boxFaces(
  cx: number,
  cy: number,
  u0: number,
  u1: number,
  v0: number,
  v1: number,
  z0: number,
  z1: number,
) {
  const t0 = sIso(cx, cy, u0, v0, z1)
  const t1 = sIso(cx, cy, u1, v0, z1)
  const t2 = sIso(cx, cy, u1, v1, z1)
  const t3 = sIso(cx, cy, u0, v1, z1)
  const b1 = sIso(cx, cy, u1, v0, z0)
  const b2 = sIso(cx, cy, u1, v1, z0)
  const b3 = sIso(cx, cy, u0, v1, z0)
  return {
    top: pts([t0, t1, t2, t3]),
    left: pts([t3, t2, b2, b3]),
    right: pts([t2, t1, b1, b2]),
    ridge: pts([t3, t2, t1]),
  }
}

// Generates a realistic serrated-edge thermal paper receipt polygon in exact isometric plane
function serratedReceiptPts(
  cx: number,
  cy: number,
  u0: number,
  u1: number,
  v0: number,
  v1: number,
  z: number,
  teeth = 6,
) {
  const out: Array<[number, number]> = []
  const step = (u1 - u0) / teeth
  // Top serrated edge (v0)
  for (let i = 0; i < teeth; i++) {
    out.push(sIso(cx, cy, u0 + i * step, v0, z))
    out.push(sIso(cx, cy, u0 + (i + 0.5) * step, v0 + 0.14, z))
  }
  out.push(sIso(cx, cy, u1, v0, z))
  // Bottom serrated edge (v1, going right -> left)
  for (let i = teeth; i > 0; i--) {
    out.push(sIso(cx, cy, u0 + i * step, v1, z))
    out.push(sIso(cx, cy, u0 + (i - 0.5) * step, v1 - 0.14, z))
  }
  out.push(sIso(cx, cy, u0, v1, z))
  return pts(out)
}

function LayerDetailCard({
  layer,
  idx,
  activeIdx,
  progressBarRef,
  stacked = false,
}: {
  layer: ProblemLayer
  idx: number
  activeIdx: number
  progressBarRef?: React.RefObject<HTMLDivElement | null>
  stacked?: boolean
}) {
  return (
    <article
      aria-live={stacked ? undefined : 'polite'}
      style={{
        backgroundColor: layer.panelBg,
        color: layer.panelFg,
      }}
      className="relative flex flex-col justify-between overflow-hidden border border-hairline transition-colors duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] lg:min-h-[430px]"
    >
      {/* Top 2px progress bar (scrubbed on desktop, full on stacked mobile card) */}
      <div
        aria-hidden="true"
        className="h-[2px] w-full"
        style={{ backgroundColor: layer.panelDivider }}
      >
        <div
          ref={progressBarRef}
          className="h-full w-full origin-left"
          style={{
            backgroundColor: layer.isDarkPanel ? '#f87171' : '#0b1220',
            transform: stacked ? 'scaleX(1)' : 'scaleX(0.05)',
          }}
        />
      </div>

      <div
        key={stacked ? undefined : `panel-${layer.id}`}
        className={`${stacked ? '' : 'animate-tab-swap '}flex flex-1 flex-col justify-between gap-4 p-4 sm:gap-5 sm:p-7`}
      >
        {/* Layer head + scroll step progress indicator */}
        <div className="space-y-1.5 sm:space-y-2">
          <div className="flex items-center justify-between gap-2">
            <p
              className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] tabular-nums"
              style={{ color: layer.panelMuted }}
            >
              TAHAP {layer.num} DARI 03
            </p>

            <div
              aria-hidden="true"
              className="inline-flex items-center gap-2 font-mono text-[10px] font-medium uppercase tracking-[0.1em]"
              style={{ color: layer.panelMuted }}
            >
              <span>GULIR LAPIS</span>
              <span className="inline-flex items-center gap-1">
                {PROBLEM_LAYERS.map((step, i) => {
                  const isCurrent = (stacked ? idx : activeIdx) === i
                  return (
                    <span
                      key={step.id}
                      className="h-1.5 transition-all duration-300"
                      style={{
                        width: isCurrent ? '16px' : '6px',
                        backgroundColor: isCurrent
                          ? layer.isDarkPanel
                            ? '#f87171'
                            : '#0b1220'
                          : layer.panelDivider,
                      }}
                    />
                  )
                })}
              </span>
            </div>
          </div>

          <h3 className="font-display text-xl font-medium tracking-[-0.025em] sm:text-[2rem]">
            {layer.title}
          </h3>

          <p
            className="max-w-[54ch] text-xs leading-relaxed sm:text-base"
            style={{ color: layer.panelMuted }}
          >
            {layer.summary}
          </p>
        </div>

        {/* Dark #0b1220 Telemetry Strip */}
        <figure className="border border-white/10 bg-[#0b1220] p-4 font-mono text-xs text-white sm:p-5">
          <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5 text-[10px] uppercase tracking-[0.1em] text-white/60 tabular-nums">
            <span>{layer.demoHeaderLeft}</span>
            <span style={{ color: layer.activeDot }}>
              {layer.demoHeaderRight}
            </span>
          </div>

          {idx === 0 && (
            <div className="space-y-2 text-[11px] tabular-nums">
              <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 bg-[#38bdf8] px-3 py-2 font-semibold text-[#0b1220]">
                <span>07:56 · Budi S. (8 box)</span>
                <span>Rp 350.000 · TANPA CEK BANK</span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 px-3 py-1.5 text-white/80">
                <span>07:59 · Ibu Ratna (6 box)</span>
                <span>Rp 270.000 · FOTO MASUK</span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 px-3 py-1.5 text-white/80">
                <span>08:02 · Pak Hendra (4 box)</span>
                <span>Rp 180.000 · FOTO MASUK</span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 px-3 py-1.5 text-white/60">
                <span>08:05 · Mbak Nadia (5 box)</span>
                <span>Rp 225.000 · ANTREAN</span>
              </div>
            </div>
          )}

          {idx === 1 && (
            <div className="space-y-3 text-[11px] tabular-nums">
              <div className="flex flex-wrap items-center justify-between gap-2 text-white/85">
                <span>TERPOTONG STRUK EDITAN</span>
                <span className="font-semibold text-[#fbbf24]">
                  8 BOX · MUTASI RP 0
                </span>
              </div>
              <div
                aria-hidden="true"
                className="grid grid-cols-9 gap-1 sm:grid-cols-18"
              >
                {Array.from({ length: 18 }).map((_, i) => (
                  <div
                    key={i}
                    className={`h-4 ${
                      i < 8
                        ? 'bg-[#ef4444]'
                        : i < 14
                          ? 'bg-[#38bdf8]'
                          : 'bg-white/15'
                    }`}
                  />
                ))}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-white/60">
                <span>8 BOCOR · 6 SAH TERCATAT</span>
                <span>SISA 4 BOX</span>
              </div>
            </div>
          )}

          {idx === 2 && (
            <div className="space-y-2.5 text-[11px] tabular-nums">
              <div className="flex flex-wrap items-center justify-between gap-2 border border-[#ef4444]/40 bg-[#ef4444]/15 px-3 py-2 text-[#fecaca]">
                <span>FIKTIF TERLANJUR MASAK</span>
                <span className="font-semibold">8 BOX · RUGI BAHAN</span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 text-white/80">
                <span>PEMBELI SAH TERPENUHI</span>
                <span>10 BOX</span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 border border-white/15 bg-white/5 px-3 py-2 text-white">
                <span>Mbak Nadia · Rp 225.000 LUNAS</span>
                <span className="font-semibold text-[#f87171]">
                  5 BOX DITOLAK
                </span>
              </div>
            </div>
          )}
        </figure>

        {/* White crisp summary chips */}
        <div className="flex flex-wrap gap-2">
          {layer.chips.map((chip) => (
            <span
              key={chip.label}
              className="inline-flex items-center gap-2 bg-surface px-3 py-1.5 text-xs font-medium text-ink"
            >
              <span>{chip.label}</span>
              <span className="font-mono text-[10px] font-semibold text-ink-muted tabular-nums">
                {chip.value}
              </span>
            </span>
          ))}
        </div>

        {/* Footer measure strip + jump to simulator */}
        <div
          className="flex flex-wrap items-center justify-between gap-3 pt-3.5"
          style={{ borderTop: `1px solid ${layer.panelDivider}` }}
        >
          <div className="space-y-1">
            <p
              className="font-mono text-[10px] font-semibold uppercase tracking-[0.1em]"
              style={{ color: layer.panelMuted }}
            >
              {layer.measureLabel}
            </p>
            <p className="text-xs font-medium sm:text-sm">
              {layer.measureText}
            </p>
          </div>

          <a
            href="#cara-kerja"
            className="inline-flex min-h-9 shrink-0 items-center gap-2 bg-surface px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-subtle"
          >
            <span>Lihat cara Ledgino</span>
            <ArrowRight
              className="size-3.5"
              strokeWidth={2}
              aria-hidden="true"
            />
          </a>
        </div>
      </div>
    </article>
  )
}

export function ProblemSection() {
  const [activeIdx, setActiveIdx] = useState(0)
  const [isCompact, setIsCompact] = useState(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(max-width: 1023px)').matches,
  )

  const sectionRef = useRef<HTMLElement | null>(null)
  const stageRef = useRef<HTMLDivElement | null>(null)
  const explorerRef = useRef<HTMLDivElement | null>(null)
  const progressBarRef = useRef<HTMLDivElement | null>(null)
  const mobileCardRefs = useRef<Array<HTMLDivElement | null>>([])
  const evidenceRef = useRef<HTMLDivElement | null>(null)
  const activeIdxRef = useRef(0)

  useEffect(() => {
    const mqCompact = window.matchMedia('(max-width: 1023px)')
    const onCompact = (e: MediaQueryListEvent) => setIsCompact(e.matches)
    mqCompact.addEventListener('change', onCompact)
    return () => {
      mqCompact.removeEventListener('change', onCompact)
    }
  }, [])

  // GSAP ScrollTrigger: desktop pins stage & scrubs 01->02->03; mobile sticks visual above 3 full scrollable cards
  useLayoutEffect(() => {
    const section = sectionRef.current
    const stage = stageRef.current
    const explorer = explorerRef.current
    if (!section || !stage || !explorer) return

    let mounted = true
    const mm = gsap.matchMedia()
    const layerCount = PROBLEM_LAYERS.length

    const setLayer = (nextIdx: number) => {
      if (nextIdx !== activeIdxRef.current) {
        activeIdxRef.current = nextIdx
        setActiveIdx(nextIdx)
      }
    }

    const syncDesktopProgress = (p: number) => {
      const clamped = Math.min(1, Math.max(0, p))
      const nextIdx = Math.min(
        layerCount - 1,
        Math.floor(clamped * layerCount),
      )
      setLayer(nextIdx)

      const slice = 1 / layerCount
      const localP = Math.min(
        1,
        Math.max(0, (clamped - nextIdx * slice) / slice),
      )
      if (progressBarRef.current) {
        gsap.set(progressBarRef.current, { scaleX: Math.max(0.05, localP) })
      }
    }

    mm.add(
      {
        isDesktop: '(min-width: 1024px)',
        isMobile: '(max-width: 1023px)',
        reduceMotion: '(prefers-reduced-motion: reduce)',
      },
      (context) => {
        const { isDesktop, reduceMotion } = context.conditions ?? {}

        const cleanups: Array<() => void> = []

        if (isDesktop) {
          const pinTarget =
            stage.offsetHeight <= window.innerHeight - 72 ? stage : explorer
          const shouldPin = !reduceMotion

          const st = ScrollTrigger.create({
            id: 'problem-layers-desktop',
            trigger: pinTarget,
            start: shouldPin ? 'top 72px' : 'top 55%',
            end: shouldPin
              ? () => `+=${Math.round(window.innerHeight * 1.95)}`
              : 'bottom 45%',
            pin: shouldPin,
            pinSpacing: shouldPin,
            anticipatePin: shouldPin ? 1 : 0,
            scrub: true,
            invalidateOnRefresh: true,
            onUpdate: (self) => syncDesktopProgress(self.progress),
            onRefresh: (self) => syncDesktopProgress(self.progress),
          })

          syncDesktopProgress(st.progress)
          cleanups.push(() => st.kill())
        } else {
          // Mobile & tablet (<1024px): each full card scrolls cleanly below the sticky 3-layer visual
          mobileCardRefs.current.forEach((cardEl, idx) => {
            if (!cardEl) return
            const st = ScrollTrigger.create({
              id: `problem-layer-mobile-${idx}`,
              trigger: cardEl,
              start: 'top 54%',
              end: 'bottom 44%',
              onEnter: () => setLayer(idx),
              onEnterBack: () => setLayer(idx),
            })
            cleanups.push(() => st.kill())
          })
        }

        // Created AFTER pin spacer so start position accounts for desktop pinSpacing
        if (!reduceMotion && evidenceRef.current) {
          const rows = evidenceRef.current.querySelectorAll('.evidence-ledger-row')
          if (rows.length) {
            const tween = gsap.from(rows, {
              y: 14,
              autoAlpha: 0,
              duration: 0.45,
              stagger: 0.08,
              ease: 'power2.out',
              clearProps: 'transform,opacity,visibility',
              scrollTrigger: {
                trigger: evidenceRef.current,
                start: 'top 86%',
                once: true,
              },
            })
            cleanups.push(() => tween.kill())
          }
        }

        return () => {
          cleanups.forEach((fn) => fn())
        }
      },
      sectionRef,
    )

    document.fonts?.ready.then(() => {
      if (mounted) ScrollTrigger.refresh()
    })

    return () => {
      mounted = false
      mm.revert()
    }
  }, [])

  const activeLayer = PROBLEM_LAYERS[activeIdx]

  return (
    <section
      id="masalah"
      ref={sectionRef}
      aria-labelledby="problem-heading"
      className="border-t border-hairline bg-surface py-16 lg:py-24"
    >
      <div className="mx-auto max-w-[1440px] space-y-12 px-4 sm:px-6 lg:px-8">
        <div ref={stageRef} className="space-y-8 bg-surface lg:space-y-10">
          {/* 1. Editorial 12-col Header */}
          <header className="grid grid-cols-1 items-end gap-6 lg:grid-cols-12 lg:gap-8">
            <div className="space-y-4 lg:col-span-7">
              <p className="inline-flex items-center gap-2 bg-ink px-2.5 py-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-white">
                <span
                  aria-hidden="true"
                  className="inline-block size-1.5 shrink-0 bg-[#38bdf8]"
                />
                <span>Masalah Lapangan</span>
              </p>

              <h2
                id="problem-heading"
                className="font-display text-[clamp(1.85rem,3.6vw,2.75rem)] font-medium leading-[1.1] tracking-[-0.03em] text-ink"
              >
                <span>Kuota bocor di jam sibuk. </span>
                <span
                  style={{
                    color:
                      'color-mix(in srgb, var(--ink-primary) 50%, transparent)',
                  }}
                >
                  Tiga lapis penyebabnya.
                </span>
              </h2>
            </div>

            <div className="lg:col-span-4 lg:col-start-9 lg:border-l lg:border-hairline lg:pl-5">
              <p className="text-sm leading-relaxed text-ink-muted sm:text-base">
                Mencatat pesanan dari urutan chat tanpa mencocokkan mutasi bank
                membuat bukti transfer editan menghabiskan kapasitas dapur.
              </p>
            </div>
          </header>

          {/* 2. Scroll-Driven Stacked Isometric Layer Explorer (5fr stack | 7fr detail panel) */}
          <div
            ref={explorerRef}
            className="grid grid-cols-1 items-start gap-5 bg-surface lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-center lg:gap-10"
          >
            {/* Left 5fr: Sticky visual stage flush at top-0 on mobile (<1024px), pinned column on desktop */}
            <div className="sticky top-0 z-20 -mx-4 space-y-2.5 border-b border-hairline bg-surface px-4 pb-3 pt-3 sm:-mx-6 sm:px-6 lg:static lg:mx-0 lg:space-y-4 lg:border-b-0 lg:bg-transparent lg:p-0">
              {/* Compact read-only scroll status strip (below lg) */}
              <div
                aria-label="Status lapis masalah"
                className="grid grid-cols-3 border border-hairline lg:hidden"
              >
                {PROBLEM_LAYERS.map((layer, idx) => (
                  <span
                    key={layer.id}
                    aria-current={activeIdx === idx ? 'step' : undefined}
                    className={`flex min-h-9 items-center justify-center px-2 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.06em] transition-colors ${
                      activeIdx === idx
                        ? 'bg-ink text-white'
                        : 'bg-canvas text-ink-muted'
                    }`}
                  >
                    {layer.num} · {layer.shortLabel.split(' ')[0]}
                  </span>
                ))}
              </div>

              <div className="pointer-events-none relative mx-auto w-full max-w-[196px] select-none sm:max-w-[230px] lg:max-w-[560px]">
              <svg
                viewBox={isCompact ? '228 18 312 408' : '0 0 560 440'}
                role="img"
                aria-label="Diagram 3 lapis penyebab kebocoran kuota: Struk Masuk, Kuota Terpotong, dan Slot Hilang."
                className="block h-auto w-full select-none"
              >
                <defs>
                  {/* Soft drop shadow for stacked diamond plates */}
                  <filter
                    id="ps-slab-shadow"
                    x="-20%"
                    y="-20%"
                    width="145%"
                    height="155%"
                  >
                    <feGaussianBlur in="SourceAlpha" stdDeviation="5" />
                    <feOffset dx="2" dy="6" />
                    <feComponentTransfer>
                      <feFuncA type="linear" slope="0.14" />
                    </feComponentTransfer>
                    <feMerge>
                      <feMergeNode />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>

                  {/* Studio lighting gradients for each slab (active + idle) */}
                  {PROBLEM_LAYERS.map((layer) => (
                    <g key={`ps-grads-${layer.id}`}>
                      <linearGradient
                        id={`ps-top-on-${layer.id}`}
                        x1="0%"
                        y1="0%"
                        x2="100%"
                        y2="100%"
                      >
                        <stop offset="0%" stopColor={layer.slab.topActive[0]} />
                        <stop offset="100%" stopColor={layer.slab.topActive[1]} />
                      </linearGradient>
                      <linearGradient
                        id={`ps-top-off-${layer.id}`}
                        x1="0%"
                        y1="0%"
                        x2="100%"
                        y2="100%"
                      >
                        <stop offset="0%" stopColor={layer.slab.topIdle[0]} />
                        <stop offset="100%" stopColor={layer.slab.topIdle[1]} />
                      </linearGradient>
                      <linearGradient
                        id={`ps-left-on-${layer.id}`}
                        x1="0%"
                        y1="0%"
                        x2="0%"
                        y2="100%"
                      >
                        <stop offset="0%" stopColor={layer.slab.leftActive[0]} />
                        <stop offset="100%" stopColor={layer.slab.leftActive[1]} />
                      </linearGradient>
                      <linearGradient
                        id={`ps-right-on-${layer.id}`}
                        x1="0%"
                        y1="0%"
                        x2="0%"
                        y2="100%"
                      >
                        <stop offset="0%" stopColor={layer.slab.rightActive[0]} />
                        <stop offset="100%" stopColor={layer.slab.rightActive[1]} />
                      </linearGradient>
                    </g>
                  ))}
                </defs>

                {/* Desktop left label badges + fixed-length horizontal connector lines (aifordevs.org geometry) */}
                {!isCompact && (
                  <g aria-hidden="true">
                    {PROBLEM_LAYERS.map((layer, idx) => {
                      const y = SLAB_YS[idx]
                      const isActive = activeIdx === idx
                      return (
                        <g key={`leader-${layer.id}`}>
                          <rect
                            x="0"
                            y={y - 16}
                            width="144"
                            height="32"
                            fill={isActive ? '#0f172a' : 'transparent'}
                            className="transition-colors duration-300"
                          />
                          <rect
                            x="11"
                            y={y - 3}
                            width="6"
                            height="6"
                            fill={
                              isActive
                                ? layer.activeDot
                                : 'rgba(15, 23, 42, 0.25)'
                            }
                            className="transition-colors duration-300"
                          />
                          <text
                            x="25"
                            y={y}
                            dominantBaseline="central"
                            fontFamily="var(--font-head)"
                            fontSize="13.5"
                            fontWeight="500"
                            fill={isActive ? '#ffffff' : '#475569'}
                            className="transition-colors duration-300"
                          >
                            {layer.shortLabel}
                          </text>
                          <line
                            x1="144"
                            y1={y}
                            x2="264"
                            y2={y}
                            stroke={
                              isActive ? '#0f172a' : 'rgba(15, 23, 42, 0.18)'
                            }
                            strokeWidth={isActive ? '1.35' : '1'}
                            className="transition-colors duration-300"
                          />
                        </g>
                      )
                    })}
                  </g>
                )}

                {/* 3 Stacked Isometric Slabs — drawn bottom (03) to top (01) */}
                {[2, 1, 0].map((idx) => {
                  const layer = PROBLEM_LAYERS[idx]
                  const isActive = activeIdx === idx
                  const cy = SLAB_YS[idx]

                  return (
                    <g
                      key={layer.id}
                      className="problem-slab"
                      data-active={isActive ? 'true' : 'false'}
                      data-mobile={isCompact ? 'true' : undefined}
                    >
                      <g className="problem-slab-move">
                        {/* Cast shadow — pointerEvents none so it never steals clicks */}
                        <polygon
                          pointerEvents="none"
                          points={diamondPts(
                            SLAB_CX,
                            cy + SLAB_THICK + 6,
                            SLAB_RX - 3,
                            SLAB_RY - 2,
                          )}
                          fill="rgba(15, 23, 42, 0.1)"
                          filter="url(#ps-slab-shadow)"
                        />

                        {/* Left extruded rim */}
                        <polygon
                          points={`${SLAB_CX - SLAB_RX},${cy} ${SLAB_CX},${cy + SLAB_RY} ${SLAB_CX},${cy + SLAB_RY + SLAB_THICK} ${SLAB_CX - SLAB_RX},${cy + SLAB_THICK}`}
                          fill={
                            isActive
                              ? `url(#ps-left-on-${layer.id})`
                              : layer.slab.leftIdle
                          }
                        />
                        {/* Right extruded rim */}
                        <polygon
                          points={`${SLAB_CX},${cy + SLAB_RY} ${SLAB_CX + SLAB_RX},${cy} ${SLAB_CX + SLAB_RX},${cy + SLAB_THICK} ${SLAB_CX},${cy + SLAB_RY + SLAB_THICK}`}
                          fill={
                            isActive
                              ? `url(#ps-right-on-${layer.id})`
                              : layer.slab.rightIdle
                          }
                        />
                        {/* Top diamond plate with specular rim highlight */}
                        <polygon
                          points={diamondPts(SLAB_CX, cy, SLAB_RX, SLAB_RY)}
                          fill={
                            isActive
                              ? `url(#ps-top-on-${layer.id})`
                              : `url(#ps-top-off-${layer.id})`
                          }
                          stroke={
                            isActive
                              ? 'rgba(255, 255, 255, 0.78)'
                              : 'rgba(15, 23, 42, 0.08)'
                          }
                          strokeWidth={isActive ? '1.3' : '0.8'}
                        />
                        {/* Specular ridge along front-lower edges of diamond plate */}
                        <polyline
                          pointerEvents="none"
                          points={`${SLAB_CX - SLAB_RX},${cy} ${SLAB_CX},${cy + SLAB_RY} ${SLAB_CX + SLAB_RX},${cy}`}
                          fill="none"
                          stroke="rgba(255, 255, 255, 0.55)"
                          strokeWidth="1"
                        />

                        {/* Detailed domain-authentic physical illustrations */}
                        <g aria-hidden="true" pointerEvents="none">
                          {/* LAYER 01: Smartphone Chat + Detailed Serrated Thermal Paper Receipts */}
                          {idx === 0 && (
                            <g>
                              {/* Isometric smartphone on back-left receiving chat photos */}
                              {(() => {
                                const phone = boxFaces(SLAB_CX, cy, -3.7, -1.75, -3.1, 0.4, 0, 0.22)
                                const screen = pts([
                                  sIso(SLAB_CX, cy, -3.52, -2.85, 0.23),
                                  sIso(SLAB_CX, cy, -1.93, -2.85, 0.23),
                                  sIso(SLAB_CX, cy, -1.93, 0.12, 0.23),
                                  sIso(SLAB_CX, cy, -3.52, 0.12, 0.23),
                                ])
                                const chatBar = pts([
                                  sIso(SLAB_CX, cy, -3.52, -2.85, 0.24),
                                  sIso(SLAB_CX, cy, -1.93, -2.85, 0.24),
                                  sIso(SLAB_CX, cy, -1.93, -2.2, 0.24),
                                  sIso(SLAB_CX, cy, -3.52, -2.2, 0.24),
                                ])
                                const bubble1 = pts([
                                  sIso(SLAB_CX, cy, -3.32, -1.85, 0.24),
                                  sIso(SLAB_CX, cy, -2.18, -1.85, 0.24),
                                  sIso(SLAB_CX, cy, -2.18, -1.1, 0.24),
                                  sIso(SLAB_CX, cy, -3.32, -1.1, 0.24),
                                ])
                                const bubble2 = pts([
                                  sIso(SLAB_CX, cy, -3.32, -0.75, 0.24),
                                  sIso(SLAB_CX, cy, -2.25, -0.75, 0.24),
                                  sIso(SLAB_CX, cy, -2.25, -0.1, 0.24),
                                  sIso(SLAB_CX, cy, -3.32, -0.1, 0.24),
                                ])
                                return (
                                  <g className="problem-bit">
                                    <polygon points={phone.left} fill="#1e293b" />
                                    <polygon points={phone.right} fill="#0b1220" />
                                    <polygon points={phone.top} fill="#334155" />
                                    <polygon points={screen} fill="#0f172a" />
                                    <polygon points={chatBar} fill="#15803d" />
                                    <polygon points={bubble1} fill="#38bdf8" fillOpacity="0.85" />
                                    <polygon points={bubble2} fill="#f87171" fillOpacity="0.9" />
                                  </g>
                                )
                              })()}

                              {/* Valid thermal receipt #1 (right-back, serrated top/bottom edges + green check) */}
                              {(() => {
                                const u0 = 0.2
                                const u1 = 3.1
                                const v0 = -3.3
                                const v1 = 1.2
                                const z = 0.28
                                const sh = pts([
                                  sIso(SLAB_CX, cy, u0 + 0.16, v0 + 0.16, 0),
                                  sIso(SLAB_CX, cy, u1 + 0.16, v0 + 0.16, 0),
                                  sIso(SLAB_CX, cy, u1 + 0.16, v1 + 0.16, 0),
                                  sIso(SLAB_CX, cy, u0 + 0.16, v1 + 0.16, 0),
                                ])
                                const hdr = pts([
                                  sIso(SLAB_CX, cy, u0 + 0.25, v0 + 0.4, z),
                                  sIso(SLAB_CX, cy, u1 - 0.25, v0 + 0.4, z),
                                  sIso(SLAB_CX, cy, u1 - 0.25, v0 + 0.9, z),
                                  sIso(SLAB_CX, cy, u0 + 0.25, v0 + 0.9, z),
                                ])
                                const textAnchor = sIso(SLAB_CX, cy, (u0 + u1) / 2, v0 + 1.62, z)
                                const checkBadge = sIso(SLAB_CX, cy, u1 - 0.65, v1 - 0.65, z)
                                return (
                                  <g
                                    className="problem-bit"
                                    style={{ transitionDelay: '45ms' }}
                                  >
                                    <polygon points={sh} fill="rgba(11, 18, 32, 0.15)" />
                                    <polygon
                                      points={serratedReceiptPts(SLAB_CX, cy, u0, u1, v0, v1, z, 6)}
                                      fill="#ffffff"
                                      stroke="rgba(15, 23, 42, 0.2)"
                                      strokeWidth="0.9"
                                    />
                                    <polygon points={hdr} fill="#e0f2fe" />
                                    <g transform={`matrix(0.866, 0.48, -0.866, 0.48, ${textAnchor[0]}, ${textAnchor[1]})`}>
                                      <text
                                        x="0"
                                        y="0"
                                        textAnchor="middle"
                                        dominantBaseline="central"
                                        fill="#0f172a"
                                        fontFamily="var(--font-code)"
                                        fontSize="6.1"
                                        fontWeight="700"
                                      >
                                        Rp 270.000
                                      </text>
                                    </g>
                                    {[2.45, 3.05, 3.55].map((off) => {
                                      const a = sIso(SLAB_CX, cy, u0 + 0.35, v0 + off, z)
                                      const b = sIso(SLAB_CX, cy, u1 - (off === 3.05 ? 1.1 : 0.45), v0 + off, z)
                                      return (
                                        <line
                                          key={off}
                                          x1={a[0]}
                                          y1={a[1]}
                                          x2={b[0]}
                                          y2={b[1]}
                                          stroke="#94a3b8"
                                          strokeWidth="1.3"
                                          strokeLinecap="round"
                                        />
                                      )
                                    })}
                                    <circle cx={checkBadge[0]} cy={checkBadge[1]} r="5" fill="#16a34a" />
                                    <path
                                      d={`M ${checkBadge[0] - 2.3} ${checkBadge[1]} l 1.6 1.6 l 3.1 -3.1`}
                                      fill="none"
                                      stroke="#ffffff"
                                      strokeWidth="1.3"
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                    />
                                  </g>
                                )
                              })()}

                              {/* Forged transfer receipt #2 (front-center, serrated edge, edited nominal circled in red + barcode) */}
                              {(() => {
                                const u0 = -1.65
                                const u1 = 1.55
                                const v0 = -0.85
                                const v1 = 3.55
                                const z = 0.65
                                const sh = pts([
                                  sIso(SLAB_CX, cy, u0 + 0.24, v0 + 0.24, 0),
                                  sIso(SLAB_CX, cy, u1 + 0.24, v0 + 0.24, 0),
                                  sIso(SLAB_CX, cy, u1 + 0.24, v1 + 0.24, 0),
                                  sIso(SLAB_CX, cy, u0 + 0.24, v1 + 0.24, 0),
                                ])
                                const topBand = pts([
                                  sIso(SLAB_CX, cy, u0 + 0.22, v0 + 0.35, z),
                                  sIso(SLAB_CX, cy, u1 - 0.22, v0 + 0.35, z),
                                  sIso(SLAB_CX, cy, u1 - 0.22, v0 + 0.9, z),
                                  sIso(SLAB_CX, cy, u0 + 0.22, v0 + 0.9, z),
                                ])
                                const editedBox = pts([
                                  sIso(SLAB_CX, cy, u0 + 0.25, v0 + 1.15, z),
                                  sIso(SLAB_CX, cy, u1 - 0.25, v0 + 1.15, z),
                                  sIso(SLAB_CX, cy, u1 - 0.25, v0 + 2.05, z),
                                  sIso(SLAB_CX, cy, u0 + 0.25, v0 + 2.05, z),
                                ])
                                const nomAnchor = sIso(SLAB_CX, cy, (u0 + u1) / 2, v0 + 1.62, z)
                                const perfA = sIso(SLAB_CX, cy, u0 + 0.2, v1 - 1.25, z)
                                const perfB = sIso(SLAB_CX, cy, u1 - 0.2, v1 - 1.25, z)
                                const alertDot = sIso(SLAB_CX, cy, u1 - 0.55, v1 - 0.65, z)
                                return (
                                  <g
                                    className="problem-bit"
                                    style={{ transitionDelay: '95ms' }}
                                  >
                                    <polygon points={sh} fill="rgba(11, 18, 32, 0.2)" />
                                    <polygon
                                      points={serratedReceiptPts(SLAB_CX, cy, u0, u1, v0, v1, z, 7)}
                                      fill="#fffafa"
                                      stroke="#dc2626"
                                      strokeWidth="1.25"
                                    />
                                    <polygon points={topBand} fill="#fee2e2" />
                                    {/* Highlight box around edited transfer amount */}
                                    <polygon
                                      points={editedBox}
                                      fill="#fef2f2"
                                      stroke="#dc2626"
                                      strokeWidth="1"
                                      strokeDasharray="3 2"
                                    />
                                    <g transform={`matrix(0.866, 0.48, -0.866, 0.48, ${nomAnchor[0]}, ${nomAnchor[1]})`}>
                                      <text
                                        x="0"
                                        y="0"
                                        textAnchor="middle"
                                        dominantBaseline="central"
                                        fill="#b91c1c"
                                        fontFamily="var(--font-code)"
                                        fontSize="6.7"
                                        fontWeight="700"
                                      >
                                        Rp 350.000
                                      </text>
                                    </g>
                                    {/* Receipt detail lines */}
                                    {[2.4, 2.85].map((off) => {
                                      const a = sIso(SLAB_CX, cy, u0 + 0.35, v0 + off, z)
                                      const b = sIso(SLAB_CX, cy, u1 - (off === 2.85 ? 1.15 : 0.45), v0 + off, z)
                                      return (
                                        <line
                                          key={off}
                                          x1={a[0]}
                                          y1={a[1]}
                                          x2={b[0]}
                                          y2={b[1]}
                                          stroke="#94a3b8"
                                          strokeWidth="1.3"
                                          strokeLinecap="round"
                                        />
                                      )
                                    })}
                                    {/* Perforation tear line + mini barcode bars */}
                                    <line
                                      x1={perfA[0]}
                                      y1={perfA[1]}
                                      x2={perfB[0]}
                                      y2={perfB[1]}
                                      stroke="rgba(185, 28, 28, 0.35)"
                                      strokeWidth="1"
                                      strokeDasharray="2.5 2.5"
                                    />
                                    {[0.35, 0.55, 0.8, 1.05, 1.25, 1.55, 1.8].map((bu) => {
                                      const a = sIso(SLAB_CX, cy, u0 + bu, v1 - 0.95, z)
                                      const b = sIso(SLAB_CX, cy, u0 + bu, v1 - 0.4, z)
                                      return (
                                        <line
                                          key={bu}
                                          x1={a[0]}
                                          y1={a[1]}
                                          x2={b[0]}
                                          y2={b[1]}
                                          stroke="#0f172a"
                                          strokeOpacity="0.65"
                                          strokeWidth={bu === 0.8 || bu === 1.55 ? '1.9' : '1.1'}
                                        />
                                      )
                                    })}
                                    {/* Red ! anomaly badge */}
                                    <circle cx={alertDot[0]} cy={alertDot[1]} r="5.5" fill="#dc2626" />
                                    <text
                                      x={alertDot[0]}
                                      y={alertDot[1] + 2.8}
                                      textAnchor="middle"
                                      fill="#ffffff"
                                      fontFamily="var(--font-code)"
                                      fontSize="8.5"
                                      fontWeight="700"
                                    >
                                      !
                                    </text>
                                  </g>
                                )
                              })()}
                            </g>
                          )}

                          {/* LAYER 02: Kitchen Prep Tray + Detailed Kraft Bento/Meal Boxes + Quota Cut Band */}
                          {idx === 1 && (
                            <g>
                              {/* Stainless/slate kitchen prep tray base */}
                              {(() => {
                                const board = boxFaces(SLAB_CX, cy, -3.85, 3.65, -3.2, 3.3, 0, 0.14)
                                return (
                                  <g className="problem-bit">
                                    <polygon points={board.left} fill="#78350f" fillOpacity="0.35" />
                                    <polygon points={board.right} fill="#451a03" fillOpacity="0.4" />
                                    <polygon
                                      points={board.top}
                                      fill="rgba(255, 251, 235, 0.42)"
                                      stroke="rgba(120, 53, 15, 0.25)"
                                      strokeWidth="0.9"
                                    />
                                  </g>
                                )
                              })()}

                              {/* Crimson dotted quota-cut divider slicing leaked half from valid half */}
                              <line
                                x1={sIso(SLAB_CX, cy, 0.45, -3.4, 0.18)[0]}
                                y1={sIso(SLAB_CX, cy, 0.45, -3.4, 0.18)[1]}
                                x2={sIso(SLAB_CX, cy, 0.45, 3.5, 0.18)[0]}
                                y2={sIso(SLAB_CX, cy, 0.45, 3.5, 0.18)[1]}
                                stroke="#b91c1c"
                                strokeWidth="1.8"
                                strokeDasharray="4 3"
                              />

                              {/* 6 Detailed Takeaway Food Boxes (overhanging folded lid, front tuck-tab, sticker label, steam) */}
                              {[
                                // 4 crimson-flagged bogus meal boxes occupying kitchen prep tray
                                { u: -3.35, v: -2.65, leaked: true, cooked: true, delay: 0 },
                                { u: -1.45, v: -2.65, leaked: true, cooked: false, delay: 35 },
                                { u: -3.35, v: 0.35, leaked: true, cooked: false, delay: 70 },
                                { u: -1.45, v: 0.35, leaked: true, cooked: true, delay: 105 },
                                // 2 genuine kraft culinary boxes squeezed into remaining slots
                                { u: 1.3, v: -2.55, leaked: false, cooked: true, delay: 140 },
                                { u: 1.3, v: 0.45, leaked: false, cooked: false, delay: 175 },
                              ].map((box, bIdx) => {
                                const w = 1.5
                                const d = 2.15
                                const base = boxFaces(SLAB_CX, cy, box.u, box.u + w, box.v, box.v + d, 0.14, 0.88)
                                const lid = boxFaces(
                                  SLAB_CX,
                                  cy,
                                  box.u - 0.08,
                                  box.u + w + 0.08,
                                  box.v - 0.08,
                                  box.v + d + 0.08,
                                  0.88,
                                  1.16,
                                )
                                // Front tuck-flap clasp on left-front wall
                                const tab = pts([
                                  sIso(SLAB_CX, cy, box.u + 0.45, box.v + d + 0.08, 0.9),
                                  sIso(SLAB_CX, cy, box.u + 1.05, box.v + d + 0.08, 0.9),
                                  sIso(SLAB_CX, cy, box.u + 0.95, box.v + d + 0.08, 0.6),
                                  sIso(SLAB_CX, cy, box.u + 0.55, box.v + d + 0.08, 0.6),
                                ])
                                // Printed sticker label across the takeaway lid
                                const sticker = pts([
                                  sIso(SLAB_CX, cy, box.u + 0.28, box.v + 0.35, 1.17),
                                  sIso(SLAB_CX, cy, box.u + 1.22, box.v + 0.35, 1.17),
                                  sIso(SLAB_CX, cy, box.u + 1.22, box.v + 1.8, 1.17),
                                  sIso(SLAB_CX, cy, box.u + 0.28, box.v + 1.8, 1.17),
                                ])
                                // Sticker printed detail bar
                                const sLineA = sIso(SLAB_CX, cy, box.u + 0.48, box.v + 0.85, 1.18)
                                const sLineB = sIso(SLAB_CX, cy, box.u + 1.02, box.v + 0.85, 1.18)
                                const sLine2A = sIso(SLAB_CX, cy, box.u + 0.48, box.v + 1.32, 1.18)
                                const sLine2B = sIso(SLAB_CX, cy, box.u + 0.92, box.v + 1.32, 1.18)
                                const steamOrigin = sIso(SLAB_CX, cy, box.u + 0.75, box.v + 1.0, 1.35)
                                return (
                                  <g
                                    key={bIdx}
                                    className="problem-bit"
                                    style={{ transitionDelay: `${box.delay}ms` }}
                                  >
                                    {/* Box lower body (kraft brown for genuine vs crimson-tinted for leaked) */}
                                    <polygon
                                      points={base.left}
                                      fill={box.leaked ? '#b91c1c' : '#d6b48c'}
                                    />
                                    <polygon
                                      points={base.right}
                                      fill={box.leaked ? '#7f1d1d' : '#b89268'}
                                    />
                                    {/* Overhanging folded bento lid */}
                                    <polygon
                                      points={lid.left}
                                      fill={box.leaked ? '#dc2626' : '#e6caa5'}
                                    />
                                    <polygon
                                      points={lid.right}
                                      fill={box.leaked ? '#991b1b' : '#c9a67d'}
                                    />
                                    <polygon
                                      points={lid.top}
                                      fill={box.leaked ? '#ef4444' : '#f5e4cb'}
                                      stroke={box.leaked ? 'rgba(254,226,226,0.45)' : 'rgba(120,53,15,0.22)'}
                                      strokeWidth="0.75"
                                    />
                                    {/* Front cardboard tuck-tab */}
                                    <polygon
                                      points={tab}
                                      fill={box.leaked ? '#991b1b' : '#b89268'}
                                    />
                                    {/* Meal box sticker label */}
                                    <polygon
                                      points={sticker}
                                      fill={box.leaked ? '#fff1f2' : '#ffffff'}
                                    />
                                    <line
                                      x1={sLineA[0]}
                                      y1={sLineA[1]}
                                      x2={sLineB[0]}
                                      y2={sLineB[1]}
                                      stroke={box.leaked ? '#dc2626' : '#15803d'}
                                      strokeWidth="2"
                                      strokeLinecap="round"
                                    />
                                    <line
                                      x1={sLine2A[0]}
                                      y1={sLine2A[1]}
                                      x2={sLine2B[0]}
                                      y2={sLine2B[1]}
                                      stroke="#64748b"
                                      strokeWidth="1.2"
                                      strokeLinecap="round"
                                    />
                                    {/* Subtle cooking steam wisp on freshly packed boxes */}
                                    {box.cooked && (
                                      <path
                                        d={`M ${steamOrigin[0]} ${steamOrigin[1]} q -3 -5 0 -10 M ${steamOrigin[0] + 5} ${steamOrigin[1] + 2} q 3 -4 0 -8`}
                                        fill="none"
                                        stroke={box.leaked ? 'rgba(127, 29, 29, 0.45)' : 'rgba(255, 255, 255, 0.7)'}
                                        strokeWidth="1.2"
                                        strokeLinecap="round"
                                      />
                                    )}
                                  </g>
                                )
                              })}
                            </g>
                          )}

                          {/* LAYER 03: Detailed 2-Tier Kitchen Storage Locker Rack + Red Stop Gate + Blocked Green Order */}
                          {idx === 2 && (
                            <g>
                              <g className="problem-bit">
                                {/* Steel storage rack base deck + corner vertical steel posts */}
                                {(() => {
                                  const deck = boxFaces(SLAB_CX, cy, -3.65, 2.15, -3.15, 2.45, 0, 0.24)
                                  const backPanel = boxFaces(SLAB_CX, cy, -3.65, 2.15, -3.15, -2.85, 0.24, 1.85)
                                  const leftPanel = boxFaces(SLAB_CX, cy, -3.65, -3.35, -3.15, 2.45, 0.24, 1.85)
                                  const postBackR = boxFaces(SLAB_CX, cy, 1.88, 2.15, -3.15, -2.85, 0.24, 1.95)
                                  const postFrontL = boxFaces(SLAB_CX, cy, -3.65, -3.35, 2.15, 2.45, 0.24, 1.95)
                                  return (
                                    <>
                                      <polygon points={deck.left} fill="#1e293b" />
                                      <polygon points={deck.right} fill="#090f1a" />
                                      <polygon points={deck.top} fill="#334155" />
                                      {/* Back & left steel locker walls */}
                                      <polygon points={backPanel.left} fill="#1e293b" />
                                      <polygon points={backPanel.right} fill="#0f172a" />
                                      <polygon points={backPanel.top} fill="#475569" />
                                      <polygon points={leftPanel.left} fill="#334155" />
                                      <polygon points={leftPanel.right} fill="#1e293b" />
                                      <polygon points={leftPanel.top} fill="#64748b" />
                                      {/* Steel corner posts */}
                                      <polygon points={postBackR.left} fill="#475569" />
                                      <polygon points={postBackR.right} fill="#1e293b" />
                                      <polygon points={postBackR.top} fill="#94a3b8" />
                                      <polygon points={postFrontL.left} fill="#475569" />
                                      <polygon points={postFrontL.right} fill="#1e293b" />
                                      <polygon points={postFrontL.top} fill="#94a3b8" />
                                    </>
                                  )
                                })()}

                                {/* Back row locker bays (3 bogus charcoal orders sealed with crimson X tape) */}
                                {[-3.05, -1.25, 0.55].map((uPos, cIdx) => {
                                  const pkg = boxFaces(SLAB_CX, cy, uPos, uPos + 1.25, -2.5, -0.75, 0.24, 1.32)
                                  const x1 = sIso(SLAB_CX, cy, uPos + 0.25, -2.2, 1.34)
                                  const x2 = sIso(SLAB_CX, cy, uPos + 1.0, -1.05, 1.34)
                                  const x3 = sIso(SLAB_CX, cy, uPos + 1.0, -2.2, 1.34)
                                  const x4 = sIso(SLAB_CX, cy, uPos + 0.25, -1.05, 1.34)
                                  return (
                                    <g key={`rack-back-${cIdx}`}>
                                      <polygon points={pkg.left} fill="#0f172a" />
                                      <polygon points={pkg.right} fill="#020617" />
                                      <polygon
                                        points={pkg.top}
                                        fill="#1e293b"
                                        stroke="#ef4444"
                                        strokeWidth="0.9"
                                      />
                                      <line x1={x1[0]} y1={x1[1]} x2={x2[0]} y2={x2[1]} stroke="#ef4444" strokeWidth="1.4" />
                                      <line x1={x3[0]} y1={x3[1]} x2={x4[0]} y2={x4[1]} stroke="#ef4444" strokeWidth="1.4" />
                                    </g>
                                  )
                                })}

                                {/* Middle steel shelf divider bar */}
                                {(() => {
                                  const div = boxFaces(SLAB_CX, cy, -3.35, 2.15, -0.5, -0.22, 0.24, 1.55)
                                  return (
                                    <>
                                      <polygon points={div.left} fill="#475569" />
                                      <polygon points={div.right} fill="#1e293b" />
                                      <polygon points={div.top} fill="#94a3b8" />
                                    </>
                                  )
                                })()}

                                {/* Front row locker bays: 1 bogus + 2 genuine kraft orders inside full rack */}
                                {[
                                  { u: -3.05, fake: true },
                                  { u: -1.25, fake: false },
                                  { u: 0.55, fake: false },
                                ].map((slot, cIdx) => {
                                  const pkg = boxFaces(
                                    SLAB_CX,
                                    cy,
                                    slot.u,
                                    slot.u + 1.25,
                                    0.08,
                                    1.88,
                                    0.24,
                                    slot.fake ? 1.32 : 1.18,
                                  )
                                  const x1 = sIso(SLAB_CX, cy, slot.u + 0.25, 0.35, 1.34)
                                  const x2 = sIso(SLAB_CX, cy, slot.u + 1.0, 1.55, 1.34)
                                  const x3 = sIso(SLAB_CX, cy, slot.u + 1.0, 0.35, 1.34)
                                  const x4 = sIso(SLAB_CX, cy, slot.u + 0.25, 1.55, 1.34)
                                  const ribbon = pts([
                                    sIso(SLAB_CX, cy, slot.u + 0.42, 0.08, 1.2),
                                    sIso(SLAB_CX, cy, slot.u + 0.82, 0.08, 1.2),
                                    sIso(SLAB_CX, cy, slot.u + 0.82, 1.88, 1.2),
                                    sIso(SLAB_CX, cy, slot.u + 0.42, 1.88, 1.2),
                                  ])
                                  return (
                                    <g key={`rack-front-${cIdx}`}>
                                      <polygon
                                        points={pkg.left}
                                        fill={slot.fake ? '#0f172a' : '#d6b48c'}
                                      />
                                      <polygon
                                        points={pkg.right}
                                        fill={slot.fake ? '#020617' : '#b89268'}
                                      />
                                      <polygon
                                        points={pkg.top}
                                        fill={slot.fake ? '#1e293b' : '#f5e4cb'}
                                        stroke={slot.fake ? '#ef4444' : 'rgba(15,23,42,0.18)'}
                                        strokeWidth={slot.fake ? '0.9' : '0.7'}
                                      />
                                      {slot.fake ? (
                                        <>
                                          <line x1={x1[0]} y1={x1[1]} x2={x2[0]} y2={x2[1]} stroke="#ef4444" strokeWidth="1.4" />
                                          <line x1={x3[0]} y1={x3[1]} x2={x4[0]} y2={x4[1]} stroke="#ef4444" strokeWidth="1.4" />
                                        </>
                                      ) : (
                                        <polygon points={ribbon} fill="#16a34a" fillOpacity="0.85" />
                                      )}
                                    </g>
                                  )
                                })}

                                {/* Front bay number rail lip along v = 2.45 */}
                                {(() => {
                                  const frontLip = boxFaces(SLAB_CX, cy, -3.35, 2.15, 2.25, 2.45, 0.24, 0.52)
                                  return (
                                    <>
                                      <polygon points={frontLip.left} fill="#475569" />
                                      <polygon points={frontLip.right} fill="#1e293b" />
                                      <polygon points={frontLip.top} fill="#94a3b8" />
                                    </>
                                  )
                                })()}
                              </g>

                              {/* Red "PENUH" stop barrier + genuine paid customer order stuck OUTSIDE the rack */}
                              {(() => {
                                const outside = boxFaces(SLAB_CX, cy, 2.8, 4.05, 0.25, 1.85, 0, 1.05)
                                const outsideLid = boxFaces(SLAB_CX, cy, 2.74, 4.11, 0.19, 1.91, 1.05, 1.26)
                                const ribbon = pts([
                                  sIso(SLAB_CX, cy, 3.22, 0.19, 1.28),
                                  sIso(SLAB_CX, cy, 3.62, 0.19, 1.28),
                                  sIso(SLAB_CX, cy, 3.62, 1.91, 1.28),
                                  sIso(SLAB_CX, cy, 3.22, 1.91, 1.28),
                                ])
                                const barA = sIso(SLAB_CX, cy, 2.45, 0.05, 0.72)
                                const barB = sIso(SLAB_CX, cy, 2.45, 2.05, 0.72)
                                const postA = sIso(SLAB_CX, cy, 2.45, 0.05, 0)
                                const postB = sIso(SLAB_CX, cy, 2.45, 2.05, 0)
                                return (
                                  <g
                                    className="problem-bit"
                                    style={{ transitionDelay: '110ms' }}
                                  >
                                    {/* Stop-gate posts & white/red barrier bar */}
                                    <line x1={postA[0]} y1={postA[1]} x2={barA[0]} y2={barA[1]} stroke="#ffffff" strokeWidth="2" />
                                    <line x1={postB[0]} y1={postB[1]} x2={barB[0]} y2={barB[1]} stroke="#ffffff" strokeWidth="2" />
                                    <line x1={barA[0]} y1={barA[1]} x2={barB[0]} y2={barB[1]} stroke="#ffffff" strokeWidth="3.5" strokeLinecap="round" />
                                    <line x1={barA[0]} y1={barA[1]} x2={barB[0]} y2={barB[1]} stroke="#dc2626" strokeWidth="2" strokeDasharray="5 4" />
                                    {/* Genuine paid customer kraft box stuck outside */}
                                    <polygon points={outside.left} fill="#22c55e" />
                                    <polygon points={outside.right} fill="#15803d" />
                                    <polygon points={outsideLid.left} fill="#4ade80" />
                                    <polygon points={outsideLid.right} fill="#16a34a" />
                                    <polygon
                                      points={outsideLid.top}
                                      fill="#dcfce7"
                                      stroke="#15803d"
                                      strokeWidth="0.9"
                                    />
                                    <polygon points={ribbon} fill="#15803d" />
                                  </g>
                                )
                              })()}
                            </g>
                          )}
                        </g>
                      </g>
                    </g>
                  )
                })}
              </svg>
            </div>
          </div>

          {/* Right 7fr: Desktop pinned single detail card */}
          <div className="hidden lg:block">
            <LayerDetailCard
              layer={activeLayer}
              idx={activeIdx}
              activeIdx={activeIdx}
              progressBarRef={progressBarRef}
            />
          </div>

          {/* Mobile & tablet (<1024px): 3 full scrollable layer cards below sticky visual so nothing is ever cut off */}
          <div className="space-y-5 lg:hidden">
            {PROBLEM_LAYERS.map((layer, idx) => (
              <div
                key={layer.id}
                ref={(el) => {
                  mobileCardRefs.current[idx] = el
                }}
              >
                <LayerDetailCard
                  layer={layer}
                  idx={idx}
                  activeIdx={activeIdx}
                  stacked
                />
              </div>
            ))}
          </div>
        </div>
        </div>

        {/* 3. Editorial Audit Evidence Ledger Table (Plan B: light structured 3-row ledger) */}
        <div
          ref={evidenceRef}
          className="border border-hairline bg-surface"
        >
          {/* Top ledger title bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline bg-canvas px-4 py-3 sm:px-6">
            <p className="inline-flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-ink">
              <span
                aria-hidden="true"
                className="inline-block size-1.5 shrink-0 bg-risk"
              />
              <span>DATA RUJUKAN LAPANGAN</span>
            </p>
            <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-muted tabular-nums">
              03 SUMBER TERVERIFIKASI · 2024-2025
            </p>
          </div>

          {/* Desktop column headers */}
          <div
            aria-hidden="true"
            className="hidden border-b border-hairline bg-canvas/45 px-6 py-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-ink-muted lg:grid lg:grid-cols-12 lg:gap-8"
          >
            <span className="lg:col-span-3">SUMBER & PERIODE</span>
            <span className="lg:col-span-4">TEMUAN UTAMA</span>
            <span className="lg:col-span-5">CATATAN LAPANGAN</span>
          </div>

          {/* 3 structured audit rows */}
          <div className="divide-y divide-hairline">
            {FIELD_EVIDENCE.map((item) => (
              <article
                key={item.source}
                className="evidence-ledger-row px-4 py-5 transition-colors duration-200 hover:bg-canvas/55 sm:px-6 sm:py-6 lg:grid lg:grid-cols-12 lg:items-start lg:gap-8"
              >
                {/* Source & period */}
                <div className="space-y-0.5 lg:col-span-3">
                  <h3 className="font-display text-sm font-semibold tracking-[-0.01em] text-ink sm:text-[15px]">
                    {item.source}
                  </h3>
                  <p className="font-mono text-[11px] text-ink-muted">
                    {item.meta}
                  </p>
                </div>

                {/* Primary finding + secondary hard figure */}
                <div className="mt-3.5 space-y-1 border-l-2 border-risk pl-3 lg:col-span-4 lg:mt-0 lg:border-l-0 lg:pl-0">
                  <p className="font-display text-xl font-semibold leading-tight tracking-[-0.02em] text-risk tabular-nums sm:text-[22px]">
                    {item.metric}
                  </p>
                  <p className="font-mono text-[11px] font-semibold text-ink tabular-nums">
                    {item.subMetric}
                  </p>
                </div>

                {/* Field note */}
                <p className="mt-2.5 text-sm leading-relaxed text-ink-muted lg:col-span-5 lg:mt-0">
                  {item.detail}
                </p>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
