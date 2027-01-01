import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import { MiniCapacityRing } from './MiniCapacityRing'
import type { ScheduleDayCell } from '@/lib/stockCalendarUtils'

interface StockCalendarWeekViewProps {
  monthHeaderLabel: string
  scheduleDays: ScheduleDayCell[]
  activeScheduleDays: ScheduleDayCell[]
  activeDateInputValue: string
  todayDateKey: string
  onDateInputChange: (value: string) => void
  onResetToday: () => void
  onShiftWeek: (deltaDays: number) => void
  onSelectDayKey: (dateKey: string) => void
}

export function StockCalendarWeekView({
  monthHeaderLabel,
  scheduleDays,
  activeScheduleDays,
  activeDateInputValue,
  todayDateKey,
  onDateInputChange,
  onResetToday,
  onShiftWeek,
  onSelectDayKey,
}: StockCalendarWeekViewProps) {
  return (
    <>
      <header className="flex flex-col gap-3 border-b border-hairline pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-0.5">
          <h2 id="stocks-heading" className="text-base font-bold text-ink">
            Jadwal Stok Harian
          </h2>
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent">
            <CalendarDays
              className="size-3.5 shrink-0"
              aria-hidden="true"
            />
            <span>{monthHeaderLabel}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <label htmlFor="stock-schedule-date" className="sr-only">
            Pilih tanggal, bulan, dan tahun jadwal stok
          </label>
          <input
            id="stock-schedule-date"
            type="date"
            value={activeDateInputValue}
            onChange={(e) => onDateInputChange(e.target.value)}
            className="min-h-11 sm:min-h-9 flex-1 sm:flex-none rounded-full border border-hairline bg-canvas px-3 text-xs font-semibold text-ink tabular-nums focus:border-ink focus:outline-none"
          />
          {activeDateInputValue !== todayDateKey && (
            <button
              type="button"
              onClick={onResetToday}
              className="t-press min-h-11 sm:min-h-9 rounded-full border border-accent/30 bg-accent-soft px-3 text-xs font-bold text-accent"
            >
              Hari Ini
            </button>
          )}
          <button
            type="button"
            aria-label="Minggu sebelumnya"
            onClick={() => onShiftWeek(-7)}
            className="t-press inline-flex size-11 sm:size-9 items-center justify-center rounded-full border border-hairline bg-surface text-ink shadow-[0_2px_0_rgba(15,23,42,0.06)] hover:border-ink/40 active:shadow-none"
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Minggu berikutnya"
            onClick={() => onShiftWeek(7)}
            className="t-press inline-flex size-11 sm:size-9 items-center justify-center rounded-full border border-hairline bg-surface text-ink shadow-[0_2px_0_rgba(15,23,42,0.06)] hover:border-ink/40 active:shadow-none"
          >
            <ChevronRight className="size-4" aria-hidden="true" />
          </button>
        </div>
      </header>

      <div
        role="group"
        aria-label="Kalender mingguan kuota dapur"
        className="t-scroll-strip -mx-1 flex gap-2 overflow-x-auto px-1 pb-1 snap-x snap-mandatory sm:mx-0 sm:grid sm:grid-cols-4 sm:gap-2.5 sm:overflow-visible sm:px-0 sm:pb-0 md:grid-cols-7"
      >
        {scheduleDays.map((day) => {
          const hasSlots = day.stocks.length > 0
          return (
            <button
              key={day.dateKey}
              type="button"
              onClick={() => onSelectDayKey(day.dateKey)}
              aria-label={`Buka rincian loyang ${day.fullDateLabel}`}
              className={`t-press group flex min-w-[78px] shrink-0 snap-start flex-col items-center justify-between gap-2.5 rounded-[16px] border px-2 py-3 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:min-w-0 sm:shrink ${
                hasSlots
                  ? day.hasLowSlot
                    ? 'border-ink/30 bg-surface shadow-[0_2px_0_rgba(15,23,42,0.08)] hover:border-ink'
                    : 'border-accent/35 bg-surface shadow-[0_2px_0_rgba(3,105,161,0.1)] hover:border-accent'
                  : 'border-hairline bg-canvas/50 opacity-70 hover:opacity-100 hover:border-ink/25'
              }`}
            >
              <div className="leading-tight tabular-nums">
                <span
                  className={`block text-[11px] font-bold ${
                    hasSlots ? 'text-ink' : 'text-ink-muted'
                  }`}
                >
                  {day.dayShort}
                </span>
                <span className="mt-0.5 block text-lg font-bold text-ink leading-none">
                  {day.dayNum}
                </span>
                <span className="block text-[10px] font-semibold text-ink-muted">
                  {day.monthShort}
                </span>
              </div>

              {hasSlots ? (
                <MiniCapacityRing
                  pct={day.fillPct}
                  isLow={day.hasLowSlot}
                  size={44}
                />
              ) : (
                <span
                  aria-hidden="true"
                  className="my-3.5 size-2.5 rounded-full bg-hairline"
                />
              )}

              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums ${
                  hasSlots
                    ? day.hasLowSlot
                      ? 'bg-ink text-white'
                      : 'bg-accent-soft text-accent'
                    : 'text-ink-muted'
                }`}
              >
                {hasSlots ? `${day.remainingQuota} sisa` : 'Libur'}
              </span>
            </button>
          )
        })}
      </div>

      {activeScheduleDays.length > 0 && (
        <div className="space-y-2.5 pt-1">
          {activeScheduleDays.map((day) => (
            <button
              key={day.dateKey}
              type="button"
              onClick={() => onSelectDayKey(day.dateKey)}
              className="flex w-full items-center justify-between gap-3 rounded-[16px] border border-hairline bg-canvas/55 px-4 py-3 text-left transition-all hover:border-ink/35 hover:bg-canvas active:translate-y-[1px]"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-[12px] bg-surface border border-hairline tabular-nums">
                  <span className="text-[10px] font-bold leading-none text-accent">
                    {day.monthShort}
                  </span>
                  <span className="mt-0.5 text-base font-bold leading-none text-ink">
                    {day.dayNum}
                  </span>
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-ink">
                    {day.dayFull}, {day.dayNum} {day.monthShort}
                  </p>
                  <div className="mt-1.5 flex items-center gap-2">
                    <div className="h-2 w-24 sm:w-32 overflow-hidden rounded-full bg-surface border border-hairline">
                      <div
                        style={{ width: `${day.fillPct}%` }}
                        className={`h-full rounded-full ${
                          day.hasLowSlot ? 'bg-ink' : 'bg-accent'
                        }`}
                      />
                    </div>
                    <span className="text-[11px] font-semibold text-ink-muted tabular-nums">
                      {day.allocatedQuota}/{day.totalQuota} box
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0 tabular-nums">
                <div className="text-right">
                  <span className="block text-sm font-bold text-ink">
                    {day.remainingQuota} sisa
                  </span>
                  <span className="block text-[11px] font-semibold text-accent">
                    {day.stocks.length} kloter
                  </span>
                </div>
                <ChevronRight
                  className="size-4 text-ink-muted"
                  aria-hidden="true"
                />
              </div>
            </button>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline pt-3.5 text-[11px] font-medium text-ink-muted">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span
              className="size-2.5 rounded-full bg-accent"
              aria-hidden="true"
            />
            Tersedia
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="size-2.5 rounded-full bg-ink"
              aria-hidden="true"
            />
            Hampir Penuh
          </span>
        </div>
        <span className="font-semibold text-ink">
          Klik tanggal untuk melihat papan loyang
        </span>
      </div>
    </>
  )
}
