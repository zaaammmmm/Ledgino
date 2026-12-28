import { useEffect, useMemo, useState } from 'react'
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
      return 'Nominal tidak sama'
    case 'DUPLICATE_CLAIM':
      return 'Struk sudah dipakai pesanan lain'
    case 'SUSPECTED_TAMPERING':
      return 'Foto struk perlu diperiksa ulang'
    default:
      return 'Uang belum masuk di rekening'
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

  const protectedRupiah = useMemo(() => {
    return highRiskItems.reduce((sum, item) => {
      const chat = chatsById.get(item.chat_id)
      const amt =
        readNumber(item.agent_proposed_payload, 'claimed_amount_idr', 0) ||
        chat?.extracted_receipt_cache?.claimed_amount_idr ||
        0
      return sum + amt
    }, 0)
  }, [highRiskItems, chatsById])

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

  const mediumTotalBoxes = mediumRiskItems.reduce(
    (sum, item) => sum + getMediumEdit(item).qty,
    0,
  )

  const totalRemainingQuota = useMemo(
    () => (workspace?.stocks ?? []).reduce((sum, s) => sum + s.quota_remaining, 0),
    [workspace?.stocks],
  )
  const totalKitchenQuota = useMemo(
    () => (workspace?.stocks ?? []).reduce((sum, s) => sum + s.quota_total, 0),
    [workspace?.stocks],
  )

  return (
    <div className="space-y-6 text-left">
      {/* 1. Page Header */}
      <header className="space-y-1.5 border-b border-hairline pb-6">
        <h1 className="font-sans text-[clamp(1.85rem,3.4vw,2.65rem)] font-bold leading-[1.06] tracking-[-0.03em] text-ink text-balance">
          Meja Putusan Pesanan.
        </h1>
        <p className="max-w-[56ch] text-sm sm:text-base font-medium text-ink-muted leading-relaxed">
          Tidak ada kuota yang terpotong otomatis sebelum Anda menekan tombol persetujuan di sini.
        </p>
      </header>

      {/* 2. Clean Wayfarer 3-Cell Hairline Metric Strip (Zero Dark-Pill Slop, High Signal, Minimal Text) */}
      {pendingItems.length > 0 && (
        <section
          aria-label="Ringkasan Antrean Putusan"
          className="grid grid-cols-1 divide-y divide-hairline overflow-hidden rounded-[22px] border border-hairline bg-surface sm:grid-cols-3 sm:divide-x sm:divide-y-0"
        >
          <a
            href="#high-risk-heading"
            className="flex items-center justify-between gap-3 px-5 py-4 transition-colors hover:bg-risk-bg/45 no-underline"
          >
            <div>
              <span className="block text-xs font-semibold text-risk">
                Struk Ditahan
              </span>
              <span className="mt-1 block font-sans text-3xl font-bold leading-none tabular-nums text-risk">
                {highRiskItems.length}
              </span>
            </div>
            <div className="text-right tabular-nums">
              <span className="block text-xs font-bold text-risk">
                {protectedRupiah > 0 ? formatIdr(protectedRupiah) : 'Rp 0'}
              </span>
              <span className="text-[11px] font-medium text-ink-muted">
                Cek 1-per-1
              </span>
            </div>
          </a>

          <a
            href="#medium-risk-heading"
            className="flex items-center justify-between gap-3 px-5 py-4 transition-colors hover:bg-accent-soft/35 no-underline"
          >
            <div>
              <span className="block text-xs font-semibold text-accent">
                Siap Masak
              </span>
              <span className="mt-1 block font-sans text-3xl font-bold leading-none tabular-nums text-ink">
                {mediumRiskItems.length}
              </span>
            </div>
            <div className="text-right tabular-nums">
              <span className="block text-xs font-bold text-accent">
                +{mediumTotalBoxes} box
              </span>
              <span className="text-[11px] font-medium text-ink-muted">
                Cocok bank
              </span>
            </div>
          </a>

          <div className="flex items-center justify-between gap-3 px-5 py-4">
            <div>
              <span className="block text-xs font-semibold text-ink-muted">
                Sisa Loyang
              </span>
              <span className="mt-1 block font-sans text-3xl font-bold leading-none tabular-nums text-ink">
                {totalRemainingQuota}
              </span>
            </div>
            <div className="text-right tabular-nums">
              <span className="block text-xs font-bold text-ink">
                dari {totalKitchenQuota} box
              </span>
              <span className="text-[11px] font-medium text-ink-muted">
                Total kuota
              </span>
            </div>
          </div>
        </section>
      )}

      {isLoading && !workspace && (
        <div
          aria-live="polite"
          className="rounded-[18px] border border-hairline bg-surface px-5 py-4 text-sm text-ink-muted"
        >
          Memuat daftar yang perlu dicek...
        </div>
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
          aria-live="polite"
          className={`flex items-start gap-2.5 rounded-[18px] border px-5 py-4 text-sm font-semibold ${
            feedback.type === 'error'
              ? 'border-risk-border bg-risk-bg text-risk'
              : 'border-safe-border bg-safe-bg text-safe'
          }`}
        >
          {feedback.type === 'error' ? (
            <AlertTriangle className="mt-0.5 size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
          ) : (
            <CheckCircle2 className="mt-0.5 size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {!isLoading && pendingItems.length === 0 ? (
        <div
          role="status"
          className="rounded-[22px] border border-hairline bg-surface p-8 space-y-2 text-left"
        >
          <p className="text-lg font-bold text-ink">
            Semua pesanan sudah beres diputuskan.
          </p>
          <p className="text-sm text-ink-muted">
            Tidak ada struk bermasalah atau usulan kuota yang menunggu persetujuan saat ini.
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {/* 3. HIGH-RISK SPOTLIGHT: Side-by-Side Struk vs Bank Comparator (1-per-1 Hard Gate) */}
          {highRiskItems.length > 0 && (
            <section aria-labelledby="high-risk-heading" className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <h2
                    id="high-risk-heading"
                    className="inline-flex items-center gap-2 text-lg font-bold text-risk"
                  >
                    <ShieldAlert className="size-5 shrink-0" strokeWidth={2} aria-hidden="true" />
                    <span>Perlu Putusan Satu per Satu ({highRiskItems.length})</span>
                  </h2>
                  <p className="text-xs font-medium text-ink-muted">
                    Data sensitif: bandingkan nominal di foto struk dengan mutasi rekening sebelum memutuskan
                  </p>
                </div>
              </div>

              <ul className="space-y-5">
                {highRiskItems.map((item) => {
                  const chat = chatsById.get(item.chat_id)
                  const payload = item.agent_proposed_payload
                  const claimedAmount =
                    readNumber(payload, 'claimed_amount_idr', 0) ||
                    chat?.extracted_receipt_cache?.claimed_amount_idr ||
                    0
                  const anomalyCode =
                    readString(payload, 'anomaly_category') ||
                    'UNVERIFIED_MUTATION'
                  const discrepancyEvidence =
                    readString(payload, 'discrepancy_evidence') ||
                    item.agent_reasoning
                  const isBusy = busyId === item.id
                  const cleanName = (chat?.sender_display_name ?? 'Pelanggan')
                    .replace(/\[.*?\]/g, '')
                    .trim()

                  return (
                    <li
                      key={item.id}
                      className="rounded-[22px] border border-risk-border bg-surface overflow-hidden shadow-[0_12px_30px_rgba(15,23,42,0.05)]"
                    >
                      {/* Top Soft-Rose Alert Header */}
                      <div className="flex flex-col gap-2 border-b border-risk-border bg-risk-bg px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                        <div>
                          <p className="text-base font-bold text-ink">
                            {cleanName}
                          </p>
                          <p className="text-xs font-medium text-ink-muted">
                            Perlu dipastikan terlebih dahulu sebelum kuota dipotong
                          </p>
                        </div>
                        <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-risk-border bg-surface px-3 py-1 text-xs font-bold text-risk">
                          <AlertTriangle className="size-3.5" aria-hidden="true" />
                          {friendlyAnomalyLabel(anomalyCode)}
                        </span>
                      </div>

                      <div className="p-5 sm:p-6 space-y-5">
                        {/* 3-Row Vertical Receipt vs Bank Audit Slip (Instant Top-to-Bottom Clarity) */}
                        <div className="overflow-hidden rounded-[16px] border border-hairline bg-canvas divide-y divide-hairline">
                          {/* Row 1: What the customer claimed */}
                          <div className="flex flex-col gap-1 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between bg-surface">
                            <div className="flex items-center gap-2.5">
                              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-canvas border border-hairline text-ink">
                                <ReceiptText className="size-4" strokeWidth={1.8} aria-hidden="true" />
                              </span>
                              <div>
                                <p className="text-xs font-semibold text-ink">
                                  Klaim di Foto Struk Pembeli
                                </p>
                                {chat?.extracted_receipt_cache
                                  ?.claimed_reference_code && (
                                  <p className="text-[11px] font-medium text-ink-muted tabular-nums">
                                    Kode Ref:{' '}
                                    {
                                      chat.extracted_receipt_cache
                                        .claimed_reference_code
                                    }
                                  </p>
                                )}
                              </div>
                            </div>
                            <p className="text-lg font-bold tabular-nums text-ink pl-10 sm:pl-0">
                              {claimedAmount > 0
                                ? formatIdr(claimedAmount)
                                : 'Belum terbaca'}
                            </p>
                          </div>

                          {/* Row 2: What the bank actually received */}
                          <div className="flex flex-col gap-1 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between bg-surface">
                            <div className="flex items-center gap-2.5">
                              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-risk-bg border border-risk-border text-risk">
                                <Building2 className="size-4" strokeWidth={1.8} aria-hidden="true" />
                              </span>
                              <div>
                                <p className="text-xs font-semibold text-ink">
                                  Uang Masuk di Rekening Bank
                                </p>
                                <p className="text-[11px] font-medium text-risk">
                                  Mutasi dengan kode tersebut tidak ditemukan
                                </p>
                              </div>
                            </div>
                            <p className="text-lg font-bold tabular-nums text-risk pl-10 sm:pl-0">
                              Rp 0
                            </p>
                          </div>

                          {/* Row 3: Crystal-clear discrepancy verdict */}
                          <div className="flex flex-col gap-2 bg-risk-bg/75 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                            <div className="flex items-start gap-2.5">
                              <AlertTriangle
                                className="mt-0.5 size-4 shrink-0 text-risk"
                                strokeWidth={2}
                                aria-hidden="true"
                              />
                              <p className="text-xs sm:text-sm font-semibold leading-snug text-risk">
                                {discrepancyEvidence}
                              </p>
                            </div>
                            {claimedAmount > 0 && (
                              <span className="inline-flex w-fit shrink-0 items-center rounded-full border border-risk-border bg-surface px-3 py-1 text-xs font-bold tabular-nums text-risk">
                                Selisih −{formatIdr(claimedAmount)}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Editable Polite Reply */}
                        <div className="space-y-1.5">
                          <label
                            htmlFor={`high-reply-${item.id}`}
                            className="block text-xs font-semibold text-ink"
                          >
                            Pesan sopan yang akan dikirim ke pembeli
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
                            className="w-full rounded-[14px] border border-hairline bg-canvas px-4 py-3 text-sm text-ink leading-relaxed focus:border-ink focus:bg-surface focus:outline-none"
                          />
                        </div>

                        {/* Tactile Click-Feel Decision Buttons */}
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center pt-1">
                          <button
                            type="button"
                            disabled={busyId !== null}
                            onClick={() =>
                              void decideHighRisk(item, 'APPROVE_HOLD')
                            }
                            className="inline-flex min-h-12 flex-1 items-center justify-center rounded-full bg-ink px-6 py-2.5 text-sm font-semibold text-white shadow-[0_3px_0_rgba(2,6,23,0.3)] hover:bg-ink-hover active:translate-y-[1px] active:shadow-none transition-all disabled:opacity-55"
                          >
                            {isBusy
                              ? 'Menyimpan...'
                              : 'Tahan Pesanan & Siapkan Bukti PDF'}
                          </button>
                          <button
                            type="button"
                            disabled={busyId !== null}
                            onClick={() => void decideHighRisk(item, 'REJECT')}
                            className="inline-flex min-h-12 w-full sm:w-auto items-center justify-center rounded-full border border-hairline bg-surface px-6 py-2.5 text-sm font-semibold text-ink shadow-[0_2px_0_rgba(15,23,42,0.08)] hover:border-ink/40 hover:bg-canvas active:translate-y-[1px] active:shadow-none transition-all disabled:opacity-55 whitespace-nowrap"
                          >
                            Abaikan Saran
                          </button>
                        </div>
                      </div>
                    </li>
                  )
                })}
              </ul>
            </section>
          )}

          {/* 4. MEDIUM-RISK BATCH SECTION: Editable Quota & Reply Cards */}
          {mediumRiskItems.length > 0 && (
            <section
              aria-labelledby="medium-risk-heading"
              className="space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <h2
                    id="medium-risk-heading"
                    className="text-lg font-bold text-ink"
                  >
                    Uang Sudah Cocok — Siap Dimasak ({mediumRiskItems.length})
                  </h2>
                  <p className="text-xs font-medium text-ink-muted">
                    Centang pesanan yang disetujui, ubah porsi bila perlu, lalu konfirmasi sekaligus
                  </p>
                </div>
              </div>

              <ul className="space-y-4">
                {mediumRiskItems.map((item) => {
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
                      className={`rounded-[22px] border bg-surface p-5 sm:p-6 space-y-5 transition-colors ${
                        edit.selected ? 'border-accent/45' : 'border-hairline opacity-75'
                      }`}
                    >
                      <div className="flex flex-col gap-3 border-b border-hairline pb-4 sm:flex-row sm:items-start sm:justify-between">
                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={edit.selected}
                          onClick={() =>
                            updateMediumEdit(item, { selected: !edit.selected })
                          }
                          className="flex items-start gap-3.5 text-left"
                        >
                          <span
                            aria-hidden="true"
                            className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-[8px] border transition-colors ${
                              edit.selected
                                ? 'border-accent bg-accent text-white'
                                : 'border-hairline bg-canvas text-transparent'
                            }`}
                          >
                            <Check className="size-4" strokeWidth={2.5} />
                          </span>
                          <div className="space-y-0.5">
                            <p className="text-base font-bold text-ink">
                              {cleanName}
                            </p>
                            <p className="text-sm font-medium text-ink-muted">
                              {stock
                                ? `${stock.menu_name} · ${formatSlotLabel(stock.po_slot)}`
                                : 'Jadwal PO'}
                            </p>
                            {mutation && (
                              <p className="text-xs font-bold text-accent tabular-nums">
                                Transfer cocok bank: {formatIdr(mutation.amount_idr)}
                              </p>
                            )}
                          </div>
                        </button>

                        <span className="inline-flex w-fit items-center rounded-full border border-accent/25 bg-accent-soft/60 px-3 py-1 text-xs font-semibold text-accent">
                          {item.tool_name === 'propose_reschedule_offer'
                            ? 'Tawarkan Pindah Jadwal'
                            : 'Siap Masuk Loyang'}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-12 sm:items-end">
                        {/* Tactile Circular Stepper */}
                        <div className="sm:col-span-5 space-y-1.5">
                          <span className="block text-xs font-semibold text-ink">
                            Jumlah Porsi (Box)
                          </span>
                          <div className="inline-flex items-center gap-3 rounded-full border border-hairline bg-canvas p-1.5">
                            <button
                              type="button"
                              aria-label="Kurangi jumlah box"
                              onClick={() =>
                                updateMediumEdit(item, {
                                  qty: Math.max(1, edit.qty - 1),
                                })
                              }
                              className="inline-flex size-10 items-center justify-center rounded-full border border-hairline bg-surface text-ink shadow-[0_2px_0_rgba(15,23,42,0.08)] hover:border-ink active:translate-y-[1px] active:shadow-none transition-all"
                            >
                              <Minus className="size-4" strokeWidth={2.2} aria-hidden="true" />
                            </button>
                            <span className="min-w-10 text-center font-sans text-2xl font-bold tabular-nums text-ink">
                              {edit.qty}
                            </span>
                            <button
                              type="button"
                              aria-label="Tambah jumlah box"
                              onClick={() =>
                                updateMediumEdit(item, { qty: edit.qty + 1 })
                              }
                              className="inline-flex size-10 items-center justify-center rounded-full border border-hairline bg-surface text-ink shadow-[0_2px_0_rgba(15,23,42,0.08)] hover:border-ink active:translate-y-[1px] active:shadow-none transition-all"
                            >
                              <Plus className="size-4" strokeWidth={2.2} aria-hidden="true" />
                            </button>
                          </div>
                        </div>

                        <div className="sm:col-span-7 space-y-1.5">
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
                          className="w-full rounded-[14px] border border-hairline bg-canvas px-4 py-3 text-sm text-ink focus:border-ink focus:bg-surface focus:outline-none"
                        />
                      </div>
                    </li>
                  )
                })}
              </ul>

              {/* Tactile Batch Confirmation Bar */}
              <div className="rounded-[22px] border border-hairline bg-surface p-4 sm:p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm font-semibold text-ink">
                  Terpilih{' '}
                  <strong className="text-accent tabular-nums">
                    {selectedMediumCount} dari {mediumRiskItems.length}
                  </strong>{' '}
                  pesanan siap diproses
                </p>

                <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                  <button
                    type="button"
                    disabled={batchBusy || selectedMediumCount === 0}
                    onClick={() => void decideMediumBatch('REJECT')}
                    className="inline-flex min-h-12 w-full sm:w-auto items-center justify-center rounded-full border border-hairline bg-surface px-5 py-2.5 text-sm font-semibold text-ink shadow-[0_2px_0_rgba(15,23,42,0.08)] hover:border-ink/40 hover:bg-canvas active:translate-y-[1px] active:shadow-none transition-all disabled:opacity-45 whitespace-nowrap"
                  >
                    Tolak Pilihan
                  </button>
                  <button
                    type="button"
                    disabled={batchBusy || selectedMediumCount === 0}
                    onClick={() => void decideMediumBatch('APPROVE')}
                    className="inline-flex min-h-12 w-full sm:w-auto items-center justify-center rounded-full bg-accent px-6 py-2.5 text-sm font-bold text-white shadow-[0_3px_0_rgba(7,89,133,0.32)] hover:bg-accent-hover active:translate-y-[1px] active:shadow-none transition-all disabled:opacity-45 whitespace-nowrap"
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
    </div>
  )
}
