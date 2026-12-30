import { useEffect, useMemo, useState } from 'react'
import { CheckCircle2, ShieldAlert } from 'lucide-react'
import { CountUpNumber } from '@/components/ui/CountUpNumber'
import { ApprovalsSkeleton } from '@/components/ui/SectionSkeletons'
import { useWorkspace } from '@/context/workspace-context'
import { apiFetch } from '@/lib/http'
import type {
  BatchMediumApprovalRequest,
  HighApprovalDecisionRequest,
  PendingApproval,
} from '@/types/api'
import { readNumber, readString } from './approvalHelpers'
import type { MediumEditState } from './approvalHelpers'
import { HighRiskReviewSection } from './HighRiskReviewSection'
import { MediumBatchApprovalSection } from './MediumBatchApprovalSection'

export function ApprovalsPage() {
  const { workspace, isLoading, isMockMode, errorMessage, refreshWorkspace } =
    useWorkspace()

  const [highReplies, setHighReplies] = useState<Record<string, string>>({})
  const [mediumEdits, setMediumEdits] = useState<
    Record<string, MediumEditState>
  >({})
  const [locallyDecidedIds, setLocallyDecidedIds] = useState<string[]>([])
  const [busyId, setBusyId] = useState<string | null>(null)
  const [batchBusy, setBatchBusy] = useState(false)
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error'
    text: string
  } | null>(null)

  useEffect(() => {
    document.title = 'Perlu Dicek | Ledgino'
    return () => {
      document.title = 'Ledgino'
    }
  }, [])

  const chatsById = useMemo(
    () => new Map((workspace?.chats ?? []).map((c) => [c.id, c])),
    [workspace?.chats],
  )
  const stocksById = useMemo(
    () => new Map((workspace?.stocks ?? []).map((s) => [s.id, s])),
    [workspace?.stocks],
  )
  const mutationsById = useMemo(
    () => new Map((workspace?.mutations ?? []).map((m) => [m.id, m])),
    [workspace?.mutations],
  )

  const pendingItems = useMemo(
    () =>
      (workspace?.pending_approvals ?? []).filter(
        (item) =>
          item.approval_status === 'PENDING' &&
          !locallyDecidedIds.includes(item.id),
      ),
    [locallyDecidedIds, workspace?.pending_approvals],
  )

  const highRiskItems = useMemo(
    () => pendingItems.filter((item) => item.risk_level === 'HIGH'),
    [pendingItems],
  )

  const mediumRiskItems = useMemo(
    () => pendingItems.filter((item) => item.risk_level === 'MEDIUM'),
    [pendingItems],
  )

  function getHighReply(item: PendingApproval): string {
    return (
      highReplies[item.id] ??
      readString(item.agent_proposed_payload, 'draft_hold_reply')
    )
  }

  function getMediumEdit(item: PendingApproval): MediumEditState {
    const existing = mediumEdits[item.id]
    if (existing) return existing
    const payload = item.agent_proposed_payload
    const defaultQty =
      item.tool_name === 'propose_reschedule_offer'
        ? readNumber(payload, 'offered_qty', 1)
        : readNumber(payload, 'allocated_qty', 1)
    const defaultReply =
      item.tool_name === 'propose_reschedule_offer'
        ? readString(payload, 'draft_offer_message')
        : readString(payload, 'draft_reply_message')

    return {
      selected: true,
      qty: defaultQty,
      kitchenNote: readString(payload, 'kitchen_note'),
      replyDraft: defaultReply,
    }
  }

  function updateMediumEdit(
    item: PendingApproval,
    patch: Partial<MediumEditState>,
  ) {
    const current = getMediumEdit(item)
    setMediumEdits((prev) => ({
      ...prev,
      [item.id]: { ...current, ...patch },
    }))
  }

  async function decideHighRisk(
    item: PendingApproval,
    action: HighApprovalDecisionRequest['action'],
  ) {
    if (busyId) return
    setBusyId(item.id)
    setFeedback(null)

    if (isMockMode) {
      setLocallyDecidedIds((prev) => [...prev, item.id])
      setFeedback({
        type: 'success',
        text:
          action === 'APPROVE_HOLD'
            ? 'Pesanan ditahan agar kuota aman dan bukti PDF siap diunduh di halaman Laporan.'
            : 'Saran penahanan diabaikan. Kuota dapur tidak berubah.',
      })
      setBusyId(null)
      return
    }

    try {
      await apiFetch(
        `/api/approvals/${encodeURIComponent(item.id)}/decide-high`,
        {
          method: 'POST',
          body: JSON.stringify({
            action,
            draft_hold_reply: getHighReply(item),
          } satisfies HighApprovalDecisionRequest),
        },
      )
      setFeedback({
        type: 'success',
        text:
          action === 'APPROVE_HOLD'
            ? 'Pesanan ditahan untuk verifikasi dan bukti PDF telah disiapkan di halaman Laporan.'
            : 'Saran penahanan diabaikan. Kuota stok tidak berubah.',
      })
      refreshWorkspace()
    } catch (err) {
      setFeedback({
        type: 'error',
        text:
          err instanceof Error
            ? `Gagal menyimpan keputusan: ${err.message}`
            : 'Gagal menyimpan keputusan.',
      })
    } finally {
      setBusyId(null)
    }
  }

  async function decideMediumBatch(action: 'APPROVE' | 'REJECT') {
    if (batchBusy) return
    const selectedItems = mediumRiskItems.filter(
      (item) => getMediumEdit(item).selected,
    )
    if (selectedItems.length === 0) {
      setFeedback({
        type: 'error',
        text: 'Pilih minimal satu pesanan terlebih dahulu.',
      })
      return
    }

    setBatchBusy(true)
    setFeedback(null)

    if (isMockMode) {
      setLocallyDecidedIds((prev) => [
        ...prev,
        ...selectedItems.map((i) => i.id),
      ])
      setFeedback({
        type: 'success',
        text:
          action === 'APPROVE'
            ? `${selectedItems.length} pesanan disetujui dan masuk ke Bon Masak di halaman Laporan.`
            : `${selectedItems.length} pesanan ditolak. Kuota dapur tetap utuh.`,
      })
      setBatchBusy(false)
      return
    }

    const payload: BatchMediumApprovalRequest = {
      decisions: selectedItems.map((item) => {
        const edit = getMediumEdit(item)
        return {
          approval_id: item.id,
          action,
          allocated_qty: edit.qty,
          target_stock_id: item.target_stock_id ?? undefined,
          kitchen_note: edit.kitchenNote,
          draft_reply_message: edit.replyDraft,
        }
      }),
    }

    try {
      await apiFetch('/api/approvals/batch-medium', {
        method: 'POST',
        body: JSON.stringify(payload),
      })
      setFeedback({
        type: 'success',
        text:
          action === 'APPROVE'
            ? `${selectedItems.length} pesanan disetujui dan masuk ke tiket masak.`
            : `${selectedItems.length} usulan diabaikan. Kuota stok tetap utuh.`,
      })
      refreshWorkspace()
    } catch (err) {
      setFeedback({
        type: 'error',
        text:
          err instanceof Error
            ? `Gagal memproses persetujuan: ${err.message}`
            : 'Gagal memproses persetujuan.',
      })
    } finally {
      setBatchBusy(false)
    }
  }

  const selectedMediumCount = mediumRiskItems.filter(
    (item) => getMediumEdit(item).selected,
  ).length

  const totalRemainingQuota = useMemo(
    () => (workspace?.stocks ?? []).reduce((sum, s) => sum + s.quota_remaining, 0),
    [workspace?.stocks],
  )

  const highPct =
    pendingItems.length > 0
      ? Math.round((highRiskItems.length / pendingItems.length) * 100)
      : 0
  const mediumPct = Math.max(0, 100 - highPct)

  return (
    <div className="space-y-4 lg:space-y-6 text-left">
      {/* 1. Compact Page Header + Quiet Remaining Box Badge */}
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
          {/* 2. Minimal Visual Queue Proportion Bar + 2 Tactile Jump Chips */}
          {pendingItems.length > 0 && (
            <section
              data-tour="approvals-queue"
              aria-label="Ringkasan Antrean Putusan"
              className="rounded-[20px] border border-hairline bg-surface p-4 space-y-3"
            >
              {/* Visual 2-Tone Proportional Queue Track */}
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

              {/* 2 Clean Icon + Number Chips (48px tall, 8px gap, minimal text) */}
              <div className="grid grid-cols-2 gap-2 tabular-nums">
                <a
                  href="#high-risk-heading"
                  className="t-press flex min-h-12 items-center justify-between gap-2 rounded-[14px] border border-risk-border bg-risk-bg/65 px-3.5 text-risk no-underline hover:bg-risk-bg"
                >
                  <span className="inline-flex items-center gap-2 text-xs font-bold">
                    <ShieldAlert className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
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
                    <CheckCircle2 className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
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
              role="status"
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
                getHighReply={getHighReply}
                onReplyChange={(id, value) =>
                  setHighReplies((prev) => ({ ...prev, [id]: value }))
                }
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
