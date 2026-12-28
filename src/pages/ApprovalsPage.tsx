import { useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Minus,
  Plus,
  ReceiptText,
  ShieldAlert,
} from 'lucide-react'
import { formatIdr, formatSlotLabel } from '../components/DashboardBento/helpers'
import { CheckOrdersSubNav } from '../components/Layout/CheckOrdersSubNav'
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
            ? 'Pesanan ditahan agar kuota aman dan bukti PDF siap diunduh di Rekap.'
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
            ? 'Pesanan ditahan untuk verifikasi dan bukti PDF telah disiapkan di halaman Rekap.'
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
        text: 'Centang minimal satu pesanan terlebih dahulu.',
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
            ? `${selectedItems.length} pesanan disetujui dan masuk ke Bon Masak di halaman Rekap.`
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

  return (
    <div className="space-y-5">
      <header className="space-y-1">
        <h1 className="text-[clamp(1.5rem,2.2vw,1.875rem)] font-bold leading-tight tracking-[-0.02em] text-ink">
          Cek &amp; Pesan
        </h1>
        <p className="text-sm text-ink-muted">
          Bandingkan foto struk dengan rekening bank sebelum pesanan masuk ke
          dapur.
        </p>
      </header>

      <CheckOrdersSubNav />

      {isLoading && !workspace && (
        <div
          aria-live="polite"
          className="rounded-[14px] border border-hairline bg-surface px-4 py-3 text-sm text-ink-muted"
        >
          Memuat daftar yang perlu dicek...
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-risk-border bg-risk-bg px-4 py-3.5 text-sm text-risk"
        >
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={refreshWorkspace}
            className="min-h-11 rounded-[10px] bg-risk px-4 py-2 text-xs font-semibold text-white hover:bg-risk-hover"
          >
            Muat Ulang
          </button>
        </div>
      )}

      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          aria-live="polite"
          className={`flex items-start gap-2 rounded-[14px] border px-4 py-3.5 text-sm font-medium ${
            feedback.type === 'error'
              ? 'border-risk-border bg-risk-bg text-risk'
              : 'border-safe-border bg-safe-bg text-safe'
          }`}
        >
          {feedback.type === 'error' ? (
            <AlertTriangle className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          ) : (
            <CheckCircle2 className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {!isLoading && pendingItems.length === 0 ? (
        <div
          role="status"
          className="rounded-[18px] border border-hairline bg-surface px-6 py-12 text-center space-y-2"
        >
          <p className="text-base font-semibold text-ink">
            Semua pesanan sudah beres dicek
          </p>
          <p className="text-sm text-ink-muted">
            Jika ada pesan baru masuk, buka Beranda lalu tekan tombol cepat
            Asisten untuk mengeceknya.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* 1. Exception-First: High-Risk Visual Struk vs M-Banking Cards (1-per-1, NO Approve All) */}
          {highRiskItems.length > 0 && (
            <section aria-labelledby="high-risk-heading" className="space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <h2
                  id="high-risk-heading"
                  className="inline-flex items-center gap-2 text-base sm:text-lg font-bold text-risk"
                >
                  <ShieldAlert className="size-5 shrink-0" strokeWidth={1.9} aria-hidden="true" />
                  <span>Perlu Dicek Satu per Satu</span>
                </h2>
                <span className="rounded-full bg-risk px-2.5 py-0.5 text-xs font-bold tabular-nums text-white">
                  {highRiskItems.length}
                </span>
              </div>

              <ul className="space-y-4">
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

                  return (
                    <li
                      key={item.id}
                      className="rounded-[18px] border border-risk-border bg-risk-bg p-4 sm:p-5 space-y-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="text-base font-bold text-ink">
                            {chat?.sender_display_name ?? 'Pelanggan'}
                          </p>
                          <p className="text-xs text-ink-muted">
                            Perlu dipastikan dulu, belum tentu penipuan
                          </p>
                        </div>
                        <span className="rounded-[6px] bg-risk px-2.5 py-1 text-xs font-semibold text-white">
                          {friendlyAnomalyLabel(anomalyCode)}
                        </span>
                      </div>

                      {/* Visual side-by-side comparison: Foto Struk vs Rekening Bank */}
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="rounded-[14px] border border-hairline bg-surface p-4 space-y-1.5">
                          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted">
                            <ReceiptText className="size-4" strokeWidth={1.75} aria-hidden="true" />
                            <span>Di Foto Struk</span>
                          </p>
                          <p className="font-display text-2xl font-bold tabular-nums text-ink">
                            {claimedAmount > 0
                              ? formatIdr(claimedAmount)
                              : 'Belum terbaca'}
                          </p>
                          {chat?.extracted_receipt_cache
                            ?.claimed_reference_code && (
                            <p className="font-mono text-xs text-ink-muted">
                              Kode:{' '}
                              {
                                chat.extracted_receipt_cache
                                  .claimed_reference_code
                              }
                            </p>
                          )}
                        </div>

                        <div className="rounded-[14px] border border-risk-border bg-surface p-4 space-y-1.5">
                          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-risk">
                            <Building2 className="size-4" strokeWidth={1.75} aria-hidden="true" />
                            <span>Di Rekening Bank</span>
                          </p>
                          <p className="font-display text-xl font-bold text-risk">
                            Tidak Cocok
                          </p>
                          <p className="text-sm leading-relaxed text-ink">
                            {discrepancyEvidence}
                          </p>
                        </div>
                      </div>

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
                          className="w-full rounded-[10px] border border-input-border bg-surface px-3.5 py-2.5 text-sm text-ink leading-relaxed"
                        />
                      </div>

                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        <button
                          type="button"
                          disabled={busyId !== null}
                          onClick={() =>
                            void decideHighRisk(item, 'APPROVE_HOLD')
                          }
                          className="inline-flex min-h-12 w-full items-center justify-center rounded-[10px] bg-risk px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-risk-hover disabled:opacity-60"
                        >
                          {isBusy
                            ? 'Menyimpan...'
                            : 'Tahan Pesanan & Buat Bukti PDF'}
                        </button>
                        <button
                          type="button"
                          disabled={busyId !== null}
                          onClick={() => void decideHighRisk(item, 'REJECT')}
                          className="inline-flex min-h-12 w-full items-center justify-center rounded-[10px] border border-input-border bg-surface px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-subtle disabled:opacity-60"
                        >
                          Abaikan Saran
                        </button>
                      </div>
                    </li>
                  )
                })}
              </ul>
            </section>
          )}

          {/* 2. Medium-Risk Batch Cards (Ready to Cook) */}
          {mediumRiskItems.length > 0 && (
            <section
              aria-labelledby="medium-risk-heading"
              className="space-y-3.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2
                  id="medium-risk-heading"
                  className="text-base sm:text-lg font-bold text-ink"
                >
                  Uang Sudah Cocok (Siap Dimasak)
                </h2>
                <span className="rounded-full border border-safe-border bg-safe-bg px-2.5 py-0.5 text-xs font-bold tabular-nums text-safe">
                  {mediumRiskItems.length} pesanan
                </span>
              </div>

              <ul className="space-y-3.5">
                {mediumRiskItems.map((item) => {
                  const chat = chatsById.get(item.chat_id)
                  const stock = item.target_stock_id
                    ? stocksById.get(item.target_stock_id)
                    : undefined
                  const mutation = item.matched_mutation_id
                    ? mutationsById.get(item.matched_mutation_id)
                    : undefined
                  const edit = getMediumEdit(item)

                  return (
                    <li
                      key={item.id}
                      className="rounded-[18px] border border-hairline bg-surface p-4 sm:p-5 space-y-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <label className="inline-flex items-start gap-3">
                          <input
                            type="checkbox"
                            checked={edit.selected}
                            onChange={(e) =>
                              updateMediumEdit(item, {
                                selected: e.target.checked,
                              })
                            }
                            className="mt-1 size-5 accent-accent"
                          />
                          <div>
                            <p className="text-base font-bold text-ink">
                              {chat?.sender_display_name ?? 'Pelanggan'}
                            </p>
                            <p className="text-sm text-ink-muted">
                              {stock
                                ? `${stock.menu_name} · ${formatSlotLabel(stock.po_slot)}`
                                : 'Jadwal PO'}
                            </p>
                            {mutation && (
                              <p className="mt-0.5 text-xs font-semibold text-safe tabular-nums">
                                Uang masuk cocok: {formatIdr(mutation.amount_idr)}
                              </p>
                            )}
                          </div>
                        </label>

                        <span className="rounded-[6px] border border-safe-border bg-safe-bg px-2.5 py-1 text-xs font-semibold text-safe">
                          {item.tool_name === 'propose_reschedule_offer'
                            ? 'Tawarkan Pindah Jadwal'
                            : 'Siap Masak'}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
                        <div className="sm:col-span-5 space-y-1.5">
                          <span className="block text-xs font-semibold text-ink">
                            Jumlah Porsi (Box)
                          </span>
                          <div className="inline-flex items-center gap-3">
                            <button
                              type="button"
                              aria-label="Kurangi jumlah box"
                              onClick={() =>
                                updateMediumEdit(item, {
                                  qty: Math.max(1, edit.qty - 1),
                                })
                              }
                              className="inline-flex min-h-12 min-w-12 items-center justify-center rounded-[10px] border border-input-border bg-canvas text-ink hover:bg-subtle"
                            >
                              <Minus className="size-4" strokeWidth={2} aria-hidden="true" />
                            </button>
                            <span className="min-w-10 text-center font-display text-2xl font-bold tabular-nums text-ink">
                              {edit.qty}
                            </span>
                            <button
                              type="button"
                              aria-label="Tambah jumlah box"
                              onClick={() =>
                                updateMediumEdit(item, { qty: edit.qty + 1 })
                              }
                              className="inline-flex min-h-12 min-w-12 items-center justify-center rounded-[10px] border border-input-border bg-canvas text-ink hover:bg-subtle"
                            >
                              <Plus className="size-4" strokeWidth={2} aria-hidden="true" />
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
                            className="w-full min-h-12 rounded-[10px] border border-input-border bg-surface px-3.5 py-2 text-sm text-ink"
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
                          className="w-full rounded-[10px] border border-input-border bg-surface px-3.5 py-2.5 text-sm text-ink"
                        />
                      </div>
                    </li>
                  )
                })}
              </ul>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  disabled={batchBusy || selectedMediumCount === 0}
                  onClick={() => void decideMediumBatch('APPROVE')}
                  className="inline-flex min-h-13 w-full items-center justify-center rounded-[12px] bg-accent px-5 py-3 text-base font-bold text-white transition-colors hover:bg-accent-hover disabled:opacity-60"
                >
                  {batchBusy
                    ? 'Menyimpan...'
                    : `Setujui & Masak (${selectedMediumCount} Pesanan)`}
                </button>
                <button
                  type="button"
                  disabled={batchBusy || selectedMediumCount === 0}
                  onClick={() => void decideMediumBatch('REJECT')}
                  className="inline-flex min-h-13 w-full items-center justify-center rounded-[12px] border border-input-border bg-surface px-4 py-3 text-sm font-semibold text-ink transition-colors hover:bg-subtle disabled:opacity-60"
                >
                  Tolak yang Dicentang
                </button>
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  )
}
