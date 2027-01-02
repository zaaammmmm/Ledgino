import { useState } from 'react'
import type { CSSProperties, RefObject } from 'react'
import { AlertTriangle, CheckCircle2, RefreshCw, RotateCcw, Wrench } from 'lucide-react'
import { CountUpNumber } from '@/components/ui/CountUpNumber'
import {
  Reasoning,
  ReasoningContent,
  ReasoningTrigger,
} from '@/components/ui/reasoning'
import {
  PREVIEW_DEFAULT_CHECK_PROMPT,
  PREVIEW_EVENT_LABELS,
  PREVIEW_PAYLOAD_FIELD_LABELS,
} from '@/data/previewMock'
import type { PreviewShowcaseResponse } from '@/types/api'
import { formatClock, formatIdr, formatPayloadValue } from '@/lib/previewUtils'

interface PreviewAuditPanelsProps {
  data: PreviewShowcaseResponse
  quotaAllocated: number
  quotaRemaining: number
  isStreamingReasoning: boolean
  displayedReasoning: string
  isReplanFocused: boolean
  reasoningSectionRef: RefObject<HTMLDivElement | null>
  onReplayReasoning: () => void
}

export function PreviewAuditPanels({
  data,
  quotaAllocated,
  quotaRemaining,
  isStreamingReasoning,
  displayedReasoning,
  isReplanFocused,
  reasoningSectionRef,
  onReplayReasoning,
}: PreviewAuditPanelsProps) {
  const [traceOpen, setTraceOpen] = useState(true)
  const fraud = data.sample_fraud_comparison
  const audit = data.sample_audit_diff
  const payloadKeys = Array.from(
    new Set([
      ...Object.keys(audit.agent_original_payload),
      ...Object.keys(audit.human_final_payload),
    ]),
  )

  return (
    <section
      aria-label="Konsol pemeriksaan agen AI dan audit keputusan pemilik"
      className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start lg:gap-6"
    >
      {/* Left 7 cols: Agent check console mirroring FirstLoginCheckConsole */}
      <div
        className="t-stagger-item space-y-4 rounded-[20px] border border-hairline bg-surface p-5 sm:rounded-[22px] sm:p-6 lg:col-span-7"
        style={{ '--stagger-i': 2 } as CSSProperties}
      >
        <header className="flex flex-wrap items-start justify-between gap-3 border-b border-hairline pb-4">
          <div className="space-y-0.5">
            <h2 className="text-base font-bold tracking-[-0.015em] text-ink">
              Pemeriksaan Agen AI
            </h2>
            <p className="text-xs font-medium text-ink-muted">
              {data.scenario_title}
            </p>
          </div>
          <span className="inline-flex shrink-0 items-center rounded-full border border-safe-border bg-safe-bg px-2.5 py-1 text-[11px] font-semibold text-safe">
            Selesai
          </span>
        </header>

        {/* Owner Prompt Bubble — identical pattern to FirstLoginCheckConsole */}
        <div className="flex justify-end">
          <div className="max-w-[94%] rounded-[18px] rounded-br-[6px] bg-ink px-4 py-3 text-xs sm:text-sm leading-relaxed text-white sm:max-w-[85%]">
            <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.06em] text-on-night-muted">
              Perintah Pemilik
            </p>
            <p>{PREVIEW_DEFAULT_CHECK_PROMPT}</p>
          </div>
        </div>

        {/* Assistant Reasoning + Structured Tool Trace (single unified block, zero duplication) */}
        <div
          ref={reasoningSectionRef}
          className="space-y-3.5 rounded-[16px] border border-hairline bg-canvas/65 p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-ink">Asisten Ledgino</span>
            <button
              type="button"
              onClick={() => {
                setTraceOpen(true)
                onReplayReasoning()
              }}
              className="t-press inline-flex min-h-11 items-center gap-1.5 rounded-full border border-hairline bg-surface px-3.5 text-xs font-semibold text-ink hover:border-ink"
            >
              <RotateCcw
                className={`size-3 shrink-0 ${isStreamingReasoning ? 'animate-spin' : ''}`}
                strokeWidth={2}
                aria-hidden="true"
              />
              <span>{isStreamingReasoning ? 'Menalar...' : 'Putar Ulang'}</span>
            </button>
          </div>

          <Reasoning
            isStreaming={isStreamingReasoning}
            open={isStreamingReasoning || traceOpen}
            onOpenChange={setTraceOpen}
          >
            <ReasoningTrigger>
              {isStreamingReasoning
                ? 'Agen sedang menalar mutasi & kuota...'
                : `Lihat proses agen (${data.sample_trace.length} jejak · ${data.metrics.steps_taken}/${data.metrics.max_steps} langkah)`}
            </ReasoningTrigger>

            {isStreamingReasoning ? (
              <ReasoningContent markdown>{displayedReasoning}</ReasoningContent>
            ) : (
              <ReasoningContent>
                <ol className="space-y-2">
                  {data.sample_trace.map((ev) => {
                    const isReplan = ev.event_type === 'REPLAN'
                    const isFailed = ev.event_type === 'RUN_FAILED'
                    const isQueued = ev.event_type === 'PROPOSAL_QUEUED'

                    return (
                      <li
                        key={ev.seq}
                        className={`space-y-1 rounded-[12px] border p-3 text-xs ${
                          isReplan
                            ? 'border-info-border bg-info-bg/75'
                            : isFailed
                              ? 'border-risk-border bg-risk-bg'
                              : isQueued
                                ? 'border-safe-border/75 bg-safe-bg/60'
                                : 'border-hairline bg-surface'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {isReplan ? (
                              <RefreshCw
                                className="size-3.5 shrink-0 text-info"
                                aria-hidden="true"
                              />
                            ) : isFailed ? (
                              <AlertTriangle
                                className="size-3.5 shrink-0 text-risk"
                                aria-hidden="true"
                              />
                            ) : ev.tool_name ? (
                              <Wrench
                                className="size-3.5 shrink-0 text-accent"
                                aria-hidden="true"
                              />
                            ) : (
                              <CheckCircle2
                                className="size-3.5 shrink-0 text-safe"
                                aria-hidden="true"
                              />
                            )}
                            <span className="font-semibold text-ink">
                              {PREVIEW_EVENT_LABELS[ev.event_type] ?? ev.event_type}
                            </span>
                            <span className="font-mono text-[11px] text-ink-muted tabular-nums">
                              #{ev.seq} · L{ev.step}
                            </span>
                            {ev.tool_name && (
                              <code className="rounded-[6px] border border-hairline bg-canvas px-1.5 py-0.5 font-mono text-[11px] text-ink">
                                {ev.tool_name}
                              </code>
                            )}
                          </div>
                          <time
                            dateTime={ev.timestamp}
                            className="font-mono text-[11px] text-ink-muted tabular-nums"
                          >
                            {formatClock(ev.timestamp)}
                          </time>
                        </div>
                        <p className="leading-relaxed text-ink">{ev.summary}</p>
                      </li>
                    )
                  })}
                </ol>
              </ReasoningContent>
            )}
          </Reasoning>

          <p className="border-t border-hairline pt-3 text-xs sm:text-[13px] leading-relaxed text-ink">
            <strong className="font-semibold text-safe">Kesimpulan agen:</strong>{' '}
            {quotaAllocated} box dari 3 pembeli sah siap disetujui (sisa{' '}
            {quotaRemaining} box), sementara {data.metrics.held_orders} klaim{' '}
            {formatIdr(fraud.claimed_amount_idr)} ditahan 1-per-1 tanpa memotong
            stok dapur.
          </p>
        </div>
      </div>

      {/* Right 5 cols: Re-plan + Owner audit diff + metrics */}
      <div
        className="t-stagger-item space-y-5 rounded-[20px] border border-hairline bg-surface p-5 sm:rounded-[22px] sm:p-6 lg:col-span-5"
        style={{ '--stagger-i': 3 } as CSSProperties}
      >
        <header className="border-b border-hairline pb-4">
          <h2 className="text-base font-bold tracking-[-0.015em] text-ink">
            Audit Keputusan Pemilik
          </h2>
          <p className="mt-0.5 text-xs font-medium text-ink-muted">
            Contoh suntingan pemilik pada pesanan Ibu Ratna sebelum kunci stok
          </p>
        </header>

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

        <div className="divide-y divide-hairline">
          {payloadKeys.map((key) => {
            const before = formatPayloadValue(
              key,
              audit.agent_original_payload[key],
            )
            const after = formatPayloadValue(key, audit.human_final_payload[key])
            const fieldLabel = PREVIEW_PAYLOAD_FIELD_LABELS[key] ?? key

            return (
              <div key={key} className="space-y-1 py-3 first:pt-0 last:pb-0">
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
  )
}
