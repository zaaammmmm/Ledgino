import { useEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import {
  ArrowRight,
  ChevronDown,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { BrandMark } from '../components/BrandMark'
import { CountUpNumber } from '../components/ui/CountUpNumber'
import {
  Reasoning,
  ReasoningContent,
  ReasoningTrigger,
} from '../components/ui/reasoning'
import { apiFetch } from '../lib/http'
import type { AgentTraceEvent, PreviewShowcaseResponse } from '../types/api'

const FALLBACK_SHOWCASE: PreviewShowcaseResponse = {
  label: '[DATA SINTETIS DEMO]',
  scenario_title:
    'Skenario A: Defisit semu Sabtu Pagi & penyaringan struk bermasalah',
  summary:
    'Stok Nasi Kebuli Ayam kloter Sabtu Pagi tersisa 18 box sementara 4 chat masuk dengan total 25 box. Satu pesanan (8 box) melampirkan foto struk yang tidak tercatat di mutasi kredit bank.',
  replan_highlight:
    'Permintaan awal 25 box melebihi stok 18 box. Agen menunda pemotongan kuota untuk mencocokkan seluruh mutasi bank lebih dulu, sehingga 17 box pembeli sah aman penuh (sisa 1 box) dan klaim 8 box ditahan 1-per-1.',
  metrics: {
    steps_taken: 5,
    max_steps: 6,
    total_tokens: 1842,
    quota_total: 18,
    quota_allocated: 17,
    held_orders: 1,
  },
  sample_trace: [
    {
      seq: 1,
      timestamp: '2026-12-25T08:01:02Z',
      event_type: 'RUN_STARTED',
      step: 1,
      summary:
        'Memulai rekonsiliasi kloter SABTU_PAGI untuk stok Kebuli Ayam (18 box).',
    },
    {
      seq: 2,
      timestamp: '2026-12-25T08:01:04Z',
      event_type: 'TOOL_CALL',
      step: 2,
      tool_name: 'verify_bank_mutation',
      summary:
        'Memeriksa mutasi kredit bank terhadap 4 referensi struk pada antrean.',
    },
    {
      seq: 3,
      timestamp: '2026-12-25T08:01:06Z',
      event_type: 'REPLAN',
      step: 3,
      summary:
        'Re-plan adaptif: permintaan 25 box melebihi stok 18 box; tunda pemotongan kuota hingga seluruh struk dicocokkan dengan mutasi bank.',
    },
    {
      seq: 4,
      timestamp: '2026-12-25T08:01:08Z',
      event_type: 'PROPOSAL_QUEUED',
      step: 4,
      tool_name: 'propose_fraud_hold_and_report',
      summary:
        'Menahan 1 pesanan (8 box) tanpa mutasi bank ke gerbang verifikasi 1-per-1.',
    },
    {
      seq: 5,
      timestamp: '2026-12-25T08:01:10Z',
      event_type: 'PROPOSAL_QUEUED',
      step: 5,
      tool_name: 'propose_confirm_and_allocate',
      summary:
        'Mengantrekan alokasi 17 box untuk 3 pesanan sah menuju persetujuan pemilik.',
    },
  ],
  sample_fraud_comparison: {
    sender_display_name: 'Budi Santoso [SINTETIS]',
    sender_phone_masked: '62812****0101',
    claimed_amount_idr: 350000,
    claimed_reference_code: 'TRF-88219-DEMO',
    mutation_match_status: 'UNVERIFIED_MUTATION',
    discrepancy_evidence:
      'Nominal Rp 350.000 dengan referensi TRF-88219-DEMO tidak ditemukan pada mutasi kredit rekening usaha sepanjang jendela waktu kloter.',
  },
  sample_audit_diff: {
    decision_type: 'APPROVED_WITH_EDIT',
    agent_original_payload: {
      allocated_qty: 7,
      kitchen_note: 'Kloter Sabtu Pagi standar',
    },
    human_final_payload: {
      allocated_qty: 6,
      kitchen_note: 'Kloter Sabtu Pagi, sambal dipisah',
    },
    human_edit_diff: {
      allocated_qty: '7 -> 6',
      kitchen_note: 'ditambahkan catatan sambal dipisah',
    },
  },
}

const EVENT_LABELS: Record<AgentTraceEvent['event_type'], string> = {
  RUN_STARTED: 'Mulai Rekonsiliasi',
  THINKING: 'Analisis Antrean',
  REPLAN: 'Adaptasi Rencana (Re-plan)',
  TOOL_CALL: 'Cek Mutasi Bank',
  TOOL_RESULT: 'Hasil Pemeriksaan',
  PROPOSAL_QUEUED: 'Usulan ke Pemilik',
  RUN_FINISHED: 'Rekonsiliasi Selesai',
  RUN_FAILED: 'Pemeriksaan Terhenti',
}

const PAYLOAD_FIELD_LABELS: Record<string, string> = {
  allocated_qty: 'Jumlah Kuota',
  offered_qty: 'Kuota Ditawarkan',
  kitchen_note: 'Catatan Dapur',
  po_slot: 'Kloter Masak',
  reply_draft: 'Draf Balasan',
}

function formatIdr(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount)
}

function cleanDisplayName(raw: string): string {
  return raw.replace(/\[.*?\]/g, '').trim()
}

function formatClock(iso: string): string {
  const match = iso.match(/T(\d{2}:\d{2}:\d{2})/)
  return match ? match[1] : iso
}

function formatPayloadValue(key: string, value: unknown): string {
  if (value === null || value === undefined) return '—'
  if (key.includes('qty') && typeof value === 'number') return `${value} box`
  return String(value)
}

function buildReasoningMarkdown(trace: AgentTraceEvent[]): {
  fullText: string
  tokens: string[]
  stepEndTokenIdx: number[]
} {
  const lines = trace.map((item) => {
    const label = EVENT_LABELS[item.event_type] ?? item.event_type
    const clock = formatClock(item.timestamp)
    const prefix = item.event_type === 'REPLAN' ? '> ' : ''
    return `${prefix}**${clock} · ${label}:** ${item.summary}`
  })

  const tokens: string[] = []
  const stepEndTokenIdx: number[] = []
  lines.forEach((line, idx) => {
    const words = line.split(' ')
    words.forEach((w, wIdx) => {
      tokens.push(wIdx === 0 && idx > 0 ? `\n${w}` : w)
    })
    stepEndTokenIdx.push(tokens.length)
  })

  return { fullText: lines.join('\n'), tokens, stepEndTokenIdx }
}

// Stepped-radius donut arc helpers matching QuotaRadialBoard.tsx
function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) }
}

