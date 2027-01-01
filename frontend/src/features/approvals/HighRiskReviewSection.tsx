import { useState, type CSSProperties } from 'react'
import { AlertTriangle, Building2, ReceiptText, ShieldAlert } from 'lucide-react'
import { formatIdr } from '@/lib/formatters'
import type { IncomingChatSummary, PendingApproval } from '@/types/api'
import { friendlyAnomalyLabel, readNumber, readString } from '@/lib/approvalHelpers'
import { ListPagination } from '@/components/ui/ListPagination'
import { usePagination } from '@/hooks/usePagination'

interface HighRiskReviewSectionProps {
  items: PendingApproval[]
  chatsById: Map<string, IncomingChatSummary>
  busyId: string | null
  isAnyBusy: boolean
  getHighReply: (item: PendingApproval) => string
  onReplyChange: (itemId: string, value: string) => void
  onDecide: (item: PendingApproval, decision: 'APPROVE_HOLD' | 'REJECT') => void
}

export function HighRiskReviewSection({
  items,
  chatsById,
  busyId,
  isAnyBusy,
  getHighReply,
  onReplyChange,
  onDecide,
}: HighRiskReviewSectionProps) {
  const [confirmRejectId, setConfirmRejectId] = useState<string | null>(null)
  const pagination = usePagination(items, 3)

  if (items.length === 0) return null

  return (
    <section aria-labelledby="high-risk-heading" className="space-y-3">
      <h2
        id="high-risk-heading"
        className="inline-flex items-center gap-2 text-base sm:text-lg font-bold text-risk"
      >
        <ShieldAlert className="size-4 sm:size-5 shrink-0" strokeWidth={2} aria-hidden="true" />
        <span>Struk Bermasalah ({items.length})</span>
      </h2>

      <ul className="space-y-4">
        {pagination.pageItems.map((item, idx) => {
          const chat = chatsById.get(item.chat_id)
          const payload = item.agent_proposed_payload
          const claimedAmount =
            readNumber(payload, 'claimed_amount_idr', 0) ||
            chat?.extracted_receipt_cache?.claimed_amount_idr ||
            0
          const anomalyCode =
            readString(payload, 'anomaly_category') || 'UNVERIFIED_MUTATION'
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
                <div className="overflow-hidden rounded-[16px] border border-hairline bg-surface">
                  <div className="grid grid-cols-2 divide-x divide-hairline tabular-nums">
                    <div className="p-3.5 sm:p-4 space-y-1">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-ink-muted">
                        <ReceiptText className="size-3.5 shrink-0 text-ink" strokeWidth={1.9} aria-hidden="true" />
                        Foto Struk
                      </span>
                      <p className="text-lg sm:text-xl font-bold leading-tight text-ink">
                        {claimedAmount > 0 ? formatIdr(claimedAmount) : '-'}
                      </p>
                      {chat?.extracted_receipt_cache?.claimed_reference_code && (
                        <p className="truncate text-[10px] font-medium text-ink-muted">
                          {chat.extracted_receipt_cache.claimed_reference_code}
                        </p>
                      )}
                    </div>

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
                    onChange={(e) => onReplyChange(item.id, e.target.value)}
                    className="w-full rounded-[14px] border border-hairline bg-canvas px-3.5 py-2.5 text-xs sm:text-sm text-ink leading-relaxed focus:border-ink focus:bg-surface focus:outline-none"
                  />
                </div>

                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <button
                    type="button"
                    disabled={isAnyBusy}
                    onClick={() => {
                      setConfirmRejectId(null)
                      onDecide(item, 'APPROVE_HOLD')
                    }}
                    className="t-press inline-flex min-h-12 flex-1 items-center justify-center rounded-full bg-ink px-5 text-sm font-semibold text-white shadow-[0_3px_0_rgba(2,6,23,0.3)] hover:bg-ink-hover active:shadow-none disabled:opacity-55"
                  >
                    {isBusy ? 'Menyimpan...' : 'Tahan & Buat Bukti PDF'}
                  </button>
                  {confirmRejectId === item.id ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={isAnyBusy}
                        onClick={() => {
                          setConfirmRejectId(null)
                          onDecide(item, 'REJECT')
                        }}
                        className="t-press inline-flex min-h-12 flex-1 sm:flex-none items-center justify-center rounded-full bg-risk px-5 text-sm font-semibold text-white hover:bg-risk-hover disabled:opacity-55 whitespace-nowrap"
                      >
                        Yakin Abaikan?
                      </button>
                      <button
                        type="button"
                        disabled={isAnyBusy}
                        onClick={() => setConfirmRejectId(null)}
                        className="t-press inline-flex min-h-12 items-center justify-center rounded-full border border-hairline bg-surface px-4 text-sm font-semibold text-ink hover:border-ink/40 disabled:opacity-55 whitespace-nowrap"
                      >
                        Batal
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={isAnyBusy}
                      onClick={() => setConfirmRejectId(item.id)}
                      className="t-press inline-flex min-h-12 w-full sm:w-auto items-center justify-center rounded-full border border-hairline bg-surface px-5 text-sm font-semibold text-ink shadow-[0_2px_0_rgba(15,23,42,0.08)] hover:border-ink/40 hover:bg-canvas active:shadow-none disabled:opacity-55 whitespace-nowrap"
                    >
                      Abaikan
                    </button>
                  )}
                </div>
              </div>
            </li>
          )
        })}
      </ul>

      <div className="overflow-hidden rounded-[18px] border border-hairline bg-surface">
        <ListPagination
          page={pagination.page}
          totalPages={pagination.totalPages}
          totalItems={pagination.totalItems}
          startIndex={pagination.startIndex}
          endIndex={pagination.endIndex}
          onPageChange={pagination.setPage}
          itemLabel="struk bermasalah"
          className="border-t-0"
        />
      </div>
    </section>
  )
}
