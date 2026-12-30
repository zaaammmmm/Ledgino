import { useEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  ShieldAlert,
} from 'lucide-react'
import type { IncomingChatSummary } from '../../types/api'
import {
  FRIENDLY_STATUS,
  formatIdr,
  formatShortTime,
} from '../DashboardBento/helpers'
import { CountUpNumber } from '../ui/CountUpNumber'

export type OrderFilterKey = 'ALL' | 'PENDING' | 'DONE' | 'HOLD'

interface OrdersAnalyticsBoardProps {
  chats: IncomingChatSummary[]
  activeFilter: OrderFilterKey
  onSelectFilter: (filter: OrderFilterKey) => void
}

interface DayBucket {
  dateKey: string
  date: Date
  dayShort: string
  dayFull: string
  dateShort: string
  fullDateLabel: string
  chats: IncomingChatSummary[]
  doneCount: number
  holdCount: number
  pendingCount: number
  totalCount: number
  totalAmount: number
  timeRangeLabel: string
}

const DAY_SHORT_ID = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'] as const
const DAY_FULL_ID = [
  'Minggu',
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
] as const
const MONTH_SHORT_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
] as const
const MONTH_FULL_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
] as const

function toLocalDateKey(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function getMondayOfWeek(d: Date): Date {
  const copy = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  const dow = copy.getDay()
  const diffToMonday = dow === 0 ? -6 : 1 - dow
  copy.setDate(copy.getDate() + diffToMonday)
  return copy
}

function formatCompactRp(amount: number): string {
  if (amount <= 0) return ''
  if (amount >= 1_000_000) {
    const jt = amount / 1_000_000
    return `${jt % 1 === 0 ? jt.toFixed(0) : jt.toFixed(1).replace('.', ',')}jt`
  }
  return `${Math.round(amount / 1_000)}rb`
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

  const todayAnchorDate = useMemo(() => {
    const validTimes = chats
      .map((c) => new Date(c.received_at).getTime())
      .filter((t) => Number.isFinite(t))
    if (validTimes.length === 0) return new Date()
    return new Date(Math.max(...validTimes))
  }, [chats])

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

  const { weekDays, weekRangeLabel, maxCount, activeDayShortcuts } =
    useMemo(() => {
      const monday = getMondayOfWeek(effectiveAnchorDate)

      const chatsByDate = new Map<string, IncomingChatSummary[]>()
      for (const chat of chats) {
        const dt = new Date(chat.received_at)
        if (Number.isNaN(dt.getTime())) continue
        const key = toLocalDateKey(dt)
        const existing = chatsByDate.get(key)
        if (existing) {
          existing.push(chat)
        } else {
          chatsByDate.set(key, [chat])
        }
      }

      const days: DayBucket[] = Array.from({ length: 7 }, (_, index) => {
        const d = new Date(
          monday.getFullYear(),
          monday.getMonth(),
          monday.getDate() + index,
        )
        const dateKey = toLocalDateKey(d)
        const dayChats = [...(chatsByDate.get(dateKey) ?? [])].sort(
          (a, b) =>
            new Date(a.received_at).getTime() -
            new Date(b.received_at).getTime(),
        )

        const doneCount = dayChats.filter(
          (c) =>
            c.processing_status === 'ALLOCATED' ||
            c.processing_status === 'RESCHEDULE_OFFERED',
        ).length
        const holdCount = dayChats.filter(
          (c) => c.processing_status === 'HOLD_VERIFICATION',
        ).length
        const pendingCount = dayChats.length - doneCount - holdCount
        const totalAmount = dayChats.reduce(
          (s, c) => s + (c.extracted_receipt_cache?.claimed_amount_idr ?? 0),
          0,
        )

        let timeRangeLabel = ''
        if (dayChats.length === 1) {
          timeRangeLabel = formatShortTime(dayChats[0].received_at)
        } else if (dayChats.length > 1) {
          const firstT = formatShortTime(dayChats[0].received_at)
          const lastT = formatShortTime(
            dayChats[dayChats.length - 1].received_at,
          )
          timeRangeLabel = firstT === lastT ? firstT : `${firstT}–${lastT}`
        }

        const dow = d.getDay()
        return {
          dateKey,
          date: d,
          dayShort: DAY_SHORT_ID[dow],
          dayFull: DAY_FULL_ID[dow],
          dateShort: `${d.getDate()} ${MONTH_SHORT_ID[d.getMonth()]}`,
          fullDateLabel: `${DAY_FULL_ID[dow]}, ${d.getDate()} ${MONTH_FULL_ID[d.getMonth()]} ${d.getFullYear()}`,
          chats: dayChats,
          doneCount,
          holdCount,
          pendingCount,
          totalCount: dayChats.length,
          totalAmount,
          timeRangeLabel,
        }
      })

      const first = days[0].date
      const last = days[6].date
      const sameMonth = first.getMonth() === last.getMonth()
      const range = sameMonth
        ? `${first.getDate()} – ${last.getDate()} ${MONTH_FULL_ID[last.getMonth()]} ${last.getFullYear()}`
        : `${first.getDate()} ${MONTH_SHORT_ID[first.getMonth()]} – ${last.getDate()} ${MONTH_SHORT_ID[last.getMonth()]} ${last.getFullYear()}`

      const maxC = Math.max(1, ...days.map((d) => d.totalCount))
      const shortcuts = days.filter((d) => d.totalCount > 0)

      return {
        weekDays: days,
        weekRangeLabel: range,
        maxCount: maxC,
        activeDayShortcuts: shortcuts,
      }
    }, [effectiveAnchorDate, chats])

  const selectedDay = useMemo(
    () => weekDays.find((d) => d.dateKey === selectedDayKey) ?? null,
    [weekDays, selectedDayKey],
  )

  const summary = useMemo(() => {
    const doneChats = chats.filter(
      (c) =>
        c.processing_status === 'ALLOCATED' ||
        c.processing_status === 'RESCHEDULE_OFFERED',
    )
    const holdChats = chats.filter(
      (c) => c.processing_status === 'HOLD_VERIFICATION',
    )
    const pendingChats = chats.filter(
      (c) =>
        c.processing_status === 'UNPROCESSED' ||
        c.processing_status === 'PROCESSING' ||
        c.processing_status === 'AWAITING_APPROVAL',
    )
    const sumAmount = (arr: IncomingChatSummary[]) =>
      arr.reduce(
        (s, c) => s + (c.extracted_receipt_cache?.claimed_amount_idr ?? 0),
        0,
      )

    return {
      doneCount: doneChats.length,
      doneAmount: sumAmount(doneChats),
      holdCount: holdChats.length,
      holdAmount: sumAmount(holdChats),
      pendingCount: pendingChats.length,
      pendingAmount: sumAmount(pendingChats),
      withReceipt: chats.filter((c) => c.has_receipt_image).length,
    }
  }, [chats])

  useEffect(() => {
    const reduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches
    if (reduced) return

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
  }, [selectedDay, activeDateInputValue, chats.length])

  return (
    <section
      aria-label="Grafik Pesanan Harian dan Catatan Uang Hari Ini"
      className="text-left"
    >
      {/* Mobile-Native Grouped Card (< 768px: 2-Col Animated Money Strip + Swipeable 7-Day Selector + Drill-Down) */}
      <div className="md:hidden rounded-[20px] border border-hairline bg-surface p-4 space-y-4">
        {/* Grouped 2-Col Money Filter Row (48px+ tall, 8px gap) */}
        <div className="grid grid-cols-2 gap-2 tabular-nums">
          <button
            type="button"
            onClick={() =>
              onSelectFilter(activeFilter === 'DONE' ? 'ALL' : 'DONE')
            }
            className={`t-press rounded-[14px] border p-3 text-left min-h-12 ${activeFilter === 'DONE'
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
            className={`t-press rounded-[14px] border p-3 text-left min-h-12 ${summary.holdCount > 0
              ? activeFilter === 'HOLD'
                ? 'border-risk bg-risk-bg'
                : 'border-risk-border bg-risk-bg/70'
              : 'border-hairline bg-canvas'
              }`}
          >
            <span
              className={`block text-[10px] font-semibold ${summary.holdCount > 0 ? 'text-risk' : 'text-ink-muted'
                }`}
            >
              Ditahan ({summary.holdCount})
            </span>
            <p
              className={`mt-0.5 text-sm font-bold ${summary.holdCount > 0 ? 'text-risk' : 'text-ink'
                }`}
            >
              <CountUpNumber value={summary.holdAmount} format={formatIdr} />
            </p>
          </button>
        </div>

        {/* Mobile Day Picker + Full Date (Tanggal, Bulan, Tahun) Selector */}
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
                  onChange={(e) => {
                    setSelectedDateInput(e.target.value)
                    if (e.target.value) setSelectedDayKey(e.target.value)
                  }}
                  className="min-h-11 flex-1 rounded-full border border-hairline bg-canvas px-3.5 text-xs font-semibold text-ink tabular-nums focus:border-ink focus:outline-none"
                />
                {activeDateInputValue !== todayDateKey && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedDateInput('')
                      setSelectedDayKey(null)
                    }}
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
                      onClick={() => setSelectedDayKey(day.dateKey)}
                      className={`t-press flex min-h-[76px] min-w-[68px] shrink-0 snap-start flex-col items-center justify-between rounded-[14px] border p-2 text-center tabular-nums ${isPriorityToday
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
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${hasOrders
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
                  onClick={() => setSelectedDayKey(null)}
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

      {/* Tablet & Desktop Full Board (md+: 7-Day Vertical Bar Chart + Drill-Down + Money Summary) */}
      <div className="hidden md:grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Interactive Weekly Vertical Bar Chart with Full Day Drill-Down */}
        <div className="flex flex-col justify-between rounded-[22px] border border-hairline bg-surface p-4 sm:p-6 lg:col-span-7">
          {!selectedDay ? (
            <div className="t-panel-swap flex h-full flex-col justify-between space-y-5">
              {/* Bar Chart Header + Week Navigator */}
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
                    onChange={(e) => {
                      setSelectedDateInput(e.target.value)
                      if (e.target.value) setSelectedDayKey(e.target.value)
                    }}
                    className="min-h-9 rounded-full border border-hairline bg-canvas px-3 text-xs font-semibold text-ink tabular-nums focus:border-ink focus:outline-none"
                  />
                  {activeDateInputValue !== todayDateKey && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedDateInput('')
                        setSelectedDayKey(null)
                      }}
                      className="t-press min-h-9 rounded-full border border-accent/30 bg-accent-soft px-3 text-xs font-semibold text-accent"
                    >
                      Hari Ini
                    </button>
                  )}
                  <button
                    type="button"
                    aria-label="Minggu sebelumnya"
                    onClick={() => shiftByDays(-7)}
                    className="t-press inline-flex size-9 items-center justify-center rounded-full border border-hairline bg-surface text-ink shadow-[0_2px_0_rgba(15,23,42,0.06)] hover:border-ink/40 active:shadow-none"
                  >
                    <ChevronLeft className="size-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label="Minggu berikutnya"
                    onClick={() => shiftByDays(7)}
                    className="t-press inline-flex size-9 items-center justify-center rounded-full border border-hairline bg-surface text-ink shadow-[0_2px_0_rgba(15,23,42,0.06)] hover:border-ink/40 active:shadow-none"
                  >
                    <ChevronRight className="size-4" aria-hidden="true" />
                  </button>
                </div>
              </header>

              {/* Calibrated 7-Day Vertical Bar Chart */}
              <div className="relative pt-2">
                {/* Subtle Y-Axis Reference Gridlines */}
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
                      ? Math.max(
                        24,
                        Math.round((day.totalCount / maxCount) * 100),
                      )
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
                        onClick={() => setSelectedDayKey(day.dateKey)}
                        aria-label={`Buka rincian ${day.fullDateLabel}: ${day.totalCount} pesanan`}
                        className={`t-press group flex min-w-0 flex-col items-center rounded-[14px] px-0.5 sm:px-1 py-2 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${hasOrders
                          ? 'hover:bg-canvas/90'
                          : 'hover:bg-canvas/50 opacity-80 hover:opacity-100'
                          }`}
                      >
                        {/* Top Count + Rupiah Indicator */}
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

                        {/* Vertical Column Track */}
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

                        {/* X-Axis: Day + Date + Active Time Range (Compact on 360px phone, full on sm+) */}
                        <div className="mt-2.5 w-full space-y-0.5 tabular-nums">
                          <span
                            className={`block truncate text-[11px] sm:text-xs font-bold leading-tight ${hasOrders ? 'text-ink' : 'text-ink-muted'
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

              {/* Footer Legend & Click Hint */}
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
          ) : (
            /* Drill-Down Section: Replaces Outer Bar Chart Until User Clicks Back */
            <div ref={detailRef} className="t-panel-swap flex h-full flex-col space-y-4">
              <header className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline pb-4">
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedDayKey(null)}
                    className="t-press inline-flex min-h-11 items-center gap-1.5 rounded-full border border-hairline bg-surface px-4 py-2 text-xs font-bold text-ink shadow-[0_2px_0_rgba(15,23,42,0.08)] hover:border-ink/40 hover:bg-canvas active:shadow-none"
                  >
                    <ArrowLeft className="size-3.5" aria-hidden="true" />
                    <span>Kembali ke Grafik</span>
                  </button>
                  <div>
                    <h2 className="text-base font-bold text-ink leading-tight">
                      {selectedDay.fullDateLabel}
                    </h2>
                    <p className="text-xs font-medium text-ink-muted tabular-nums">
                      {selectedDay.totalCount > 0
                        ? `${selectedDay.totalCount} pesanan · Jam ${selectedDay.timeRangeLabel}`
                        : 'Tidak ada pesanan tercatat'}
                    </p>
                  </div>
                </div>
              </header>

              {selectedDay.totalCount === 0 ? (
                <div className="flex flex-1 flex-col items-start justify-center gap-4 rounded-[16px] border border-hairline bg-canvas/60 p-5">
                  <div className="space-y-1">
                    <p className="text-sm font-bold text-ink">
                      Belum ada pesanan masuk pada {selectedDay.fullDateLabel}.
                    </p>
                    <p className="text-xs font-medium text-ink-muted">
                      Pilih hari lain yang memiliki batang pesanan atau kembali ke grafik mingguan.
                    </p>
                  </div>
                  {activeDayShortcuts.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {activeDayShortcuts.map((d) => (
                        <button
                          key={d.dateKey}
                          type="button"
                          onClick={() => setSelectedDayKey(d.dateKey)}
                          className="inline-flex min-h-10 items-center gap-2 rounded-full bg-ink px-4 py-1.5 text-xs font-semibold text-white shadow-[0_2px_0_rgba(2,6,23,0.28)] hover:bg-ink-hover active:translate-y-[1px] active:shadow-none transition-all tabular-nums"
                        >
                          <span>
                            Lihat {d.dayFull}, {d.dateShort} ({d.totalCount} pesan)
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <>
                  {/* Compact Visual KPI Strip for Selected Day */}
                  <div className="grid grid-cols-3 divide-x divide-hairline overflow-hidden rounded-[14px] border border-hairline bg-canvas tabular-nums">
                    <div className="px-3.5 py-2.5">
                      <span className="block text-[11px] font-semibold text-ink-muted">
                        Total Nilai
                      </span>
                      <span className="text-sm sm:text-base font-bold text-ink">
                        {formatIdr(selectedDay.totalAmount)}
                      </span>
                    </div>
                    <div className="px-3.5 py-2.5">
                      <span className="block text-[11px] font-semibold text-accent">
                        Cocok E-Wallet
                      </span>
                      <span className="text-sm sm:text-base font-bold text-ink">
                        {selectedDay.doneCount} pesan
                      </span>
                    </div>
                    <div className="px-3.5 py-2.5">
                      <span className="block text-[11px] font-semibold text-risk">
                        Ditahan
                      </span>
                      <span className="text-sm sm:text-base font-bold text-risk">
                        {selectedDay.holdCount} pesan
                      </span>
                    </div>
                  </div>

                  {/* Hourly Order Timeline List */}
                  <ul className="max-h-[290px] space-y-2.5 overflow-y-auto pr-1">
                    {selectedDay.chats.map((chat) => {
                      const cleanName = chat.sender_display_name
                        .replace(/\[.*?\]/g, '')
                        .trim()
                      const statusInfo = FRIENDLY_STATUS[chat.processing_status]
                      const amount =
                        chat.extracted_receipt_cache?.claimed_amount_idr ?? 0
                      const refCode =
                        chat.extracted_receipt_cache?.claimed_reference_code

                      return (
                        <li
                          key={chat.id}
                          className="rounded-[14px] border border-hairline bg-canvas/55 p-3.5 space-y-2"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="inline-flex items-center gap-1 rounded-full bg-surface border border-hairline px-2.5 py-0.5 text-[11px] font-bold text-ink tabular-nums">
                                <Clock
                                  className="size-3 text-accent"
                                  aria-hidden="true"
                                />
                                {formatShortTime(chat.received_at)}
                              </span>
                              <span className="truncate text-sm font-bold text-ink">
                                {cleanName}
                              </span>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              {amount > 0 && (
                                <span className="text-xs sm:text-sm font-bold text-ink tabular-nums">
                                  {formatIdr(amount)}
                                </span>
                              )}
                              <span
                                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusInfo.badgeClass}`}
                              >
                                {statusInfo.label}
                              </span>
                            </div>
                          </div>

                          <p className="text-xs leading-relaxed text-ink-muted">
                            {chat.message_text}
                          </p>

                          {refCode && (
                            <p className="text-[11px] font-medium text-ink-muted tabular-nums">
                              Ref Struk:{' '}
                              <span className="font-semibold text-ink">
                                {refCode}
                              </span>
                            </p>
                          )}
                        </li>
                      )
                    })}
                  </ul>
                </>
              )}
            </div>
          )}
        </div>

        {/* Right: Clear Money Summary Card */}
        <div className="flex flex-col justify-between gap-4 rounded-[22px] border border-hairline bg-surface p-4 sm:p-6 lg:col-span-5">
          <button
            type="button"
            onClick={() =>
              onSelectFilter(activeFilter === 'DONE' ? 'ALL' : 'DONE')
            }
            className={`w-full rounded-[16px] border p-4 text-left transition-all active:translate-y-[1px] ${
              activeFilter === 'DONE'
                ? 'border-accent bg-accent-soft/55'
                : 'border-accent/25 bg-accent-soft/35 hover:border-accent/55'
            }`}
          >
            <div className="flex items-center gap-2 text-xs font-semibold text-accent">
              <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
              <span>Uang Sudah Masuk E-Wallet (Aman)</span>
            </div>
            <p className="mt-2 font-sans text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-ink tabular-nums">
              <CountUpNumber value={summary.doneAmount} format={formatIdr} />
            </p>
            <p className="mt-1 text-xs font-medium text-ink-muted">
              Dari <strong className="text-ink"><CountUpNumber value={summary.doneCount} /> pesanan</strong> yang bukti transfernya sudah cocok.
            </p>
          </button>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() =>
                onSelectFilter(activeFilter === 'HOLD' ? 'ALL' : 'HOLD')
              }
              className={`flex w-full items-center justify-between gap-3 rounded-[16px] border p-4 text-left transition-all active:translate-y-[1px] ${summary.holdCount > 0
                ? activeFilter === 'HOLD'
                  ? 'border-risk bg-risk-bg'
                  : 'border-risk-border bg-risk-bg/70 hover:border-risk'
                : 'border-hairline bg-canvas/60 hover:border-ink/30'
                }`}
            >
              <div className="flex items-start gap-3 min-w-0">
                <ShieldAlert
                  className={`mt-0.5 size-5 shrink-0 ${summary.holdCount > 0 ? 'text-risk' : 'text-ink-muted'
                    }`}
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p
                    className={`text-sm font-bold ${summary.holdCount > 0 ? 'text-risk' : 'text-ink'
                      }`}
                  >
                    <CountUpNumber value={summary.holdCount} /> Struk Ditahan
                  </p>
                  <p className="text-xs font-medium text-ink-muted">
                    Belum masuk e-wallet / perlu dicek
                  </p>
                </div>
              </div>
              <span
                className={`shrink-0 text-sm sm:text-base font-bold tabular-nums ${summary.holdCount > 0 ? 'text-risk' : 'text-ink-muted'
                  }`}
              >
                <CountUpNumber value={summary.holdAmount} format={formatIdr} />
              </span>
            </button>

            <button
              type="button"
              onClick={() =>
                onSelectFilter(activeFilter === 'PENDING' ? 'ALL' : 'PENDING')
              }
              className={`flex w-full items-center justify-between gap-3 rounded-[16px] border p-4 text-left transition-all active:translate-y-[1px] ${activeFilter === 'PENDING'
                ? 'border-ink bg-canvas'
                : 'border-hairline bg-canvas/60 hover:border-ink/30'
                }`}
            >
              <div className="flex items-start gap-3 min-w-0">
                <Clock
                  className="mt-0.5 size-5 shrink-0 text-ink-muted"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="text-sm font-bold text-ink">
                    <CountUpNumber value={summary.pendingCount} /> Pesanan Menunggu
                  </p>
                  <p className="text-xs font-medium text-ink-muted">
                    Belum selesai diperiksa asisten
                  </p>
                </div>
              </div>
              <span className="shrink-0 text-sm sm:text-base font-bold text-ink tabular-nums">
                <CountUpNumber value={summary.pendingAmount} format={formatIdr} />
              </span>
            </button>
          </div >

    <p className="border-t border-hairline pt-3.5 text-xs font-medium text-ink-muted">
      <strong className="text-ink tabular-nums">
        <CountUpNumber value={summary.withReceipt} /> dari {chats.length}
      </strong>{' '}
      pelanggan sudah mengirim foto bukti transfer.
    </p>
        </div >
      </div >
    </section >
  )
}