function describeAnnularSector(
  cx: number,
  cy: number,
  innerR: number,
  outerR: number,
  startDeg: number,
  endDeg: number,
): string {
  const sweep = Math.min(359.99, Math.max(0.5, endDeg - startDeg))
  const finalEnd = startDeg + sweep
  const outerStart = polarToCartesian(cx, cy, outerR, startDeg)
  const outerEnd = polarToCartesian(cx, cy, outerR, finalEnd)
  const innerEnd = polarToCartesian(cx, cy, innerR, finalEnd)
  const innerStart = polarToCartesian(cx, cy, innerR, startDeg)
  const largeArc = sweep > 180 ? 1 : 0

  return [
    `M ${outerStart.x.toFixed(2)} ${outerStart.y.toFixed(2)}`,
    `A ${outerR} ${outerR} 0 ${largeArc} 1 ${outerEnd.x.toFixed(2)} ${outerEnd.y.toFixed(2)}`,
    `L ${innerEnd.x.toFixed(2)} ${innerEnd.y.toFixed(2)}`,
    `A ${innerR} ${innerR} 0 ${largeArc} 0 ${innerStart.x.toFixed(2)} ${innerStart.y.toFixed(2)}`,
    'Z',
  ].join(' ')
}

function describeArcLine(
  cx: number,
  cy: number,
  r: number,
  startDeg: number,
  endDeg: number,
): string {
  const sweep = Math.min(359.99, Math.max(1, endDeg - startDeg))
  const finalEnd = startDeg + sweep
  const start = polarToCartesian(cx, cy, r, startDeg)
  const end = polarToCartesian(cx, cy, r, finalEnd)
  const largeArc = sweep > 180 ? 1 : 0
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`
}

function sliceOffset(startDeg: number, endDeg: number, distance: number) {
  const midDeg = (startDeg + endDeg) / 2
  const rad = ((midDeg - 90) * Math.PI) / 180
  return { x: Math.cos(rad) * distance, y: Math.sin(rad) * distance }
}

export function PreviewPage() {
  const [liveData, setLiveData] = useState<PreviewShowcaseResponse | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isOffline, setIsOffline] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const [techDrawerOpen, setTechDrawerOpen] = useState(false)

  // Interactive quota slice state (matches QuotaRadialBoard.tsx)
  const [activeSlice, setActiveSlice] = useState<'allocated' | 'remaining' | null>(
    null,
  )

  const data = liveData ?? FALLBACK_SHOWCASE
  const reasoningScript = useMemo(
    () => buildReasoningMarkdown(data.sample_trace),
    [data.sample_trace],
  )

  // prompt-kit Reasoning streaming state: auto-opens while isStreaming=true, auto-collapses on completion
  const [isStreamingReasoning, setIsStreamingReasoning] = useState(false)
  const [streamTokenCount, setStreamTokenCount] = useState<number>(() => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return buildReasoningMarkdown(FALLBACK_SHOWCASE.sample_trace).tokens
        .length
    }
    return 0
  })
  const [hasStreamedOnce, setHasStreamedOnce] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  )

  const pieGroupRef = useRef<SVGGElement>(null)
  const warnArcRef = useRef<SVGPathElement>(null)
  const reasoningSectionRef = useRef<HTMLDivElement>(null)
  const autoStartedRef = useRef(false)

  function handleRetry() {
    setIsLoading(true)
    setIsOffline(false)
    setReloadKey((k) => k + 1)
  }

  useEffect(() => {
    document.title = 'Tinjauan Juri | Ledgino'
    let cancelled = false

    apiFetch<PreviewShowcaseResponse>('/api/preview/showcase')
      .then((res) => {
        if (cancelled) return
        setLiveData(res)
        setIsOffline(false)
      })
      .catch(() => {
        if (cancelled) return
        setLiveData(null)
        setIsOffline(true)
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })

    return () => {
      cancelled = true
      document.title = 'Ledgino'
    }
  }, [reloadKey])

  const quotaTotal = Math.max(1, data.metrics.quota_total)
  const quotaAllocated = Math.min(quotaTotal, data.metrics.quota_allocated)
  const quotaRemaining = Math.max(0, quotaTotal - quotaAllocated)
  const allocRatio = quotaAllocated / quotaTotal
  const allocatedPct = Math.round(allocRatio * 100)
  const remainingPct = Math.max(0, 100 - allocatedPct)

  // Dashboard-matched QuotaRadialBoard GSAP pie entrance + warning arc draw
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const tweens: gsap.core.Tween[] = []
    if (pieGroupRef.current) {
      tweens.push(
        gsap.fromTo(
          pieGroupRef.current,
          { scale: 0.9, opacity: 0.4, transformOrigin: '130px 130px' },
          { scale: 1, opacity: 1, duration: 0.65, ease: 'power3.out' },
        ),
      )
    }
    if (warnArcRef.current) {
      const len = warnArcRef.current.getTotalLength()
      tweens.push(
        gsap.fromTo(
          warnArcRef.current,
          { strokeDasharray: len, strokeDashoffset: len },
          {
            strokeDashoffset: 0,
            duration: 0.95,
            delay: 0.25,
            ease: 'power3.out',
          },
        ),
      )
    }

    return () => {
      tweens.forEach((t) => t.kill())
    }
  }, [quotaAllocated, quotaTotal])

  // Auto-start prompt-kit reasoning stream once scrolled into view
  useEffect(() => {
    const el = reasoningSectionRef.current
    if (!el || autoStartedRef.current) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !autoStartedRef.current) {
          autoStartedRef.current = true
          setStreamTokenCount(0)
          setIsStreamingReasoning(true)
          observer.disconnect()
        }
      },
      { threshold: 0.2 },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  // Word-by-word streaming engine for prompt-kit Reasoning
  useEffect(() => {
    if (!isStreamingReasoning) return

    const total = reasoningScript.tokens.length
    if (streamTokenCount >= total) {
      // Calm settle beat before prompt-kit auto-collapses into the summary trigger
      const finishTimer = window.setTimeout(() => {
        setIsStreamingReasoning(false)
        setHasStreamedOnce(true)
      }, 850)
      return () => window.clearTimeout(finishTimer)
    }

    const timer = window.setTimeout(() => {
      setStreamTokenCount((prev) => Math.min(total, prev + 1))
    }, 42)

    return () => window.clearTimeout(timer)
  }, [isStreamingReasoning, streamTokenCount, reasoningScript.tokens.length])

  function handleReplayReasoning() {
    autoStartedRef.current = true
    setStreamTokenCount(0)
    setIsStreamingReasoning(true)
  }

  const displayedReasoning =
    streamTokenCount >= reasoningScript.tokens.length
      ? reasoningScript.fullText
      : reasoningScript.tokens.slice(0, streamTokenCount).join(' ')

  // Derive currently streaming trace step to keep cross-card focus highlights alive
  const currentStreamStepIdx = isStreamingReasoning
    ? reasoningScript.stepEndTokenIdx.findIndex(
        (endIdx) => streamTokenCount <= endIdx,
      )
    : -1
  const activeTraceEvent =
    currentStreamStepIdx >= 0 ? data.sample_trace[currentStreamStepIdx] : null
  const isReplanFocused = activeTraceEvent?.event_type === 'REPLAN'
  const isFraudHoldFocused =
    activeTraceEvent?.tool_name === 'propose_fraud_hold_and_report' ||
    activeTraceEvent?.tool_name === 'verify_bank_mutation'

  // Stepped-radius pie angles matching QuotaRadialBoard
  const gapDeg = quotaAllocated > 0 && quotaRemaining > 0 ? 4 : 0
  const allocSweep = Math.max(0, allocRatio * 360 - gapDeg)
  const allocStart = gapDeg / 2
  const allocEnd = allocStart + allocSweep
  const remStart = allocEnd + gapDeg
  const remEnd = 360 - gapDeg / 2
  const allocShift =
    activeSlice === 'allocated'
      ? sliceOffset(allocStart, allocEnd, 7)
      : { x: 0, y: 0 }
  const remShift =
    activeSlice === 'remaining'
      ? sliceOffset(remStart, remEnd, 7)
      : { x: 0, y: 0 }

  const fraud = data.sample_fraud_comparison
  const audit = data.sample_audit_diff
  const payloadKeys = Array.from(
    new Set([
      ...Object.keys(audit.agent_original_payload),
      ...Object.keys(audit.human_final_payload),
    ]),
  )

  return (
    <div className="min-h-dvh bg-canvas text-ink font-sans flex flex-col">
      {/* Clean Wayfarer Top Header Bar (matches AppShell.tsx) */}
      <header className="sticky top-0 z-30 border-b border-hairline bg-canvas/92 backdrop-blur-md pt-[env(safe-area-inset-top,0px)]">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6 sm:py-3.5 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              to="/"
              className="inline-flex min-h-11 shrink-0 items-center no-underline"
            >
              <BrandMark tone="light" size="sm" />
            </Link>
            <span
              aria-hidden="true"
              className="hidden h-4 w-px shrink-0 bg-hairline sm:inline-block"
            />
            <span className="hidden truncate text-sm font-medium text-ink-muted sm:inline-block">
              Tinjauan Juri · Mode Baca-Saja
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {!isLoading && isOffline && (
              <button
                type="button"
                onClick={handleRetry}
                className="t-press inline-flex min-h-11 items-center gap-2 rounded-full border border-hairline bg-surface px-4 text-xs sm:text-sm font-semibold text-ink hover:border-ink"
              >
                <RefreshCw
                  className="size-3.5 shrink-0"
                  strokeWidth={1.85}
                  aria-hidden="true"
                />
                <span className="hidden sm:inline">Perbarui</span>
              </button>
            )}

            <Link
              to="/dashboard"
              className="nav-btn-wipe t-press inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-5 text-xs sm:text-sm font-semibold text-white no-underline"
            >
              <span>Buka Dashboard</span>
              <ArrowRight
                className="nav-btn-arrow size-4 shrink-0"
                strokeWidth={2}
                aria-hidden="true"
              />
            </Link>
          </div>
        </div>
      </header>

      <main className="t-page-enter mx-auto w-full max-w-6xl flex-1 space-y-4 px-4 py-5 sm:px-6 sm:py-6 lg:space-y-6 lg:px-8 lg:py-8">
        {/* 1. Hero Bento Card (mirrors DashboardPage.tsx desktop hero + interactive QuotaRadialBoard dial) */}
        <section
          aria-labelledby="preview-hero-title"
          className="t-stagger-item grid grid-cols-1 items-center gap-6 rounded-[20px] border border-hairline bg-surface p-5 sm:p-7 lg:grid-cols-12 lg:gap-8 lg:rounded-[26px] lg:p-8"
          style={{ '--stagger-i': 0 } as React.CSSProperties}
        >
          <div className="space-y-5 lg:col-span-7">
            <div className="space-y-2">
              <h1
                id="preview-hero-title"
                className="font-sans text-[clamp(1.75rem,3.2vw,2.75rem)] font-bold leading-[1.08] tracking-[-0.03em] text-ink"
              >
                Tinjauan Audit Agen.
              </h1>
              <p className="text-sm font-medium leading-relaxed text-ink-muted">
                Tersisa{' '}
                <strong className="text-ink tabular-nums">
                  <CountUpNumber value={quotaRemaining} /> dari {quotaTotal} box
                </strong>{' '}
                kloter Sabtu Pagi ·{' '}
                <strong className="text-safe tabular-nums">
                  <CountUpNumber value={quotaAllocated} /> box sah
                </strong>{' '}
                aman,{' '}
                <strong className="text-risk tabular-nums">
                  {data.metrics.held_orders} struk
                </strong>{' '}
                ditahan.
              </p>
            </div>

            {/* Calm Rose Highlighted Sensitive Alert Card (exact DashboardPage pattern) */}
            <div className="flex flex-col gap-4 rounded-[18px] border border-risk-border bg-risk-bg p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
              <div className="flex items-start gap-3">
                <ShieldAlert
                  className="mt-0.5 size-5 shrink-0 text-risk"
                  strokeWidth={2}
                  aria-hidden="true"
                />
                <div className="space-y-0.5">
                  <p className="text-sm font-bold text-risk">
                    {data.metrics.held_orders} Struk Bermasalah Ditahan (
                    {formatIdr(fraud.claimed_amount_idr)})
                  </p>
                  <p className="text-xs font-medium leading-relaxed text-ink-muted">
                    Klaim atas nama {cleanDisplayName(fraud.sender_display_name)}{' '}
                    tidak cocok mutasi rekening dan belum memotong kuota loyang.
                  </p>
                </div>
              </div>

              <Link
                to="/dashboard"
                className="nav-btn-wipe t-press inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-ink px-6 py-2.5 text-sm font-semibold text-white no-underline whitespace-nowrap"
              >
                <span>Uji Langsung</span>
                <ArrowRight
                  className="nav-btn-arrow size-4"
                  strokeWidth={2}
                  aria-hidden="true"
                />
              </Link>
            </div>
          </div>

          {/* Right 5 cols: Interactive Stepped-Radius Quota Gauge (exact QuotaRadialBoard.tsx animation & hover) */}
          <div className="flex flex-col items-center justify-center lg:col-span-5">
            <div className="relative flex w-full max-w-[236px] items-center justify-center">
              <svg
                viewBox="0 0 260 260"
                className="h-auto w-full overflow-visible"
                role="img"
                aria-label={`Diagram kuota Sabtu Pagi: ${quotaAllocated} dari ${quotaTotal} box terisi, tersisa ${quotaRemaining} box`}
              >
                <circle
                  cx="130"
                  cy="130"
                  r="96"
                  fill="none"
                  stroke="#e2e8f0"
                  strokeWidth="1"
                  strokeDasharray="3 4"
                />
                <g ref={pieGroupRef}>
                  {quotaAllocated > 0 && (
                    <g
                      style={{
                        transform: `translate(${allocShift.x.toFixed(1)}px, ${allocShift.y.toFixed(1)}px)`,
                      }}
                      className="cursor-pointer transition-transform duration-200 ease-out"
                      onMouseEnter={() => setActiveSlice('allocated')}
                      onMouseLeave={() => setActiveSlice(null)}
                      onClick={() =>
                        setActiveSlice((prev) =>
                          prev === 'allocated' ? null : 'allocated',
                        )
                      }
                    >
                      <path
                        d={describeAnnularSector(
                          130,
                          130,
                          54,
                          96,
                          allocStart,
                          allocEnd,
                        )}
                        fill="#0f172a"
                        opacity={activeSlice === 'remaining' ? 0.55 : 1}
                        className="transition-opacity duration-200"
                      />
                    </g>
                  )}
                  {quotaRemaining > 0 && (
                    <g
                      style={{
                        transform: `translate(${remShift.x.toFixed(1)}px, ${remShift.y.toFixed(1)}px)`,
                      }}
                      className="cursor-pointer transition-transform duration-200 ease-out"
                      onMouseEnter={() => setActiveSlice('remaining')}
                      onMouseLeave={() => setActiveSlice(null)}
                      onClick={() =>
                        setActiveSlice((prev) =>
                          prev === 'remaining' ? null : 'remaining',
                        )
                      }
                    >
                      <path
                        d={describeAnnularSector(
                          130,
                          130,
                          54,
                          82,
                          remStart,
                          remEnd,
                        )}
                        fill="#e0f2fe"
                        stroke="#0369a1"
                        strokeWidth="1.5"
                        strokeDasharray="4 3"
                        opacity={activeSlice === 'allocated' ? 0.5 : 1}
                        className="transition-opacity duration-200"
                      />
                    </g>
                  )}
                  <path
                    ref={warnArcRef}
                    d={describeArcLine(130, 130, 104, remStart, remStart + 72)}
                    fill="none"
                    stroke="#96383e"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                  />
                </g>
              </svg>

              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center tabular-nums">
                {activeSlice === 'allocated' ? (
                  <>
                    <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-accent">
                      Dipesan
                    </span>
                    <span className="mt-0.5 font-sans text-3xl font-bold leading-none text-ink">
                      {quotaAllocated}
                    </span>
                    <span className="mt-1 text-[11px] font-semibold text-ink-muted">
                      {allocatedPct}% · dari {quotaTotal}
                    </span>
                  </>
                ) : activeSlice === 'remaining' ? (
                  <>
                    <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-accent">
                      Tersisa
                    </span>
                    <span className="mt-0.5 font-sans text-3xl font-bold leading-none text-ink">
                      {quotaRemaining}
                    </span>
                    <span className="mt-1 text-[11px] font-semibold text-ink-muted">
                      {remainingPct}% kosong
                    </span>
                  </>
                ) : (
                  <>
                    <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-ink-muted">
                      Sisa Box
                    </span>
                    <span className="mt-0.5 font-sans text-4xl font-bold leading-none tracking-[-0.04em] text-ink">
                      <CountUpNumber value={quotaRemaining} />
                    </span>
                    <span className="mt-1 text-[11px] font-semibold text-ink-muted">
                      {quotaAllocated}/{quotaTotal} terisi
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* 2. 7/5 Bento Row (mirrors QuotaRadialBoard + OrderFlowBoard clean layout) */}
        <section
          aria-label="Detail verifikasi struk dan jejak penalaran"
          className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-6"
        >
          {/* Left 7 cols: Perbandingan Struk & prompt-kit Reasoning Stream */}
          <div
            className="t-stagger-item space-y-5 rounded-[20px] border border-hairline bg-surface p-5 sm:rounded-[22px] sm:p-6 lg:col-span-7"
            style={{ '--stagger-i': 1 } as React.CSSProperties}
          >
            <header className="border-b border-hairline pb-4">
              <h2 className="text-base font-bold tracking-[-0.015em] text-ink">
                Verifikasi Struk &amp; Jejak Agen
              </h2>
              <p className="mt-0.5 text-xs font-medium text-ink-muted">
                {data.scenario_title}
              </p>
            </header>

            {/* Clean side-by-side comparison cards (pulses subtly while reasoning checks/holds fraud) */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div
                className={`space-y-1.5 rounded-[16px] border p-4 transition-all duration-300 ${
                  isFraudHoldFocused
                    ? 'border-accent/50 bg-surface shadow-[0_6px_18px_rgba(3,105,161,0.08)]'
                    : 'border-hairline bg-canvas'
                }`}
              >
                <span className="block text-[11px] font-semibold text-ink-muted">
                  Klaim Foto Struk · {fraud.claimed_reference_code}
                </span>
                <p className="text-sm font-bold text-ink">
                  {cleanDisplayName(fraud.sender_display_name)}{' '}
                  <span className="font-normal text-ink-muted tabular-nums">
                    ({fraud.sender_phone_masked})
                  </span>
                </p>
                <p className="font-sans text-xl font-bold tracking-[-0.02em] text-ink tabular-nums">
                  {formatIdr(fraud.claimed_amount_idr)}
                </p>
              </div>

              <div
                className={`space-y-1.5 rounded-[16px] border p-4 transition-all duration-300 ${
                  isFraudHoldFocused
                    ? 'border-risk bg-risk-bg ring-2 ring-risk/20 shadow-[0_6px_18px_rgba(150,56,62,0.12)]'
                    : 'border-risk-border bg-risk-bg/70'
                }`}
              >
                <span className="block text-[11px] font-semibold text-risk">
                  Catatan Mutasi Rekening
                </span>
                <p className="font-sans text-xl font-bold tracking-[-0.02em] text-risk tabular-nums">
                  Rp 0 ditemukan
                </p>
                <p className="text-xs leading-relaxed text-ink-muted">
                  {fraud.discrepancy_evidence}
                </p>
              </div>
            </div>

            {/* prompt-kit Reasoning: auto-opens while streaming, smoothly collapses on completion */}
            <div
              ref={reasoningSectionRef}
              className="space-y-3 rounded-[16px] border border-hairline bg-canvas/65 p-4"
            >
              <Reasoning isStreaming={isStreamingReasoning}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <ReasoningTrigger>
                    {isStreamingReasoning
                      ? 'Agen sedang menalar mutasi & kuota...'
                      : `Lihat penalaran agen (${data.sample_trace.length} langkah)`}
                  </ReasoningTrigger>

                  <button
                    type="button"
                    onClick={handleReplayReasoning}
                    className="t-press inline-flex min-h-8 items-center gap-1.5 rounded-full border border-hairline bg-surface px-3 text-[11px] font-semibold text-ink hover:border-ink"
                  >
                    <RotateCcw
                      className={`size-3 shrink-0 ${isStreamingReasoning ? 'animate-spin' : ''}`}
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                    <span>
                      {isStreamingReasoning ? 'Menalar...' : 'Putar Ulang'}
                    </span>
                  </button>
                </div>

                <ReasoningContent markdown>
                  {displayedReasoning}
                </ReasoningContent>
              </Reasoning>

              {/* Crisp outcome summary beneath Reasoning (visible once streaming completes) */}
              {hasStreamedOnce && !isStreamingReasoning && (
                <p className="t-panel-swap border-t border-hairline pt-3 text-xs sm:text-[13px] leading-relaxed text-ink">
                  <strong className="font-semibold text-safe">
                    Kesimpulan agen:
                  </strong>{' '}
                  {quotaAllocated} box dari 3 pembeli sah siap disetujui (sisa{' '}
                  {quotaRemaining} box), sementara {data.metrics.held_orders}{' '}
                  klaim {formatIdr(fraud.claimed_amount_idr)} ditahan 1-per-1
                  tanpa memotong stok dapur.
                </p>
              )}
            </div>
          </div>

          {/* Right 5 cols: Re-plan (synced live with reasoning stream), Audit Keputusan Pemilik & Metrik Ringkas */}
          <div
            className="t-stagger-item flex flex-col justify-between space-y-5 rounded-[20px] border border-hairline bg-surface p-5 sm:rounded-[22px] sm:p-6 lg:col-span-5"
            style={{ '--stagger-i': 2 } as React.CSSProperties}
          >
            <div className="space-y-5">
              <header className="border-b border-hairline pb-4">
                <h2 className="text-base font-bold tracking-[-0.015em] text-ink">
                  Audit Keputusan Pemilik
                </h2>
                <p className="mt-0.5 text-xs font-medium text-ink-muted">
                  Usulan agen tetap dikoreksi pemilik sebelum kunci stok
                </p>
              </header>

              {/* Calm adaptive re-plan box — illuminates cleanly when reasoning streams step 3 */}
              <div
                className={`space-y-1.5 rounded-[16px] border p-4 transition-all duration-300 ${
                  isReplanFocused
                    ? 'border-accent bg-accent-soft/65 ring-2 ring-accent/20 shadow-[0_8px_22px_rgba(3,105,161,0.12)]'
                    : 'border-accent/25 bg-accent-soft/35'
                }`}
              >
                <p className="text-xs font-bold text-accent">
                  Adaptasi Rencana (Re-plan)
                </p>
                <p className="text-xs leading-relaxed text-ink">
                  {data.replan_highlight}
                </p>
              </div>

              {/* Quiet HITL diff list (no nested card soup) */}
              <div className="divide-y divide-hairline">
                {payloadKeys.map((key) => {
                  const before = formatPayloadValue(
                    key,
                    audit.agent_original_payload[key],
                  )
                  const after = formatPayloadValue(
                    key,
                    audit.human_final_payload[key],
                  )
                  const fieldLabel = PAYLOAD_FIELD_LABELS[key] ?? key

                  return (
                    <div
                      key={key}
                      className="space-y-1 py-3 first:pt-0 last:pb-0"
                    >
                      <p className="text-xs font-semibold text-ink-muted">
                        {fieldLabel}
                      </p>
                      <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                        <span className="text-ink-muted line-through decoration-ink/30">
                          {before}
                        </span>
                        <span className="font-bold text-ink">{after}</span>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Clean 2-col metric strip at bottom (matches DashboardPage money strip) */}
            <dl className="grid grid-cols-2 divide-x divide-hairline overflow-hidden rounded-[14px] border border-hairline bg-canvas tabular-nums">
              <div className="p-3.5">
                <dt className="text-[11px] font-semibold text-ink-muted">
                  Langkah Agen
                </dt>
                <dd className="mt-0.5 text-base font-bold text-ink">
                  {data.metrics.steps_taken} / {data.metrics.max_steps}
                </dd>
              </div>
              <div className="p-3.5">
                <dt className="text-[11px] font-semibold text-ink-muted">
                  Total Token
                </dt>
                <dd className="mt-0.5 text-base font-bold text-ink">
                  <CountUpNumber value={data.metrics.total_tokens} />
                </dd>
              </div>
            </dl>
          </div>
        </section>

        {/* 3. Collapsible Technical Details for Judges (exact DashboardPage.tsx accordion pattern) */}
        <section
          aria-labelledby="preview-tech-heading"
          className="t-stagger-item overflow-hidden rounded-[14px] border border-hairline bg-surface"
          style={{ '--stagger-i': 3 } as React.CSSProperties}
        >
          <button
            type="button"
            id="preview-tech-heading"
            aria-expanded={techDrawerOpen}
            aria-controls="preview-tech-content"
            onClick={() => setTechDrawerOpen((prev) => !prev)}
            className="flex min-h-14 w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-subtle/60"
          >
            <div className="space-y-0.5">
              <span className="block text-sm font-semibold text-ink sm:text-base">
                Detail Teknis (untuk Juri)
              </span>
              <span className="block text-xs text-ink-muted tabular-nums">
                Sumber: {liveData ? 'Live API' : 'Cuplikan Lokal'} · Langkah:{' '}
                {data.metrics.steps_taken} / {data.metrics.max_steps} · Token:{' '}
                {data.metrics.total_tokens.toLocaleString('id-ID')}
              </span>
            </div>
            <ChevronDown
              className={`size-5 shrink-0 text-ink-muted transition-transform duration-200 ${
                techDrawerOpen ? 'rotate-180' : ''
              }`}
              strokeWidth={1.75}
              aria-hidden="true"
            />
          </button>

          {techDrawerOpen && (
            <div
              id="preview-tech-content"
              className="t-collapse-in grid grid-cols-1 gap-4 border-t border-hairline bg-canvas p-4 sm:grid-cols-2 sm:p-5 text-xs"
            >
              <div className="space-y-1.5">
                <span className="block font-semibold text-ink-muted">
                  agent_original_payload
                </span>
                <pre className="whitespace-pre-wrap break-words rounded-[12px] border border-hairline bg-surface p-3.5 font-mono text-[11px] text-ink">
                  {JSON.stringify(audit.agent_original_payload, null, 2)}
                </pre>
              </div>
              <div className="space-y-1.5">
                <span className="block font-semibold text-accent">
                  human_final_payload
                </span>
                <pre className="whitespace-pre-wrap break-words rounded-[12px] border border-accent/25 bg-surface p-3.5 font-mono text-[11px] text-ink">
                  {JSON.stringify(audit.human_final_payload, null, 2)}
                </pre>
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  )
}
