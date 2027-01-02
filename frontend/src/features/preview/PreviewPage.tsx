import { useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { ArrowRight, ChevronDown, RefreshCw } from 'lucide-react'
import { Link } from 'react-router-dom'
import { BrandMark } from '@/components/BrandMark'
import {
  FALLBACK_SHOWCASE,
  PREVIEW_SCENARIO_A_ORDERS,
} from '@/data/previewMock'
import { ApiError, apiFetch } from '@/lib/http'
import type { PreviewShowcaseResponse } from '@/types/api'
import { PreviewAuditPanels } from './PreviewAuditPanels'
import { PreviewHeroBento } from './PreviewHeroBento'
import { PreviewOrderBoard } from './PreviewOrderBoard'
import { buildReasoningMarkdown } from '@/lib/previewUtils'

export function PreviewPage() {
  const [liveData, setLiveData] = useState<PreviewShowcaseResponse | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isOffline, setIsOffline] = useState(false)
  const [offlineReason, setOfflineReason] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [techDrawerOpen, setTechDrawerOpen] = useState(false)

  const data = liveData ?? FALLBACK_SHOWCASE
  const reasoningScript = useMemo(
    () => buildReasoningMarkdown(data.sample_trace),
    [data.sample_trace],
  )

  const heldOrders = useMemo(
    () => PREVIEW_SCENARIO_A_ORDERS.filter((o) => o.status === 'HOLD_VERIFICATION'),
    [],
  )
  const verifiedOrders = useMemo(
    () => PREVIEW_SCENARIO_A_ORDERS.filter((o) => o.status === 'ALLOCATED'),
    [],
  )
  const verifiedRupiah = useMemo(
    () => verifiedOrders.reduce((sum, o) => sum + o.claimed_amount_idr, 0),
    [verifiedOrders],
  )

  const [isStreamingReasoning, setIsStreamingReasoning] = useState(false)
  const [streamTokenCount, setStreamTokenCount] = useState<number>(() => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return buildReasoningMarkdown(FALLBACK_SHOWCASE.sample_trace).tokens.length
    }
    return 0
  })

  const reasoningSectionRef = useRef<HTMLDivElement>(null)
  const autoStartedRef = useRef(false)

  function handleRetry() {
    setIsLoading(true)
    setIsOffline(false)
    setOfflineReason(null)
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
        setOfflineReason(null)
      })
      .catch((err) => {
        if (cancelled) return
        setLiveData(null)
        setIsOffline(true)
        setOfflineReason(
          err instanceof ApiError && err.status === 429
            ? 'Batas permintaan sementara tercapai (HTTP 429). Menampilkan data contoh lokal.'
            : 'Server tinjauan tidak terjangkau saat ini. Menampilkan data contoh lokal.',
        )
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })

    return () => {
      cancelled = true
      document.title = 'Ledgino'
    }
  }, [reloadKey])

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
      const finishTimer = window.setTimeout(() => {
        setIsStreamingReasoning(false)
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

  const quotaTotal = Math.max(1, data.metrics.quota_total)
  const quotaAllocated = Math.min(quotaTotal, data.metrics.quota_allocated)
  const quotaRemaining = Math.max(0, quotaTotal - quotaAllocated)

  const displayedReasoning =
    streamTokenCount >= reasoningScript.tokens.length
      ? reasoningScript.fullText
      : reasoningScript.tokens.slice(0, streamTokenCount).join(' ')

  const currentStreamStepIdx = isStreamingReasoning
    ? reasoningScript.stepEndTokenIdx.findIndex((endIdx) => streamTokenCount <= endIdx)
    : -1
  const activeTraceEvent =
    currentStreamStepIdx >= 0 ? data.sample_trace[currentStreamStepIdx] : null
  const isReplanFocused = activeTraceEvent?.event_type === 'REPLAN'
  const isFraudHoldFocused =
    activeTraceEvent?.tool_name === 'propose_fraud_hold_and_report' ||
    activeTraceEvent?.tool_name === 'verify_bank_mutation'

  const audit = data.sample_audit_diff

  return (
    <div className="min-h-dvh bg-canvas text-ink font-sans flex flex-col">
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
                aria-label="Perbarui data tinjauan"
                onClick={handleRetry}
                className="t-press inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full border border-hairline bg-surface px-3 sm:px-4 text-xs sm:text-sm font-semibold text-ink hover:border-ink"
              >
                <RefreshCw className="size-3.5 shrink-0" strokeWidth={1.85} aria-hidden="true" />
                <span className="sr-only sm:not-sr-only">Perbarui</span>
              </button>
            )}

            <Link
              to="/dashboard"
              className="nav-btn-wipe t-press inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-5 text-xs sm:text-sm font-semibold text-white no-underline"
            >
              <span>Buka Dashboard</span>
              <ArrowRight className="nav-btn-arrow size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      <main
        aria-busy={isLoading}
        className="t-page-enter mx-auto w-full max-w-6xl flex-1 space-y-4 px-4 py-5 sm:px-6 sm:py-6 lg:space-y-6 lg:px-8 lg:py-8"
      >
        {isLoading && (
          <div
            role="status"
            aria-live="polite"
            className="flex items-center gap-2.5 rounded-[14px] border border-hairline bg-surface px-4 py-3 text-xs font-medium text-ink-muted"
          >
            <RefreshCw className="size-3.5 animate-spin text-accent" aria-hidden="true" />
            <span>Memuat cuplikan tinjauan terbaru dari server...</span>
          </div>
        )}

        {!isLoading && isOffline && offlineReason && (
          <div
            role="status"
            aria-live="polite"
            className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-wait-border bg-wait-bg px-4 py-3 text-xs font-medium text-wait"
          >
            <span>{offlineReason}</span>
            <button
              type="button"
              onClick={handleRetry}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-wait-border bg-surface px-3.5 text-xs font-semibold text-ink hover:border-ink"
            >
              <RefreshCw className="size-3.5" aria-hidden="true" />
              <span>Coba Muat Ulang</span>
            </button>
          </div>
        )}

        <PreviewHeroBento
          data={data}
          quotaTotal={quotaTotal}
          quotaAllocated={quotaAllocated}
          quotaRemaining={quotaRemaining}
          verifiedRupiah={verifiedRupiah}
          verifiedOrdersCount={verifiedOrders.length}
        />

        <PreviewOrderBoard
          data={data}
          heldOrders={heldOrders}
          verifiedOrders={verifiedOrders}
          isFraudHoldFocused={isFraudHoldFocused}
        />

        <PreviewAuditPanels
          data={data}
          quotaAllocated={quotaAllocated}
          quotaRemaining={quotaRemaining}
          isStreamingReasoning={isStreamingReasoning}
          displayedReasoning={displayedReasoning}
          isReplanFocused={isReplanFocused}
          reasoningSectionRef={reasoningSectionRef}
          onReplayReasoning={handleReplayReasoning}
        />

        <section
          aria-labelledby="preview-tech-heading"
          className="t-stagger-item overflow-hidden rounded-[14px] border border-hairline bg-surface"
          style={{ '--stagger-i': 4 } as CSSProperties}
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
