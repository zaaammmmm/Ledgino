import { useEffect, useMemo, useState } from 'react'
import type { CSSProperties } from 'react'
import {
  AlertTriangle,
  Building2,
  Check,
  CheckCircle2,
  Minus,
  Plus,
  ReceiptText,
  ShieldAlert,
} from 'lucide-react'
import { formatIdr, formatSlotLabel } from '../components/DashboardBento/helpers'
import { CountUpNumber } from '../components/ui/CountUpNumber'
import { ApprovalsSkeleton } from '../components/ui/SectionSkeletons'
import { useWorkspace } from '../context/workspace-context'
import { apiFetch } from '../lib/http'
import type {
  BatchMediumApprovalRequest,
  HighApprovalDecisionRequest,
  PendingApproval,
} from '../types/api'

interface MediumEditState {
  selected: boolean
  qty: number
  kitchenNote: string
  replyDraft: string
}

function readString(obj: Record<string, unknown>, key: string): string {
  const val = obj[key]
  return typeof val === 'string' ? val : ''
}

function readNumber(
  obj: Record<string, unknown>,
  key: string,
  fallback = 1,
): number {
  const val = obj[key]
  return typeof val === 'number' && Number.isFinite(val) ? val : fallback
}

function friendlyAnomalyLabel(code: string): string {
  switch (code) {
    case 'AMOUNT_DISCREPANCY':
      return 'Nominal selisih'
    case 'DUPLICATE_CLAIM':
      return 'Struk ganda'
    case 'SUSPECTED_TAMPERING':
      return 'Struk mencurigakan'
    default:
      return 'Belum masuk e-wallet'
  }
}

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
      <header className="flex items-center justify-between gap-3 border-b border-hairline pb-3 lg:pb-5">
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
              {/* 3. HIGH-RISK INDIVIDUAL DECISION SECTION */}
              {highRiskItems.length > 0 && (
                <section
                  aria-labelledby="high-risk-heading"
                  className="space-y-3"
                >
                  <h2
                    id="high-risk-heading"
                    className="inline-flex items-center gap-2 text-base sm:text-lg font-bold text-risk"
                  >
                    <ShieldAlert className="size-4 sm:size-5 shrink-0" strokeWidth={2} aria-hidden="true" />
                    <span>Struk Bermasalah ({highRiskItems.length})</span>
                  </h2>

                  <ul className="space-y-4">
                    {highRiskItems.map((item, idx) => {
                      const chat = chatsById.get(item.chat_id)
                      const payload = item.agent_proposed_payload
                      const claimedAmount =
                        readNumber(payload, 'claimed_amount_idr', 0) ||
                        chat?.extracted_receipt_cache?.claimed_amount_idr ||
                        0
                      const anomalyCode =
                        readString(payload, 'anomaly_category') ||
                        'UNVERIFIED_MUTATION'
                      const isBusy = busyId === item.id
                      const cleanName = (chat?.sender_display_name ?? 'Pelanggan')
                        .replace(/\[.*?\]/g, '')
                        .trim()

                      return (
                        <li
                          key={item.id}
                          style={{ '--stagger-i': Math.min(idx, 8) } as CSSProperties}
                          className="t-stagger-item rounded-[20px] sm:rounded-[22px] border border-risk-border bg-surface overflow-hidden shadow-[0_10px_26px_rgba(15,23,42,0.05)]"
                        >
                          {/* Compact Single-Line Header */}
                          <div className="flex items-center justify-between gap-2 border-b border-risk-border bg-risk-bg px-4 py-3 sm:px-6">
                            <p className="truncate text-sm sm:text-base font-bold text-ink">
                              {cleanName}
                            </p>
                            <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-risk-border bg-surface px-2.5 py-0.5 text-[11px] font-bold text-risk">
                              <AlertTriangle className="size-3" aria-hidden="true" />
                              {friendlyAnomalyLabel(anomalyCode)}
                            </span>
                          </div>

                          <div className="p-4 sm:p-6 space-y-4">
                            {/* Side-by-Side 2-Col Visual Comparator + 1-Line Selisih Bar */}
                            <div className="overflow-hidden rounded-[16px] border border-hairline bg-surface">
                              <div className="grid grid-cols-2 divide-x divide-hairline tabular-nums">
                                {/* Left: Foto Struk */}
                                <div className="p-3.5 sm:p-4 space-y-1">
                                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-ink-muted">
                                    <ReceiptText className="size-3.5 shrink-0 text-ink" strokeWidth={1.9} aria-hidden="true" />
                                    Foto Struk
                                  </span>
                                  <p className="text-lg sm:text-xl font-bold leading-tight text-ink">
                                    {claimedAmount > 0
                                      ? formatIdr(claimedAmount)
                                      : '—'}
                                  </p>
                                  {chat?.extracted_receipt_cache
                                    ?.claimed_reference_code && (
                                    <p className="truncate text-[10px] font-medium text-ink-muted">
                                      {
                                        chat.extracted_receipt_cache
                                          .claimed_reference_code
                                      }
                                    </p>
                                  )}
                                </div>

                                {/* Right: Mutasi E-Wallet */}
                                <div className="p-3.5 sm:p-4 space-y-1 bg-risk-bg/35">
                                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-risk">
                                    <Building2 className="size-3.5 shrink-0" strokeWidth={1.9} aria-hidden="true" />
                                    Mutasi E-Wallet
                                  </span>
                                  <p className="text-lg sm:text-xl font-bold leading-tight text-risk">
                                    Rp 0
                                  </p>
                                  <p className="truncate text-[10px] font-semibold text-risk/85">
                                    Tidak tercatat
                                  </p>
                                </div>
                              </div>

                              {/* 1-Line Selisih Footer */}
                              {claimedAmount > 0 && (
                                <div className="flex items-center justify-between gap-2 border-t border-risk-border bg-risk-bg px-3.5 py-2.5 sm:px-4 tabular-nums">
                                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-risk">
                                    <AlertTriangle className="size-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
                                    Selisih
                                  </span>
                                  <span className="text-sm font-bold text-risk">
                                    −{formatIdr(claimedAmount)}
                                  </span>
                                </div>
                              )}
                            </div>

                            {/* Editable Reply */}
                            <div className="space-y-1.5">
                              <label
                                htmlFor={`high-reply-${item.id}`}
                                className="block text-xs font-semibold text-ink-muted"
                              >
                                Balasan ke Pembeli
                              </label>
                              <textarea
                                id={`high-reply-${item.id}`}
                                rows={2}
                                value={getHighReply(item)}
                                onChange={(e) =>
                                  setHighReplies((prev) => ({
                                    ...prev,
                                    [item.id]: e.target.value,
                                  }))
                                }
                                className="w-full rounded-[14px] border border-hairline bg-canvas px-3.5 py-2.5 text-xs sm:text-sm text-ink leading-relaxed focus:border-ink focus:bg-surface focus:outline-none"
                              />
                            </div>

                            {/* Tactile Click-Feel Decision Buttons (48px tall, 8px gap, scale 0.96 spring) */}
                            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                              <button
                                type="button"
                                disabled={busyId !== null}
                                onClick={() =>
                                  void decideHighRisk(item, 'APPROVE_HOLD')
                                }
                                className="t-press inline-flex min-h-12 flex-1 items-center justify-center rounded-full bg-ink px-5 text-sm font-semibold text-white shadow-[0_3px_0_rgba(2,6,23,0.3)] hover:bg-ink-hover active:shadow-none disabled:opacity-55"
                              >
                                {isBusy
                                  ? 'Menyimpan...'
                                  : 'Tahan & Buat Bukti PDF'}
                              </button>
                              <button
                                type="button"
                                disabled={busyId !== null}
                                onClick={() => void decideHighRisk(item, 'REJECT')}
                                className="t-press inline-flex min-h-12 w-full sm:w-auto items-center justify-center rounded-full border border-hairline bg-surface px-5 text-sm font-semibold text-ink shadow-[0_2px_0_rgba(15,23,42,0.08)] hover:border-ink/40 hover:bg-canvas active:shadow-none disabled:opacity-55 whitespace-nowrap"
                              >
                                Abaikan
                              </button>
                            </div>
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                </section>
              )}

              {/* 4. MEDIUM-RISK BATCH SECTION */}
              {mediumRiskItems.length > 0 && (
                <section
                  aria-labelledby="medium-risk-heading"
                  className="space-y-3"
                >
                  <h2
                    id="medium-risk-heading"
                    className="text-base sm:text-lg font-bold text-ink"
                  >
                    Siap Dimasak ({mediumRiskItems.length})
                  </h2>

                  <ul className="space-y-4">
                    {mediumRiskItems.map((item, idx) => {
                      const chat = chatsById.get(item.chat_id)
                      const stock = item.target_stock_id
                        ? stocksById.get(item.target_stock_id)
                        : undefined
                      const mutation = item.matched_mutation_id
                        ? mutationsById.get(item.matched_mutation_id)
                        : undefined
                      const edit = getMediumEdit(item)
                      const cleanName = (chat?.sender_display_name ?? 'Pelanggan')
                        .replace(/\[.*?\]/g, '')
                        .trim()

                      return (
                        <li
                          key={item.id}
                          style={{
                            '--stagger-i': Math.min(idx + highRiskItems.length, 8),
                          } as CSSProperties}
                          className={`t-stagger-item overflow-hidden rounded-[20px] sm:rounded-[22px] border bg-surface transition-colors ${
                            edit.selected
                              ? 'border-safe-border shadow-[0_10px_26px_rgba(15,23,42,0.04)]'
                              : 'border-hairline opacity-75'
                          }`}
                        >
                          {/* Green Header Bar + Checkbox Toggle */}
                          <div className="flex items-center justify-between gap-3 border-b border-safe-border/60 bg-safe-bg/65 px-4 py-3 sm:px-6">
                            <button
                              type="button"
                              onClick={() =>
                                updateMediumEdit(item, { selected: !edit.selected })
                              }
                              className="flex min-w-0 items-center gap-3 text-left"
                            >
                              <span
                                className={`flex size-6 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                                  edit.selected
                                    ? 'border-safe bg-safe text-white'
                                    : 'border-hairline bg-surface text-transparent'
                                }`}
                              >
                                <Check className="size-3.5" strokeWidth={2.5} aria-hidden="true" />
                              </span>
                              <div className="min-w-0">
                                <p className="truncate text-sm sm:text-base font-bold text-ink">
                                  {cleanName}
                                </p>
                                <p className="truncate text-xs font-medium text-ink-muted">
                                  {stock
                                    ? `${stock.menu_name} · ${formatSlotLabel(stock.po_slot)}`
                                    : 'Pesanan Siap Masak'}
                                </p>
                              </div>
                            </button>

                            {mutation && (
                              <div className="shrink-0 text-right tabular-nums">
                                <span className="block text-sm font-bold text-safe">
                                  +{formatIdr(mutation.amount_idr)}
                                </span>
                                <span className="block text-[10px] font-semibold text-ink-muted">
                                  Cocok e-wallet
                                </span>
                              </div>
                            )}
                          </div>

                          <div className="p-4 sm:p-6 space-y-4">
                            {/* Inline Quantity Stepper (48px thumb targets) */}
                            <div className="flex items-center justify-between gap-3 rounded-[14px] border border-hairline bg-canvas px-4 py-2.5">
                              <span className="text-xs sm:text-sm font-semibold text-ink">
                                Jumlah Porsi (Box)
                              </span>
                              <div className="flex items-center gap-2 tabular-nums">
                                <button
                                  type="button"
                                  aria-label="Kurangi jumlah box"
                                  onClick={() =>
                                    updateMediumEdit(item, {
                                      qty: Math.max(1, edit.qty - 1),
                                    })
                                  }
                                  className="t-press inline-flex size-12 items-center justify-center rounded-full border border-hairline bg-surface text-ink hover:border-ink"
                                >
                                  <Minus className="size-4" strokeWidth={2} aria-hidden="true" />
                                </button>
                                <span className="min-w-8 text-center text-base font-bold text-ink">
                                  {edit.qty}
                                </span>
                                <button
                                  type="button"
                                  aria-label="Tambah jumlah box"
                                  onClick={() =>
                                    updateMediumEdit(item, { qty: edit.qty + 1 })
                                  }
                                  className="t-press inline-flex size-12 items-center justify-center rounded-full border border-hairline bg-surface text-ink hover:border-ink"
                                >
                                  <Plus className="size-4" strokeWidth={2} aria-hidden="true" />
                                </button>
                              </div>
                            </div>

                            {/* Clean 2-Column Kitchen Note & Buyer Reply */}
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                              <div className="space-y-1.5">
                                <label
                                  htmlFor={`note-${item.id}`}
                                  className="block text-xs font-semibold text-ink"
                                >
                                  Catatan untuk Dapur
                                </label>
                                <input
                                  id={`note-${item.id}`}
                                  type="text"
                                  value={edit.kitchenNote}
                                  onChange={(e) =>
                                    updateMediumEdit(item, {
                                      kitchenNote: e.target.value,
                                    })
                                  }
                                  placeholder="Contoh: Sambal dipisah"
                                  className="w-full min-h-12 rounded-[14px] border border-hairline bg-canvas px-4 py-2 text-sm text-ink focus:border-ink focus:bg-surface focus:outline-none"
                                />
                              </div>

                              <div className="space-y-1.5">
                                <label
                                  htmlFor={`reply-${item.id}`}
                                  className="block text-xs font-semibold text-ink"
                                >
                                  Pesan Balasan ke Pembeli
                                </label>
                                <textarea
                                  id={`reply-${item.id}`}
                                  rows={2}
                                  value={edit.replyDraft}
                                  onChange={(e) =>
                                    updateMediumEdit(item, {
                                      replyDraft: e.target.value,
                                    })
                                  }
                                  className="w-full rounded-[14px] border border-hairline bg-canvas px-4 py-2.5 text-sm text-ink focus:border-ink focus:bg-surface focus:outline-none"
                                />
                              </div>
                            </div>
                          </div>
                        </li>
                      )
                    })}
                  </ul>

                  {/* Tactile Batch Confirmation Bar */}
                  <div className="rounded-[20px] sm:rounded-[22px] border border-hairline bg-surface p-4 sm:p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-sm font-semibold text-ink">
                      Terpilih{' '}
                      <strong className="text-safe tabular-nums">
                        {selectedMediumCount} dari {mediumRiskItems.length}
                      </strong>{' '}
                      pesanan siap dimasak
                    </p>

                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                      <button
                        type="button"
                        disabled={batchBusy || selectedMediumCount === 0}
                        onClick={() => void decideMediumBatch('REJECT')}
                        className="t-press inline-flex min-h-12 w-full sm:w-auto items-center justify-center rounded-full border border-hairline bg-surface px-5 py-2.5 text-sm font-semibold text-ink shadow-[0_2px_0_rgba(15,23,42,0.08)] hover:border-ink/40 hover:bg-canvas active:shadow-none disabled:opacity-45 whitespace-nowrap"
                      >
                        Tolak Pilihan
                      </button>
                      <button
                        type="button"
                        disabled={batchBusy || selectedMediumCount === 0}
                        onClick={() => void decideMediumBatch('APPROVE')}
                        className="t-press inline-flex min-h-12 w-full sm:w-auto items-center justify-center rounded-full bg-accent px-6 py-2.5 text-sm font-bold text-white shadow-[0_3px_0_rgba(7,89,133,0.32)] hover:bg-accent-hover active:shadow-none disabled:opacity-45 whitespace-nowrap"
                      >
                        {batchBusy
                          ? 'Menyimpan...'
                          : `Setujui & Masak (${selectedMediumCount})`}
                      </button>
                    </div>
                  </div>
                </section>
              )}
            </div>
          )}
        </>
      )}
    </div>
  )
}
