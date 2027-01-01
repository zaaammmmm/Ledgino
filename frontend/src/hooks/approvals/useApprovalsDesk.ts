import { useMemo, useRef, useState } from 'react'
import { useWorkspace } from '@/hooks/useWorkspace'
import { readNumber, readString } from '@/lib/approvalHelpers'
import type { MediumEditState } from '@/lib/approvalHelpers'
import { apiFetch } from '@/lib/http'
import type {
  BatchMediumApprovalRequest,
  HighApprovalDecisionRequest,
  PendingApproval,
} from '@/types/api'

export interface ApprovalFeedback {
  type: 'success' | 'error'
  text: string
}

export function useApprovalsDesk() {
  const { workspace, isLoading, isMockMode, errorMessage, refreshWorkspace } =
    useWorkspace()

  const [highReplies, setHighReplies] = useState<Record<string, string>>({})
  const [mediumEdits, setMediumEdits] = useState<
    Record<string, MediumEditState>
  >({})
  const [locallyDecidedIds, setLocallyDecidedIds] = useState<string[]>([])
  const [busyId, setBusyId] = useState<string | null>(null)
  const [batchBusy, setBatchBusy] = useState(false)
  const [feedback, setFeedback] = useState<ApprovalFeedback | null>(null)
  const submittingRef = useRef(false)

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

  function setHighReply(id: string, value: string) {
    setHighReplies((prev) => ({ ...prev, [id]: value }))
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
    if (submittingRef.current || busyId !== null || batchBusy) return
    submittingRef.current = true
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
      submittingRef.current = false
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
      submittingRef.current = false
    }
  }

  async function decideMediumBatch(action: 'APPROVE' | 'REJECT') {
    if (submittingRef.current || busyId !== null || batchBusy) return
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

    submittingRef.current = true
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
      submittingRef.current = false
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
      submittingRef.current = false
    }
  }

  const selectedMediumCount = mediumRiskItems.filter(
    (item) => getMediumEdit(item).selected,
  ).length

  const totalRemainingQuota = useMemo(
    () =>
      (workspace?.stocks ?? []).reduce((sum, s) => sum + s.quota_remaining, 0),
    [workspace?.stocks],
  )

  const highPct =
    pendingItems.length > 0
      ? Math.round((highRiskItems.length / pendingItems.length) * 100)
      : 0
  const mediumPct = Math.max(0, 100 - highPct)

  return {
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
    isSubmitting: busyId !== null || batchBusy,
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
  }
}
