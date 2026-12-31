import { ArrowLeft, CheckCircle2, Clock3 } from 'lucide-react'
import { formatIdr } from '@/lib/formatters'
import {
  getSlotTimeLabel,
  type ScheduleDayCell,
} from '@/lib/stockCalendarUtils'
import { MiniCapacityRing } from './MiniCapacityRing'
import { ListPagination } from '@/components/ui/ListPagination'
import { usePagination } from '@/hooks/usePagination'
import type { KitchenTicket } from '@/types/api'

interface StockDayDrilldownViewProps {
  selectedDay: ScheduleDayCell
  activeScheduleDays: ScheduleDayCell[]
  ticketsByStockId: Map<string, KitchenTicket>
  pendingByStockId: Map<string, number>
  onBack: () => void
  onSelectDayKey: (dateKey: string) => void
}

export function StockDayDrilldownView({
  selectedDay,
  activeScheduleDays,
  ticketsByStockId,
  pendingByStockId,
  onBack,
  onSelectDayKey,
}: StockDayDrilldownViewProps) {
  const pagination = usePagination(selectedDay.stocks, 4, selectedDay.dateKey)

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline pb-4">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="t-press inline-flex min-h-11 items-center gap-1.5 rounded-full border border-hairline bg-surface px-4 py-2 text-xs font-bold text-ink shadow-[0_2px_0_rgba(15,23,42,0.08)] hover:border-ink/40 hover:bg-canvas active:shadow-none"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            <span>Kembali</span>
          </button>
          <div>
            <h2
              id="stocks-heading"
              className="text-base font-bold text-ink leading-tight"
            >
              {selectedDay.fullDateLabel}
            </h2>
            <p className="text-xs font-medium text-ink-muted tabular-nums">
              {selectedDay.stocks.length > 0
                ? `${selectedDay.stocks.length} kloter · ${selectedDay.remainingQuota} box kosong`
                : 'Tidak ada jadwal masak'}
            </p>
          </div>
        </div>

        {selectedDay.stocks.length > 0 && (
          <span className="rounded-full bg-accent-soft px-3 py-1 text-xs font-bold text-accent tabular-nums">
            {formatIdr(selectedDay.revenueIdr)}
          </span>
        )}
      </header>

      {selectedDay.stocks.length === 0 ? (
        <div className="rounded-[16px] border border-hairline bg-canvas/60 p-5 space-y-3">
          <p className="text-sm font-bold text-ink">
            Dapur libur pada {selectedDay.fullDateLabel}.
          </p>
          {activeScheduleDays.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {activeScheduleDays.map((d) => (
                <button
                  key={d.dateKey}
                  type="button"
                  onClick={() => onSelectDayKey(d.dateKey)}
                  className="inline-flex min-h-10 items-center rounded-full bg-ink px-4 py-1.5 text-xs font-semibold text-white shadow-[0_2px_0_rgba(2,6,23,0.28)] hover:bg-ink-hover active:translate-y-[1px] active:shadow-none transition-all tabular-nums"
                >
                  {d.dayFull}, {d.dayNum} {d.monthShort} ({d.remainingQuota}{' '}
                  sisa)
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {pagination.pageItems.map((stock) => {
            const pct =
              stock.quota_total > 0
                ? Math.min(
                    100,
                    Math.round((stock.quota_allocated / stock.quota_total) * 100),
                  )
                : 0
            const isLow = stock.quota_remaining <= 2
            const slotRevenue = stock.quota_allocated * stock.unit_price_idr
            const ticket = ticketsByStockId.get(stock.id)
            const pendingCount = pendingByStockId.get(stock.id) ?? 0

            const visualTileCount =
              stock.quota_total <= 24 ? stock.quota_total : 20
            const visualFilledCount =
              stock.quota_total <= 24
                ? stock.quota_allocated
                : Math.round(
                    (stock.quota_allocated / Math.max(1, stock.quota_total)) *
                      visualTileCount,
                  )

            return (
              <article
                key={stock.id}
                className="rounded-[18px] border border-hairline bg-canvas/55 p-4 sm:p-5 space-y-4"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <MiniCapacityRing pct={pct} isLow={isLow} size={50} />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-full bg-surface border border-hairline px-2.5 py-0.5 text-[11px] font-bold text-ink">
                          {getSlotTimeLabel(stock.po_slot)}
                        </span>
                        {stock.category && (
                          <span className="rounded-full bg-accent-soft px-2.5 py-0.5 text-[10px] font-bold text-accent">
                            {stock.category}
                          </span>
                        )}
                        {isLow && (
                          <span className="rounded-full bg-ink px-2.5 py-0.5 text-[10px] font-bold text-white">
                            Hampir Penuh
                          </span>
                        )}
                      </div>
                      <h3 className="mt-1 truncate text-sm sm:text-base font-bold text-ink">
                        {stock.menu_name}
                      </h3>
                    </div>
                  </div>

                  <div className="text-right shrink-0 tabular-nums">
                    <p className="text-2xl font-bold leading-none text-ink">
                      {stock.quota_remaining}
                      <span className="ml-1 text-xs font-semibold text-ink-muted">
                        sisa
                      </span>
                    </p>
                    <p className="mt-1 text-xs font-bold text-accent">
                      {formatIdr(slotRevenue)}
                    </p>
                  </div>
                </div>

                <div className="rounded-[14px] border border-hairline bg-surface p-3 space-y-2.5">
                  <div
                    aria-label={`${stock.quota_allocated} terisi dari ${stock.quota_total} box`}
                    className="flex flex-wrap gap-1.5"
                  >
                    {Array.from({ length: visualTileCount }, (_, idx) => {
                      const isFilled = idx < visualFilledCount
                      return (
                        <span
                          key={idx}
                          aria-hidden="true"
                          className={`size-5 sm:size-6 rounded-[6px] transition-colors ${
                            isFilled
                              ? isLow
                                ? 'bg-ink'
                                : 'bg-accent'
                              : 'border border-dashed border-ink/35 bg-canvas'
                          }`}
                        />
                      )
                    })}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold tabular-nums text-ink-muted">
                    <div className="flex items-center gap-3">
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          className={`size-2.5 rounded-[3px] ${
                            isLow ? 'bg-ink' : 'bg-accent'
                          }`}
                          aria-hidden="true"
                        />
                        Terisi {stock.quota_allocated}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          className="size-2.5 rounded-[3px] border border-dashed border-ink/45 bg-canvas"
                          aria-hidden="true"
                        />
                        Kosong {stock.quota_remaining}
                      </span>
                    </div>
                    <span>{formatIdr(stock.unit_price_idr)}/box</span>
                  </div>
                </div>

                {((ticket && ticket.orders.length > 0) || pendingCount > 0) && (
                  <div className="flex flex-wrap items-center gap-2">
                    {ticket?.orders.map((ord) => (
                      <span
                        key={`${stock.id}-${ord.chat_id}`}
                        className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-surface px-3 py-1 text-xs font-semibold text-ink tabular-nums"
                      >
                        <CheckCircle2
                          className="size-3.5 text-accent shrink-0"
                          aria-hidden="true"
                        />
                        <span>
                          {ord.sender_display_name
                            .replace(/\[.*?\]/g, '')
                            .trim()}
                        </span>
                        <strong className="text-accent">
                          {ord.allocated_qty} box
                        </strong>
                      </span>
                    ))}
                    {pendingCount > 0 && (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-risk-border bg-risk-bg px-3 py-1 text-xs font-semibold text-risk tabular-nums">
                        <Clock3
                          className="size-3.5 shrink-0"
                          aria-hidden="true"
                        />
                        <span>{pendingCount} menunggu cek</span>
                      </span>
                    )}
                  </div>
                )}
              </article>
            )
          })}
          <ListPagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            totalItems={pagination.totalItems}
            startIndex={pagination.startIndex}
            endIndex={pagination.endIndex}
            onPageChange={pagination.setPage}
            itemLabel="kloter"
            compact
            className="px-0 sm:px-0 pb-0"
          />
        </div>
      )}
    </>
  )
}
