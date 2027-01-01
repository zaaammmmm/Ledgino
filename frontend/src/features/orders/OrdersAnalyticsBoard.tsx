import { useEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import type { IncomingChatSummary } from '@/types/api'
import { toLocalDateKey } from '@/lib/stockCalendarUtils'
import {
  buildWeeklyOrderBuckets,
  computeOrdersSummary,
  getLatestChatDate,
  type OrderFilterKey,
} from '@/lib/orders/ordersAnalytics'
import { OrdersMobileAnalyticsCard } from './OrdersMobileAnalyticsCard'
import { OrdersWeeklyBarChart } from './OrdersWeeklyBarChart'
import { OrdersDayDrilldownPanel } from './OrdersDayDrilldownPanel'
import { OrdersMoneySummaryCard } from './OrdersMoneySummaryCard'

export type { OrderFilterKey }

interface OrdersAnalyticsBoardProps {
  chats: IncomingChatSummary[]
  activeFilter: OrderFilterKey
  onSelectFilter: (filter: OrderFilterKey) => void
}

export function OrdersAnalyticsBoard({
  chats,
  activeFilter,
  onSelectFilter,
}: OrdersAnalyticsBoardProps) {
  const [selectedDateInput, setSelectedDateInput] = useState<string>('')
  const [selectedDayKey, setSelectedDayKey] = useState<string | null>(null)
  const chartBarsRef = useRef<HTMLDivElement>(null)
  const detailRef = useRef<HTMLDivElement>(null)

  const todayAnchorDate = useMemo(() => getLatestChatDate(chats), [chats])

  const effectiveAnchorDate = useMemo(() => {
    if (!selectedDateInput) return todayAnchorDate
    const parsed = new Date(`${selectedDateInput}T00:00:00`)
    return Number.isNaN(parsed.getTime()) ? todayAnchorDate : parsed
  }, [selectedDateInput, todayAnchorDate])

  const activeDateInputValue =
    selectedDateInput || toLocalDateKey(todayAnchorDate)
  const todayDateKey = toLocalDateKey(todayAnchorDate)

  function shiftByDays(deltaDays: number) {
    const next = new Date(
      effectiveAnchorDate.getFullYear(),
      effectiveAnchorDate.getMonth(),
      effectiveAnchorDate.getDate() + deltaDays,
    )
    setSelectedDateInput(toLocalDateKey(next))
  }

  function handleDateInputChange(value: string) {
    setSelectedDateInput(value)
    if (value) setSelectedDayKey(value)
  }

  function handleResetToday() {
    setSelectedDateInput('')
    setSelectedDayKey(null)
  }

  const { weekDays, weekRangeLabel, maxCount, activeDayShortcuts } = useMemo(
    () => buildWeeklyOrderBuckets(chats, effectiveAnchorDate),
    [chats, effectiveAnchorDate],
  )

  const selectedDay = useMemo(
    () => weekDays.find((d) => d.dateKey === selectedDayKey) ?? null,
    [weekDays, selectedDayKey],
  )

  const summary = useMemo(() => computeOrdersSummary(chats), [chats])

  useEffect(() => {
    const reduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches
    if (reduced) return

    const scopeRef = !selectedDay ? chartBarsRef : detailRef
    if (!scopeRef.current) return

    const ctx = gsap.context(() => {
      if (!selectedDay && chartBarsRef.current) {
        const cols = chartBarsRef.current.querySelectorAll('[data-bar-col]')
        gsap.fromTo(
          cols,
          { scaleY: 0 },
          { scaleY: 1, duration: 0.55, stagger: 0.045, ease: 'power3.out' },
        )
      } else if (selectedDay && detailRef.current) {
        gsap.fromTo(
          detailRef.current,
          { opacity: 0, y: 10 },
          { opacity: 1, y: 0, duration: 0.35, ease: 'power2.out' },
        )
      }
    }, scopeRef)

    return () => ctx.revert()
  }, [selectedDay, activeDateInputValue, chats.length])

  return (
    <section
      aria-label="Grafik Pesanan Harian dan Catatan Uang Hari Ini"
      className="text-left"
    >
      <OrdersMobileAnalyticsCard
        summary={summary}
        activeFilter={activeFilter}
        onSelectFilter={onSelectFilter}
        weekDays={weekDays}
        selectedDay={selectedDay}
        activeDateInputValue={activeDateInputValue}
        todayDateKey={todayDateKey}
        onDateInputChange={handleDateInputChange}
        onResetToday={handleResetToday}
        onSelectDayKey={setSelectedDayKey}
      />

      <div className="hidden md:grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="flex flex-col justify-between rounded-[22px] border border-hairline bg-surface p-4 sm:p-6 lg:col-span-7">
          {!selectedDay ? (
            <OrdersWeeklyBarChart
              weekDays={weekDays}
              weekRangeLabel={weekRangeLabel}
              maxCount={maxCount}
              activeDateInputValue={activeDateInputValue}
              todayDateKey={todayDateKey}
              chartBarsRef={chartBarsRef}
              onDateInputChange={handleDateInputChange}
              onResetToday={handleResetToday}
              onShiftWeek={shiftByDays}
              onSelectDayKey={setSelectedDayKey}
            />
          ) : (
            <OrdersDayDrilldownPanel
              selectedDay={selectedDay}
              activeDayShortcuts={activeDayShortcuts}
              detailRef={detailRef}
              onBack={() => setSelectedDayKey(null)}
              onSelectDayKey={setSelectedDayKey}
            />
          )}
        </div>

        <OrdersMoneySummaryCard
          summary={summary}
          totalChats={chats.length}
          activeFilter={activeFilter}
          onSelectFilter={onSelectFilter}
        />
      </div>
    </section>
  )
}
