import { useEffect } from 'react'
import { CheckCircle2, ShieldAlert } from 'lucide-react'
import { CountUpNumber } from '@/components/ui/CountUpNumber'
import { ApprovalsSkeleton } from '@/components/ui/SectionSkeletons'
import { useApprovalsDesk } from '@/hooks/approvals/useApprovalsDesk'
import { HighRiskReviewSection } from './HighRiskReviewSection'
import { MediumBatchApprovalSection } from './MediumBatchApprovalSection'

export function ApprovalsPage() {
  const {
    isLoading,
    errorMessage,
    refreshWorkspace,
    chatsById,
    stocksById,
    mutationsById,
    pendingItems,
    highRiskItems,
    mediumRiskItems,
    busyId,
    batchBusy,
    isSubmitting,
    feedback,
    selectedMediumCount,
    totalRemainingQuota,
    highPct,
    mediumPct,
    getHighReply,
    setHighReply,
    getMediumEdit,
    updateMediumEdit,
    decideHighRisk,
    decideMediumBatch,
  } = useApprovalsDesk()

  useEffect(() => {
    document.title = 'Perlu Dicek | Ledgino'
    return () => {
      document.title = 'Ledgino'
    }
  }, [])

  return (
    <div className="space-y-4 lg:space-y-6 text-left">
      <header
        data-tour="approvals-header"
        className="flex items-center justify-between gap-3 border-b border-hairline pb-3 lg:pb-5"
      >
        <h1 className="font-sans text-[clamp(1.55rem,3.2vw,2.5rem)] font-bold leading-[1.08] tracking-[-0.03em] text-ink">
          Meja Putusan.
        </h1>
        <span className="shrink-0 rounded-full border border-hairline bg-surface px-3 py-1 text-xs font-bold text-ink tabular-nums">
          <CountUpNumber value={totalRemainingQuota} /> box sisa
        </span>
      </header>

      {isLoading ? (
        <ApprovalsSkeleton />
      ) : (
        <>
          {pendingItems.length > 0 && (
            <section
              data-tour="approvals-queue"
              aria-label="Ringkasan Antrean Putusan"
              className="rounded-[20px] border border-hairline bg-surface p-4 space-y-3"
            >
              <div
                aria-hidden="true"
                className="flex h-2.5 w-full gap-1 overflow-hidden rounded-full bg-canvas p-[2px]"
              >
                {highRiskItems.length > 0 && (
                  <span
                    style={{ width: `${highPct}%` }}
                    className="h-full rounded-full bg-risk transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  />
                )}
                {mediumRiskItems.length > 0 && (
                  <span
                    style={{ width: `${mediumPct}%` }}
                    className="h-full rounded-full bg-safe transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  />
                )}
              </div>

              <div className="grid grid-cols-2 gap-2 tabular-nums">
                <a
                  href="#high-risk-heading"
                  className="t-press flex min-h-12 items-center justify-between gap-2 rounded-[14px] border border-risk-border bg-risk-bg/65 px-3.5 text-risk no-underline hover:bg-risk-bg"
                >
                  <span className="inline-flex items-center gap-2 text-xs font-bold">
                    <ShieldAlert
                      className="size-4 shrink-0"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                    <span>Ditahan</span>
                  </span>
                  <span className="font-sans text-xl font-bold leading-none">
                    <CountUpNumber value={highRiskItems.length} />
                  </span>
                </a>

                <a
                  href="#medium-risk-heading"
                  className="t-press flex min-h-12 items-center justify-between gap-2 rounded-[14px] border border-safe-border bg-safe-bg/65 px-3.5 text-safe no-underline hover:bg-safe-bg"
                >
                  <span className="inline-flex items-center gap-2 text-xs font-bold">
                    <CheckCircle2
                      className="size-4 shrink-0"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                    <span>Siap Masak</span>
                  </span>
                  <span className="font-sans text-xl font-bold leading-none">
                    <CountUpNumber value={mediumRiskItems.length} />
                  </span>
                </a>
              </div>
            </section>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-[18px] border border-risk-border bg-risk-bg px-5 py-4 text-sm text-risk"
            >
              <span>{errorMessage}</span>
              <button
                type="button"
                onClick={refreshWorkspace}
                className="min-h-11 w-full sm:w-auto rounded-full bg-ink px-5 py-2 text-xs font-semibold text-white shadow-[0_2px_0_rgba(2,6,23,0.3)] active:translate-y-[1px] active:shadow-none transition-all whitespace-nowrap"
              >
                Muat Ulang
              </button>
            </div>
          )}

          {feedback && (
            <div
              role={feedback.type === 'error' ? 'alert' : 'status'}
              className={`rounded-[16px] border px-4 py-3 text-sm font-semibold ${
                feedback.type === 'success'
                  ? 'border-safe-border bg-safe-bg text-safe'
                  : 'border-risk-border bg-risk-bg text-risk'
              }`}
            >
              {feedback.text}
            </div>
          )}

          {pendingItems.length === 0 ? (
            <div
              role="status"
              className="rounded-[20px] border border-hairline bg-surface p-6 text-center space-y-2"
            >
              <CheckCircle2
                className="mx-auto size-8 text-safe"
                strokeWidth={1.9}
                aria-hidden="true"
              />
              <p className="text-base font-bold text-ink">
                Semua pesanan sudah diputuskan
              </p>
              <p className="text-xs text-ink-muted">
                Tidak ada struk bermasalah atau tiket yang menunggu persetujuan.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              <HighRiskReviewSection
                items={highRiskItems}
                chatsById={chatsById}
                busyId={busyId}
                isAnyBusy={isSubmitting}
                getHighReply={getHighReply}
                onReplyChange={setHighReply}
                onDecide={(item, decision) => void decideHighRisk(item, decision)}
              />

              <MediumBatchApprovalSection
                items={mediumRiskItems}
                staggerOffset={highRiskItems.length}
                chatsById={chatsById}
                stocksById={stocksById}
                mutationsById={mutationsById}
                selectedCount={selectedMediumCount}
                batchBusy={batchBusy}
                isAnyBusy={isSubmitting}
                getMediumEdit={getMediumEdit}
                onUpdateEdit={updateMediumEdit}
                onDecideBatch={(decision) => void decideMediumBatch(decision)}
              />
            </div>
          )}
        </>
      )}
    </div>
  )
}
