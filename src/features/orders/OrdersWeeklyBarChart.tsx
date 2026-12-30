import type { RefObject } from 'react'
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react'
import { MONTH_SHORT_ID } from '@/lib/stockCalendarUtils'
import { formatCompactRp, type DayBucket } from '@/lib/orders/ordersAnalytics'

interface OrdersWeeklyBarChartProps {
  weekDays: DayBucket[]
  weekRangeLabel: string
  maxCount: number
  activeDateInputValue: string
  todayDateKey: string
  chartBarsRef: RefObject<HTMLDivElement | null>
  onDateInputChange: (value: string) => void
  onResetToday: () => void
  onShiftWeek: (deltaDays: number) => void
  onSelectDayKey: (dateKey: string) => void
}

export function OrdersWeeklyBarChart({
  weekDays,
  weekRangeLabel,
  maxCount,
  activeDateInputValue,
  todayDateKey,
  chartBarsRef,
  onDateInputChange,
  onResetToday,
  onShiftWeek,
  onSelectDayKey,
}: OrdersWeeklyBarChartProps) {
  return (
    <div className="t-panel-swap flex h-full flex-col justify-between space-y-5">
      <header className="flex flex-col gap-3 border-b border-hairline pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-0.5">
          <h2 className="text-base font-bold tracking-[-0.015em] text-ink">
            Grafik Pesanan Harian
          </h2>
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted tabular-nums">
            <Calendar
              className="size-3.5 shrink-0 text-accent"
              aria-hidden="true"
            />
            <span>{weekRangeLabel}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <label htmlFor="orders-desktop-date" className="sr-only">
            Pilih tanggal, bulan, dan tahun
          </label>
          <input
            id="orders-desktop-date"
            type="date"
            value={activeDateInputValue}
            onChange={(e) => onDateInputChange(e.target.value)}
            className="min-h-9 rounded-full border border-hairline bg-canvas px-3 text-xs font-semibold text-ink tabular-nums focus:border-ink focus:outline-none"
          />
          {activeDateInputValue !== todayDateKey && (
            <button
              type="button"
              onClick={onResetToday}
              className="t-press min-h-9 rounded-full border border-accent/30 bg-accent-soft px-3 text-xs font-semibold text-accent"
            >
              Hari Ini
            </button>
          )}
          <button
            type="button"
            aria-label="Minggu sebelumnya"
            onClick={() => onShiftWeek(-7)}
            className="t-press inline-flex size-9 items-center justify-center rounded-full border border-hairline bg-surface text-ink shadow-[0_2px_0_rgba(15,23,42,0.06)] hover:border-ink/40 active:shadow-none"
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Minggu berikutnya"
            onClick={() => onShiftWeek(7)}
            className="t-press inline-flex size-9 items-center justify-center rounded-full border border-hairline bg-surface text-ink shadow-[0_2px_0_rgba(15,23,42,0.06)] hover:border-ink/40 active:shadow-none"
          >
            <ChevronRight className="size-4" aria-hidden="true" />
          </button>
        </div>
      </header>

      <div className="relative pt-2">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-8 bottom-[68px] flex flex-col justify-between"
        >
          <div className="border-t border-dashed border-hairline/80" />
          <div className="border-t border-dashed border-hairline/80" />
          <div className="border-t border-hairline" />
        </div>

        <div
          ref={chartBarsRef}
          role="list"
          aria-label="Batang jumlah pesanan per hari"
          className="relative grid grid-cols-7 gap-1.5 sm:gap-2.5"
        >
          {weekDays.map((day) => {
            const hasOrders = day.totalCount > 0
            const heightPct = hasOrders
              ? Math.max(24, Math.round((day.totalCount / maxCount) * 100))
              : 0
            const donePct = hasOrders
              ? (day.doneCount / day.totalCount) * 100
              : 0
            const holdPct = hasOrders
              ? (day.holdCount / day.totalCount) * 100
              : 0
            const pendingPct = Math.max(0, 100 - donePct - holdPct)

            return (
              <button
                key={day.dateKey}
                type="button"
                onClick={() => onSelectDayKey(day.dateKey)}
                aria-label={`Buka rincian ${day.fullDateLabel}: ${day.totalCount} pesanan`}
                className={`t-press group flex min-w-0 flex-col items-center rounded-[14px] px-0.5 sm:px-1 py-2 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                  hasOrders
                    ? 'hover:bg-canvas/90'
                    : 'hover:bg-canvas/50 opacity-80 hover:opacity-100'
                }`}
              >
                <div className="mb-1.5 min-h-[28px] flex flex-col items-center justify-end tabular-nums">
                  {hasOrders ? (
                    <>
                      <span className="text-xs sm:text-sm font-bold leading-none text-ink group-hover:text-accent transition-colors">
                        {day.totalCount}
                      </span>
                      <span className="mt-0.5 hidden sm:block text-[10px] font-semibold leading-none text-ink-muted">
                        {formatCompactRp(day.totalAmount)}
                      </span>
                    </>
                  ) : (
                    <span className="text-[11px] font-medium text-ink-muted/50">
                      0
                    </span>
                  )}
                </div>

                <div className="flex h-32 sm:h-40 w-full max-w-[36px] sm:max-w-[44px] items-end justify-center">
                  {hasOrders ? (
                    <div
                      data-bar-col=""
                      style={{ height: `${heightPct}%` }}
                      className="flex w-full origin-bottom flex-col-reverse gap-[2px] overflow-hidden rounded-t-[10px] rounded-b-[4px] bg-canvas p-[2px] ring-1 ring-ink/10 group-hover:ring-accent/60 transition-shadow"
                    >
                      {day.doneCount > 0 && (
                        <span
                          style={{ height: `${donePct}%` }}
                          className="w-full rounded-[3px] bg-accent"
                        />
                      )}
                      {day.holdCount > 0 && (
                        <span
                          style={{ height: `${holdPct}%` }}
                          className="w-full rounded-[3px] bg-risk"
                        />
                      )}
                      {day.pendingCount > 0 && (
                        <span
                          style={{ height: `${pendingPct}%` }}
                          className="w-full rounded-[3px] bg-ink-muted"
                        />
                      )}
                    </div>
                  ) : (
                    <div className="h-1.5 w-full rounded-full bg-hairline/90 group-hover:bg-ink/25 transition-colors" />
                  )}
                </div>

                <div className="mt-2.5 w-full space-y-0.5 tabular-nums">
                  <span
                    className={`block truncate text-[11px] sm:text-xs font-bold leading-tight ${
                      hasOrders ? 'text-ink' : 'text-ink-muted'
                    }`}
                  >
                    {day.dayShort}
                  </span>
                  <span className="block truncate text-[10px] sm:text-[11px] font-medium leading-tight text-ink-muted">
                    {day.date.getDate()}{' '}
                    <span className="hidden sm:inline">
                      {MONTH_SHORT_ID[day.date.getMonth()]}
                    </span>
                  </span>
                  <span className="hidden sm:block min-h-[14px] truncate text-[10px] font-semibold leading-tight text-accent">
                    {day.timeRangeLabel || '—'}
                  </span>
                </div>
              </button>
            )
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline pt-3.5 text-xs font-medium text-ink-muted">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span
              className="size-2.5 rounded-full bg-accent"
              aria-hidden="true"
            />
            Cocok
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="size-2.5 rounded-full bg-risk"
              aria-hidden="true"
            />
            Ditahan
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="size-2.5 rounded-full bg-ink-muted"
              aria-hidden="true"
            />
            Menunggu
          </span>
        </div>
        <span className="text-[11px] font-semibold text-ink">
          Klik batang hari untuk buka rincian jam
        </span>
      </div>
    </div>
  )
}
