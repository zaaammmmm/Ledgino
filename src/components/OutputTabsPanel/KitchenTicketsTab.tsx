import type { KitchenTicket } from '../../types/api'

interface KitchenTicketsTabProps {
  tickets: KitchenTicket[]
}

export function KitchenTicketsTab({ tickets }: KitchenTicketsTabProps) {
  if (tickets.length === 0) {
    return (
      <div
        role="status"
        className="rounded-[16px] border border-navy/14 bg-canvas px-5 py-8 text-center space-y-1.5"
      >
        <p className="text-sm font-semibold text-navy">
          Belum ada tiket dapur terkonfirmasi
        </p>
        <p className="text-xs leading-relaxed text-navy-muted">
          Setujui usulan alokasi di gerbang persetujuan untuk mencetak rekap
          porsi siap masak per kloter.
        </p>
      </div>
    )
  }

  return (
    <ul className="space-y-3">
      {tickets.map((ticket) => (
        <li
          key={ticket.stock_id}
          className="overflow-hidden rounded-[16px] border border-navy/14 bg-surface"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy/14 bg-cream px-4 py-3">
            <div className="min-w-0">
              <p className="text-sm font-bold text-navy">{ticket.menu_name}</p>
              <p className="text-xs text-navy-muted">
                Slot {ticket.po_slot} ·{' '}
                <span className="font-mono">{ticket.sku_code}</span>
              </p>
            </div>
            <span className="rounded bg-valid px-2.5 py-1 text-xs font-semibold tabular-nums text-white">
              {ticket.confirmed_qty} / {ticket.quota_total} box
            </span>
          </div>

          {ticket.orders.length === 0 ? (
            <p className="px-4 py-3 text-xs text-navy-muted">
              Belum ada rincian pesanan teralokasi pada slot ini.
            </p>
          ) : (
            <ul className="divide-y divide-navy/12">
              {ticket.orders.map((order) => (
                <li
                  key={`${ticket.stock_id}-${order.chat_id}`}
                  className="flex flex-wrap items-start justify-between gap-2 px-4 py-3 text-xs"
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="font-semibold text-navy">
                      {order.sender_display_name}{' '}
                      <span className="font-mono font-normal text-navy-muted">
                        ({order.sender_phone_masked})
                      </span>
                    </p>
                    {order.kitchen_note && (
                      <p className="text-navy-muted">
                        Catatan dapur: {order.kitchen_note}
                      </p>
                    )}
                  </div>
                  <span className="shrink-0 font-semibold tabular-nums text-navy">
                    {order.allocated_qty} box
                  </span>
                </li>
              ))}
            </ul>
          )}
        </li>
      ))}
    </ul>
  )
}
