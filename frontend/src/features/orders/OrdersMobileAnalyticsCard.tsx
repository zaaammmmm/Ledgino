import { ArrowLeft } from 'lucide-react'
import {
  FRIENDLY_STATUS,
  formatIdr,
  formatShortTime,
} from '@/lib/formatters'
import { CountUpNumber } from '@/components/ui/CountUpNumber'
import type {
  DayBucket,
  OrderFilterKey,
  OrdersMoneySummary,
} from '@/lib/orders/ordersAnalytics'

interface OrdersMobileAnalyticsCardProps {
  summary: OrdersMoneySummary
  activeFilter: OrderFilterKey
  onSelectFilter: (filter: OrderFilterKey) => void
  weekDays: DayBucket[]
  selectedDay: DayBucket | null
  activeDateInputValue: string
  todayDateKey: string
  onDateInputChange: (value: string) => void
  onResetToday: () => void
  onSelectDayKey: (dateKey: string | null) => void
}

export function OrdersMobileAnalyticsCard({
  summary,
  activeFilter,
  onSelectFilter,
  weekDays,
  selectedDay,
  activeDateInputValue,
  todayDateKey,
  onDateInputChange,
  onResetToday,
  onSelectDayKey,
}: OrdersMobileAnalyticsCardProps) {
  return (
    <div className="md:hidden rounded-[20px] border border-hairline bg-surface p-4 space-y-4">
      <div className="grid grid-cols-2 gap-2 tabular-nums">
        <button
          type="button"
          onClick={() =>
            onSelectFilter(activeFilter === 'DONE' ? 'ALL' : 'DONE')
          }
          className={`t-press rounded-[14px] border p-3 text-left min-h-12 ${
            activeFilter === 'DONE'
              ? 'border-accent bg-accent-soft/65'
              : 'border-accent/25 bg-accent-soft/35'
          }`}
        >
          <span className="block text-[10px] font-semibold text-accent">
            Uang Aman ({summary.doneCount})
          </span>
          <p className="mt-0.5 text-sm font-bold text-ink">
            <CountUpNumber value={summary.doneAmount} format={formatIdr} />
          </p>
        </button>

        <button
          type="button"
          onClick={() =>
            onSelectFilter(activeFilter === 'HOLD' ? 'ALL' : 'HOLD')
          }
          className={`t-press rounded-[14px] border p-3 text-left min-h-12 ${
            summary.holdCount > 0
              ? activeFilter === 'HOLD'
                ? 'border-risk bg-risk-bg'
                : 'border-risk-border bg-risk-bg/70'
              : 'border-hairline bg-canvas'
          }`}
        >
          <span
            className={`block text-[10px] font-semibold ${
              summary.holdCount > 0 ? 'text-risk' : 'text-ink-muted'
            }`}
          >
            Ditahan ({summary.holdCount})
          </span>
          <p
            className={`mt-0.5 text-sm font-bold ${
              summary.holdCount > 0 ? 'text-risk' : 'text-ink'
            }`}
          >
            <CountUpNumber value={summary.holdAmount} format={formatIdr} />
          </p>
        </button>
      </div>

      <div className="border-t border-hairline pt-4 space-y-2.5">
        {!selectedDay ? (
          <div className="t-panel-swap space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="orders-mobile-date" className="sr-only">
                Pilih tanggal, bulan, dan tahun pesanan
              </label>
              <input
                id="orders-mobile-date"
                type="date"
                value={activeDateInputValue}
                onChange={(e) => onDateInputChange(e.target.value)}
                className="min-h-11 flex-1 rounded-full border border-hairline bg-canvas px-3.5 text-xs font-semibold text-ink tabular-nums focus:border-ink focus:outline-none"
              />
              {activeDateInputValue !== todayDateKey && (
                <button
                  type="button"
                  onClick={onResetToday}
                  className="t-press min-h-11 shrink-0 rounded-full border border-accent/30 bg-accent-soft px-3 text-xs font-bold text-accent"
                >
                  Hari Ini
                </button>
              )}
            </div>

            <div className="t-scroll-strip -mx-1 flex gap-2 overflow-x-auto px-1 pb-1 snap-x snap-mandatory">
              {weekDays.map((day) => {
                const hasOrders = day.totalCount > 0
                const isPriorityToday = day.dateKey === todayDateKey
                return (
                  <button
                    key={day.dateKey}
                    type="button"
                    onClick={() => onSelectDayKey(day.dateKey)}
                    className={`t-press flex min-h-[76px] min-w-[68px] shrink-0 snap-start flex-col items-center justify-between rounded-[14px] border p-2 text-center tabular-nums ${
                      isPriorityToday
                        ? 'border-ink bg-surface text-ink shadow-[0_2px_8px_rgba(15,23,42,0.08)]'
                        : hasOrders
                          ? 'border-accent/40 bg-surface text-ink'
                          : 'border-hairline bg-canvas/60 text-ink-muted'
                    }`}
                  >
                    <span className="text-[10px] font-bold">{day.dayShort}</span>
                    <span className="text-base font-bold leading-none text-ink">
                      {day.date.getDate()}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        hasOrders
                          ? day.holdCount > 0
                            ? 'bg-risk-bg text-risk'
                            : 'bg-accent-soft text-accent'
                          : 'text-ink-muted/60'
                      }`}
                    >
                      {day.totalCount}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        ) : (
          <div className="t-panel-swap space-y-2">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => onSelectDayKey(null)}
                className="t-press inline-flex min-h-12 items-center gap-1.5 rounded-full border border-hairline bg-canvas px-4 text-xs font-bold text-ink"
              >
                <ArrowLeft className="size-3.5" aria-hidden="true" />
                <span>Semua Hari</span>
              </button>
              <span className="truncate text-xs font-bold text-ink tabular-nums">
                {selectedDay.dayFull}, {selectedDay.dateShort}
              </span>
            </div>

            {selectedDay.totalCount === 0 ? (
              <p className="rounded-[12px] bg-canvas p-3 text-xs font-medium text-ink-muted">
                Belum ada pesanan masuk pada hari ini.
              </p>
            ) : (
              <ul className="divide-y divide-hairline rounded-[14px] border border-hairline bg-canvas overflow-hidden">
                {selectedDay.chats.map((chat) => {
                  const cleanName = chat.sender_display_name
                    .replace(/\[.*?\]/g, '')
                    .trim()
                  const amount =
                    chat.extracted_receipt_cache?.claimed_amount_idr ?? 0
                  const statusInfo = FRIENDLY_STATUS[chat.processing_status]
                  return (
                    <li key={chat.id} className="p-3 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs font-bold text-ink">
                          {formatShortTime(chat.received_at)} · {cleanName}
                        </span>
                        <span className="shrink-0 text-xs font-bold tabular-nums text-ink">
                          {amount > 0 ? formatIdr(amount) : '—'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-[11px] text-ink-muted">
                          {chat.message_text}
                        </p>
                        <span
                          className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${statusInfo.badgeClass}`}
                        >
                          {statusInfo.label}
                        </span>
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
