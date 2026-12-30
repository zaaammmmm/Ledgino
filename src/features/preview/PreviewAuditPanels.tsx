import type { CSSProperties, RefObject } from 'react'
import { RotateCcw } from 'lucide-react'
import { CountUpNumber } from '@/components/ui/CountUpNumber'
import {
  Reasoning,
  ReasoningContent,
  ReasoningTrigger,
} from '@/components/ui/reasoning'
import { PREVIEW_PAYLOAD_FIELD_LABELS } from '@/data/previewMock'
import type { PreviewShowcaseResponse } from '@/types/api'
import { cleanDisplayName, formatIdr, formatPayloadValue } from '@/lib/previewUtils'

interface PreviewAuditPanelsProps {
  data: PreviewShowcaseResponse
  quotaAllocated: number
  quotaRemaining: number
  isStreamingReasoning: boolean
  hasStreamedOnce: boolean
  displayedReasoning: string
  isReplanFocused: boolean
  isFraudHoldFocused: boolean
  reasoningSectionRef: RefObject<HTMLDivElement | null>
  onReplayReasoning: () => void
}

export function PreviewAuditPanels({
  data,
  quotaAllocated,
  quotaRemaining,
  isStreamingReasoning,
  hasStreamedOnce,
  displayedReasoning,
  isReplanFocused,
  isFraudHoldFocused,
  reasoningSectionRef,
  onReplayReasoning,
}: PreviewAuditPanelsProps) {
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
      aria-label="Detail verifikasi struk dan jejak penalaran"
      className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-6"
    >
      {/* Left 7 cols: Fraud comparison & prompt-kit Reasoning stream */}
      <div
        className="t-stagger-item space-y-5 rounded-[20px] border border-hairline bg-surface p-5 sm:rounded-[22px] sm:p-6 lg:col-span-7"
        style={{ '--stagger-i': 1 } as CSSProperties}
      >
        <header className="border-b border-hairline pb-4">
          <h2 className="text-base font-bold tracking-[-0.015em] text-ink">
            Verifikasi Struk &amp; Jejak Agen
          </h2>
          <p className="mt-0.5 text-xs font-medium text-ink-muted">
            {data.scenario_title}
          </p>
        </header>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div
            className={`space-y-1.5 rounded-[16px] border p-4 transition-all duration-300 ${
              isFraudHoldFocused
                ? 'border-accent/50 bg-surface shadow-[0_6px_18px_rgba(3,105,161,0.08)]'
                : 'border-hairline bg-canvas'
            }`}
          >
            <span className="block text-[11px] font-semibold text-ink-muted">
              Klaim Foto Struk Â· {fraud.claimed_reference_code}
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
                onClick={onReplayReasoning}
                className="t-press inline-flex min-h-8 items-center gap-1.5 rounded-full border border-hairline bg-surface px-3 text-[11px] font-semibold text-ink hover:border-ink"
              >
                <RotateCcw
                  className={`size-3 shrink-0 ${isStreamingReasoning ? 'animate-spin' : ''}`}
                  strokeWidth={2}
                  aria-hidden="true"
                />
                <span>{isStreamingReasoning ? 'Menalar...' : 'Putar Ulang'}</span>
              </button>
            </div>

            <ReasoningContent markdown>{displayedReasoning}</ReasoningContent>
          </Reasoning>

          {hasStreamedOnce && !isStreamingReasoning && (
            <p className="t-panel-swap border-t border-hairline pt-3 text-xs sm:text-[13px] leading-relaxed text-ink">
              <strong className="font-semibold text-safe">Kesimpulan agen:</strong>{' '}
              {quotaAllocated} box dari 3 pembeli sah siap disetujui (sisa{' '}
              {quotaRemaining} box), sementara {data.metrics.held_orders} klaim{' '}
              {formatIdr(fraud.claimed_amount_idr)} ditahan 1-per-1 tanpa memotong
              stok dapur.
            </p>
          )}
        </div>
      </div>

      {/* Right 5 cols: Re-plan + Owner audit diff + metrics */}
      <div
        className="t-stagger-item flex flex-col justify-between space-y-5 rounded-[20px] border border-hairline bg-surface p-5 sm:rounded-[22px] sm:p-6 lg:col-span-5"
        style={{ '--stagger-i': 2 } as CSSProperties}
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
