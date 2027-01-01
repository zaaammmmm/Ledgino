import { useState, type CSSProperties } from 'react'
import { Check, Minus, Plus } from 'lucide-react'
import { formatIdr, formatSlotLabel } from '@/lib/formatters'
import type {
  BankMutation,
  IncomingChatSummary,
  KitchenStock,
  PendingApproval,
} from '@/types/api'
import type { MediumEditState } from '@/lib/approvalHelpers'
import { ListPagination } from '@/components/ui/ListPagination'
import { usePagination } from '@/hooks/usePagination'

interface MediumBatchApprovalSectionProps {
  items: PendingApproval[]
  staggerOffset: number
  chatsById: Map<string, IncomingChatSummary>
  stocksById: Map<string, KitchenStock>
  mutationsById: Map<string, BankMutation>
  selectedCount: number
  batchBusy: boolean
  isAnyBusy: boolean
  getMediumEdit: (item: PendingApproval) => MediumEditState
  onUpdateEdit: (item: PendingApproval, patch: Partial<MediumEditState>) => void
  onDecideBatch: (decision: 'APPROVE' | 'REJECT') => void
}

export function MediumBatchApprovalSection({
  items,
  staggerOffset,
  chatsById,
  stocksById,
  mutationsById,
  selectedCount,
  batchBusy,
  isAnyBusy,
  getMediumEdit,
  onUpdateEdit,
  onDecideBatch,
}: MediumBatchApprovalSectionProps) {
  const [confirmReject, setConfirmReject] = useState(false)
  const pagination = usePagination(items, 5)

  if (items.length === 0) return null

  return (
    <section aria-labelledby="medium-risk-heading" className="space-y-3">
      <h2
        id="medium-risk-heading"
        className="text-base sm:text-lg font-bold text-ink"
      >
        Siap Dimasak ({items.length})
      </h2>

      <ul className="space-y-4">
        {pagination.pageItems.map((item, idx) => {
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
              style={{ '--stagger-i': Math.min(idx + staggerOffset, 8) } as CSSProperties}
              className={`t-stagger-item overflow-hidden rounded-[20px] sm:rounded-[22px] border bg-surface transition-colors ${
                edit.selected
                  ? 'border-safe-border shadow-[0_10px_26px_rgba(15,23,42,0.04)]'
                  : 'border-hairline opacity-75'
              }`}
            >
              <div className="flex items-center justify-between gap-3 border-b border-safe-border/60 bg-safe-bg/65 px-4 py-3 sm:px-6">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={edit.selected}
                  onClick={() => onUpdateEdit(item, { selected: !edit.selected })}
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
                <div className="flex items-center justify-between gap-3 rounded-[14px] border border-hairline bg-canvas px-4 py-2.5">
                  <span className="text-xs sm:text-sm font-semibold text-ink">
                    Jumlah Porsi (Box)
                  </span>
                  <div className="flex items-center gap-2 tabular-nums">
                    <button
                      type="button"
                      aria-label="Kurangi jumlah box"
                      onClick={() =>
                        onUpdateEdit(item, { qty: Math.max(1, edit.qty - 1) })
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
                      onClick={() => onUpdateEdit(item, { qty: edit.qty + 1 })}
                      className="t-press inline-flex size-12 items-center justify-center rounded-full border border-hairline bg-surface text-ink hover:border-ink"
                    >
                      <Plus className="size-4" strokeWidth={2} aria-hidden="true" />
                    </button>
                  </div>
                </div>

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
                        onUpdateEdit(item, { kitchenNote: e.target.value })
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
                        onUpdateEdit(item, { replyDraft: e.target.value })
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

      <div className="overflow-hidden rounded-[18px] border border-hairline bg-surface">
        <ListPagination
          page={pagination.page}
          totalPages={pagination.totalPages}
          totalItems={pagination.totalItems}
          startIndex={pagination.startIndex}
          endIndex={pagination.endIndex}
          onPageChange={pagination.setPage}
          itemLabel="pesanan"
          className="border-t-0"
        />
      </div>

      <div className="rounded-[20px] sm:rounded-[22px] border border-hairline bg-surface p-4 sm:p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm font-semibold text-ink">
          Terpilih{' '}
          <strong className="text-safe tabular-nums">
            {selectedCount} dari {items.length}
          </strong>{' '}
          pesanan siap dimasak
        </p>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          {confirmReject ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isAnyBusy || selectedCount === 0}
                onClick={() => {
                  setConfirmReject(false)
                  onDecideBatch('REJECT')
                }}
                className="t-press inline-flex min-h-12 flex-1 sm:flex-none items-center justify-center rounded-full bg-risk px-5 py-2.5 text-sm font-semibold text-white hover:bg-risk-hover disabled:opacity-45 whitespace-nowrap"
              >
                Yakin Tolak ({selectedCount})?
              </button>
              <button
                type="button"
                disabled={isAnyBusy}
                onClick={() => setConfirmReject(false)}
                className="t-press inline-flex min-h-12 items-center justify-center rounded-full border border-hairline bg-surface px-4 py-2.5 text-sm font-semibold text-ink hover:border-ink/40 disabled:opacity-45 whitespace-nowrap"
              >
                Batal
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={isAnyBusy || selectedCount === 0}
              onClick={() => setConfirmReject(true)}
              className="t-press inline-flex min-h-12 w-full sm:w-auto items-center justify-center rounded-full border border-hairline bg-surface px-5 py-2.5 text-sm font-semibold text-ink shadow-[0_2px_0_rgba(15,23,42,0.08)] hover:border-ink/40 hover:bg-canvas active:shadow-none disabled:opacity-45 whitespace-nowrap"
            >
              Tolak Pilihan
            </button>
          )}
          <button
            type="button"
            disabled={isAnyBusy || selectedCount === 0}
            onClick={() => {
              setConfirmReject(false)
              onDecideBatch('APPROVE')
            }}
            className="t-press inline-flex min-h-12 w-full sm:w-auto items-center justify-center rounded-full bg-accent px-6 py-2.5 text-sm font-bold text-white shadow-[0_3px_0_rgba(7,89,133,0.32)] hover:bg-accent-hover active:shadow-none disabled:opacity-45 whitespace-nowrap"
          >
            {batchBusy ? 'Menyimpan...' : `Setujui & Masak (${selectedCount})`}
          </button>
        </div>
      </div>
    </section>
  )
}
