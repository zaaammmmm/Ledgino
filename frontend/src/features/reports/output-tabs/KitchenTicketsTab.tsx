import { Printer } from 'lucide-react'
import { formatSlotLabel } from '@/lib/formatters'
import { ListPagination } from '@/components/ui/ListPagination'
import { usePagination } from '@/hooks/usePagination'
import type { KitchenTicket } from '@/types/api'

interface KitchenTicketsTabProps {
  tickets: KitchenTicket[]
}

export function KitchenTicketsTab({ tickets }: KitchenTicketsTabProps) {
  const pagination = usePagination(tickets, 5)

  if (tickets.length === 0) {
    return (
      <div
        role="status"
        className="rounded-[14px] border border-hairline bg-canvas px-6 py-10 text-center space-y-1.5"
      >
        <p className="text-base font-semibold text-ink">
          Belum ada bon masak siap cetak
        </p>
        <p className="text-sm text-ink-muted">
          Setujui pesanan yang uangnya sudah cocok di halaman Cek &amp; Pesan
          agar bon dapur muncul di sini.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex min-h-11 items-center gap-2 rounded-[10px] border border-input-border bg-canvas px-4 py-2 text-sm font-semibold text-ink hover:bg-subtle print:hidden"
        >
          <Printer className="size-4" strokeWidth={1.75} aria-hidden="true" />
          <span>Cetak Bon Dapur</span>
        </button>
      </div>

      <ul className="space-y-4">
        {pagination.pageItems.map((ticket) => (
          <li
            key={ticket.stock_id}
            className="overflow-hidden rounded-[16px] border border-hairline bg-surface"
          >
            {/* Kitchen Receipt / Bon Header */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-input-border bg-canvas px-5 py-4">
              <div className="space-y-0.5">
                <p className="text-xs font-semibold text-accent">
                  BON MASAK · {formatSlotLabel(ticket.po_slot)}
                </p>
                <h3 className="text-lg font-bold text-ink">
                  {ticket.menu_name}
                </h3>
              </div>

              <div className="text-right tabular-nums">
                <p className="font-display text-2xl font-bold leading-none text-ink">
                  {ticket.confirmed_qty}{' '}
                  <span className="text-sm font-semibold text-ink-muted">
                    box
                  </span>
                </p>
                <p className="mt-0.5 text-xs text-ink-muted">
                  dari kuota {ticket.quota_total}
                </p>
              </div>
            </div>

            {ticket.orders.length === 0 ? (
              <p className="px-5 py-4 text-sm text-ink-muted">
                Belum ada rincian pembeli pada jadwal ini.
              </p>
            ) : (
              <ul className="divide-y divide-dashed divide-hairline">
                {ticket.orders.map((order) => (
                  <li
                    key={`${ticket.stock_id}-${order.chat_id}`}
                    className="flex items-start justify-between gap-3 px-5 py-3.5 text-sm"
                  >
                    <div className="min-w-0 space-y-1">
                      <p className="font-bold text-ink">
                        {order.sender_display_name}
                      </p>
                      {order.kitchen_note && (
                        <p className="inline-block rounded-[6px] bg-wait-bg px-2 py-0.5 text-xs font-semibold text-wait">
                          Catatan: {order.kitchen_note}
                        </p>
                      )}
                    </div>
                    <span className="shrink-0 font-display text-base font-bold tabular-nums text-ink">
                      {order.allocated_qty} box
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>

      <ListPagination
        page={pagination.page}
        totalPages={pagination.totalPages}
        totalItems={pagination.totalItems}
        startIndex={pagination.startIndex}
        endIndex={pagination.endIndex}
        onPageChange={pagination.setPage}
        itemLabel="tiket masak"
        className="px-0 sm:px-0 pb-0"
      />
    </div>
  )
}
