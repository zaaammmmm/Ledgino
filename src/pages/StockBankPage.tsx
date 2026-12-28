import { useEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import {
  ArrowDownLeft,
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Search,
  Wallet,
} from 'lucide-react'
import {
  formatIdr,
  formatShortTime,
  formatSlotLabel,
} from '../components/DashboardBento/helpers'
import { useWorkspace } from '../context/workspace-context'
import type { KitchenStock } from '../types/api'

type MutationFilter = 'ALL' | 'UNCLAIMED' | 'CLAIMED'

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

// Maps Indonesian day prefix in po_slot to Monday-based week index (0=Sen .. 6=Min)
const SLOT_DAY_INDEX: Record<string, number> = {
  SENIN: 0,
  SELASA: 1,
  RABU: 2,
  KAMIS: 3,
  JUMAT: 4,
  SABTU: 5,
  MINGGU: 6,
}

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

function getSlotTimeLabel(poSlot: string): string {
  const parts = poSlot.split('_').filter(Boolean)
  if (parts.length <= 1) return formatSlotLabel(poSlot)
  return formatSlotLabel(parts.slice(1).join('_'))
}

function resolveStockDayIndex(stock: KitchenStock): number {
  const firstToken = stock.po_slot.toUpperCase().split('_')[0] ?? ''
  if (firstToken in SLOT_DAY_INDEX) {
    return SLOT_DAY_INDEX[firstToken]
  }
  const dt = new Date(stock.updated_at)
  if (Number.isNaN(dt.getTime())) return 5
  const dow = dt.getDay()
  return dow === 0 ? 6 : dow - 1
}

function MiniCapacityRing({
  pct,
  isLow,
  size = 46,
}: {
  pct: number
  isLow: boolean
  size?: number
}) {
  const stroke = 5
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const dashOffset = circumference * (1 - Math.min(100, Math.max(0, pct)) / 100)

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        aria-hidden="true"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--border-hairline, #e2e8f0)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={isLow ? 'var(--ink-primary, #0f172a)' : 'var(--accent-primary, #0369a1)'}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
        />
      </svg>
      <span className="absolute text-[10px] font-bold tabular-nums text-ink">
        {pct}%
      </span>
    </div>
  )
}

interface ScheduleDayCell {
  dateKey: string
  date: Date
  dayShort: string
  dayFull: string
  dayNum: number
  monthShort: string
  fullDateLabel: string
  stocks: KitchenStock[]
  totalQuota: number
  allocatedQuota: number
  remainingQuota: number
  revenueIdr: number
  fillPct: number
  hasLowSlot: boolean
}

export function StockBankPage() {
  const { workspace, isLoading, errorMessage, refreshWorkspace } =
    useWorkspace()

  const [mutationFilter, setMutationFilter] = useState<MutationFilter>('ALL')
  const [searchQuery, setSearchQuery] = useState('')
  const [weekOffset, setWeekOffset] = useState(0)
  const [selectedDayKey, setSelectedDayKey] = useState<string | null>(null)
  const scheduleContainerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    document.title = 'Kuota & Bank | Ledgino'
    return () => {
      document.title = 'Ledgino'
    }
  }, [])

  const stocks = useMemo(() => workspace?.stocks ?? [], [workspace?.stocks])
  const mutations = useMemo(
    () => workspace?.mutations ?? [],
    [workspace?.mutations],
  )
  const ticketsByStockId = useMemo(
    () => new Map((workspace?.kitchen_tickets ?? []).map((t) => [t.stock_id, t])),
    [workspace?.kitchen_tickets],
  )
  const pendingByStockId = useMemo(() => {
    const map = new Map<string, number>()
    for (const apr of workspace?.pending_approvals ?? []) {
      if (apr.approval_status === 'PENDING' && apr.target_stock_id) {
        map.set(apr.target_stock_id, (map.get(apr.target_stock_id) ?? 0) + 1)
      }
    }
    return map
  }, [workspace?.pending_approvals])

  const stockStats = useMemo(() => {
    const totalQuota = stocks.reduce((s, st) => s + st.quota_total, 0)
    const allocatedQuota = stocks.reduce((s, st) => s + st.quota_allocated, 0)
    const remainingQuota = stocks.reduce((s, st) => s + st.quota_remaining, 0)
    const soldRevenue = stocks.reduce(
      (s, st) => s + st.quota_allocated * st.unit_price_idr,
      0,
    )
    const maxRevenue = stocks.reduce(
      (s, st) => s + st.quota_total * st.unit_price_idr,
      0,
    )
    return {
      totalQuota,
      allocatedQuota,
      remainingQuota,
      soldRevenue,
      maxRevenue,
    }
  }, [stocks])

  // Build 7-day calendar schedule anchored to active stocks' week
  const { scheduleDays, monthHeaderLabel, activeScheduleDays } = useMemo(() => {
    const validTimes = stocks
      .map((s) => new Date(s.updated_at).getTime())
      .filter((t) => Number.isFinite(t))
    const anchor =
      validTimes.length > 0 ? new Date(Math.max(...validTimes)) : new Date()
    const baseMonday = getMondayOfWeek(anchor)

    const displayMonday = new Date(
      baseMonday.getFullYear(),
      baseMonday.getMonth(),
      baseMonday.getDate() + weekOffset * 7,
    )

    const stocksByDateKey = new Map<string, KitchenStock[]>()
    for (const st of stocks) {
      const idx = resolveStockDayIndex(st)
      const stockDate = new Date(
        baseMonday.getFullYear(),
        baseMonday.getMonth(),
        baseMonday.getDate() + idx,
      )
      const key = toLocalDateKey(stockDate)
      const list = stocksByDateKey.get(key)
      if (list) list.push(st)
      else stocksByDateKey.set(key, [st])
    }

    const days: ScheduleDayCell[] = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(
        displayMonday.getFullYear(),
        displayMonday.getMonth(),
        displayMonday.getDate() + i,
      )
      const dateKey = toLocalDateKey(d)
      const dayStocks = stocksByDateKey.get(dateKey) ?? []
      const totalQuota = dayStocks.reduce((s, st) => s + st.quota_total, 0)
      const allocatedQuota = dayStocks.reduce(
        (s, st) => s + st.quota_allocated,
        0,
      )
      const remainingQuota = dayStocks.reduce(
        (s, st) => s + st.quota_remaining,
        0,
      )
      const revenueIdr = dayStocks.reduce(
        (s, st) => s + st.quota_allocated * st.unit_price_idr,
        0,
      )
      const fillPct =
        totalQuota > 0
          ? Math.min(100, Math.round((allocatedQuota / totalQuota) * 100))
          : 0
      const hasLowSlot = dayStocks.some((st) => st.quota_remaining <= 2)
      const dow = d.getDay()

      return {
        dateKey,
        date: d,
        dayShort: DAY_SHORT_ID[dow],
        dayFull: DAY_FULL_ID[dow],
        dayNum: d.getDate(),
        monthShort: MONTH_SHORT_ID[d.getMonth()],
        fullDateLabel: `${DAY_FULL_ID[dow]}, ${d.getDate()} ${MONTH_FULL_ID[d.getMonth()]} ${d.getFullYear()}`,
        stocks: dayStocks,
        totalQuota,
        allocatedQuota,
        remainingQuota,
        revenueIdr,
        fillPct,
        hasLowSlot,
      }
    })

    const first = days[0].date
    const last = days[6].date
    const monthLabel =
      first.getMonth() === last.getMonth()
        ? `${MONTH_FULL_ID[last.getMonth()]} ${last.getFullYear()}`
        : `${MONTH_SHORT_ID[first.getMonth()]} – ${MONTH_SHORT_ID[last.getMonth()]} ${last.getFullYear()}`

    return {
      scheduleDays: days,
      monthHeaderLabel: monthLabel,
      activeScheduleDays: days.filter((d) => d.stocks.length > 0),
    }
  }, [stocks, weekOffset])

  const selectedDay = useMemo(
    () => scheduleDays.find((d) => d.dateKey === selectedDayKey) ?? null,
    [scheduleDays, selectedDayKey],
  )

  const bankStats = useMemo(() => {
    const claimed = mutations.filter((m) => m.claimed_by_chat_id !== null)
    const unclaimed = mutations.filter((m) => m.claimed_by_chat_id === null)
    return {
      totalIdr: mutations.reduce((s, m) => s + m.amount_idr, 0),
      claimedCount: claimed.length,
      claimedIdr: claimed.reduce((s, m) => s + m.amount_idr, 0),
      unclaimedCount: unclaimed.length,
      unclaimedIdr: unclaimed.reduce((s, m) => s + m.amount_idr, 0),
    }
  }, [mutations])

  const filteredMutations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return mutations.filter((m) => {
      if (mutationFilter === 'CLAIMED' && m.claimed_by_chat_id === null) {
        return false
      }
      if (mutationFilter === 'UNCLAIMED' && m.claimed_by_chat_id !== null) {
        return false
      }
      if (!q) return true
      return (
        m.raw_description.toLowerCase().includes(q) ||
        m.sender_bank_name.toLowerCase().includes(q) ||
        m.reference_code.toLowerCase().includes(q)
      )
    })
  }, [mutations, mutationFilter, searchQuery])

  useEffect(() => {
    const el = scheduleContainerRef.current
    if (!el) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced) return

    gsap.fromTo(
      el,
      { opacity: 0, y: 8 },
      { opacity: 1, y: 0, duration: 0.35, ease: 'power2.out' },
    )
  }, [selectedDayKey, weekOffset])

  return (
    <div className="space-y-6 text-left">
      {/* 1. Page Header */}
      <header className="flex flex-col gap-4 border-b border-hairline pb-6 md:flex-row md:items-end md:justify-between">
        <div className="space-y-1.5">
          <h1 className="font-sans text-[clamp(1.85rem,3.4vw,2.65rem)] font-bold leading-[1.06] tracking-[-0.03em] text-ink text-balance">
            Kuota Dapur &amp; Mutasi Bank.
          </h1>
          <p className="text-sm sm:text-base font-medium text-ink-muted">
            Tersisa{' '}
            <strong className="text-ink tabular-nums">
              {stockStats.remainingQuota} box
            </strong>{' '}
            dari {stockStats.totalQuota} kapasitas masak ·{' '}
            <strong className="text-ink tabular-nums">
              {mutations.length} mutasi
            </strong>{' '}
            tercatat di rekening.
          </p>
        </div>

        <div className="inline-flex items-center gap-3 rounded-[16px] border border-hairline bg-surface px-4 py-3">
          <Wallet className="size-5 text-accent shrink-0" aria-hidden="true" />
          <div className="tabular-nums">
            <span className="block text-[11px] font-semibold text-ink-muted">
              Estimasi Omzet Terisi
            </span>
            <span className="text-base font-bold text-ink">
              {formatIdr(stockStats.soldRevenue)}{' '}
              <span className="text-xs font-medium text-ink-muted">
                / {formatIdr(stockStats.maxRevenue)}
              </span>
            </span>
          </div>
        </div>
      </header>

      {isLoading && !workspace && (
        <div
          aria-live="polite"
          className="rounded-[18px] border border-hairline bg-surface px-5 py-4 text-sm text-ink-muted"
        >
          Memuat sisa kuota dan catatan uang masuk...
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-[18px] border border-risk-border bg-risk-bg px-5 py-4 text-sm text-risk"
        >
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={refreshWorkspace}
            className="min-h-11 w-full sm:w-auto rounded-full bg-ink px-5 py-2 text-xs font-semibold text-white shadow-[0_2px_0_rgba(2,6,23,0.3)] active:translate-y-[1px] active:shadow-none transition-all whitespace-nowrap"
          >
            Muat Ulang
          </button>
        </div>
      )}

      {/* 2. Asymmetric Split: Left Visual Calendar Quota Board (7) + Right Deep-Navy Bank Summary (5) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        <section
          aria-labelledby="stocks-heading"
          className="rounded-[22px] border border-hairline bg-surface p-5 sm:p-6 lg:col-span-7"
        >
          <div ref={scheduleContainerRef} className="space-y-5">
            {!selectedDay ? (
              <>
                {/* Visual Calendar Header: Month + Week Switcher */}
                <header className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline pb-4">
                  <div className="space-y-0.5">
                    <h2
                      id="stocks-heading"
                      className="text-base font-bold text-ink"
                    >
                      Jadwal Loyang Dapur
                    </h2>
                    <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent">
                      <CalendarDays
                        className="size-3.5 shrink-0"
                        aria-hidden="true"
                      />
                      <span>{monthHeaderLabel}</span>
                    </p>
                  </div>

                  <div className="inline-flex items-center gap-1.5">
                    {weekOffset !== 0 && (
                      <button
                        type="button"
                        onClick={() => setWeekOffset(0)}
                        className="min-h-9 rounded-full border border-hairline bg-canvas px-3 text-xs font-semibold text-ink hover:border-ink/40 transition-colors"
                      >
                        Minggu Ini
                      </button>
                    )}
                    <button
                      type="button"
                      aria-label="Minggu sebelumnya"
                      onClick={() => setWeekOffset((w) => w - 1)}
                      className="inline-flex size-9 items-center justify-center rounded-full border border-hairline bg-surface text-ink shadow-[0_2px_0_rgba(15,23,42,0.06)] hover:border-ink/40 active:translate-y-[1px] active:shadow-none transition-all"
                    >
                      <ChevronLeft className="size-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label="Minggu berikutnya"
                      onClick={() => setWeekOffset((w) => w + 1)}
                      className="inline-flex size-9 items-center justify-center rounded-full border border-hairline bg-surface text-ink shadow-[0_2px_0_rgba(15,23,42,0.06)] hover:border-ink/40 active:translate-y-[1px] active:shadow-none transition-all"
                    >
                      <ChevronRight className="size-4" aria-hidden="true" />
                    </button>
                  </div>
                </header>

                {/* 7-Day Visual Calendar Tiles (Low Text, High Visual Ring Signal) */}
                <div
                  role="list"
                  aria-label="Kalender mingguan kuota dapur"
                  className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 md:grid-cols-7"
                >
                  {scheduleDays.map((day) => {
                    const hasSlots = day.stocks.length > 0
                    return (
                      <button
                        key={day.dateKey}
                        type="button"
                        onClick={() => setSelectedDayKey(day.dateKey)}
                        aria-label={`Buka rincian loyang ${day.fullDateLabel}`}
                        className={`group flex flex-col items-center justify-between gap-2.5 rounded-[16px] border px-2 py-3 text-center transition-all active:translate-y-[1px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                          hasSlots
                            ? day.hasLowSlot
                              ? 'border-ink/30 bg-surface shadow-[0_2px_0_rgba(15,23,42,0.08)] hover:border-ink'
                              : 'border-accent/35 bg-surface shadow-[0_2px_0_rgba(3,105,161,0.1)] hover:border-accent'
                            : 'border-hairline bg-canvas/50 opacity-70 hover:opacity-100 hover:border-ink/25'
                        }`}
                      >
                        {/* Day + Date + Month */}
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

                        {/* Visual Fill Ring or Quiet Empty Dot */}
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

                        {/* 2-Word Visual Status Pill */}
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

                {/* Quick Visual Day Cards Below Calendar (Instant Click Targets) */}
                {activeScheduleDays.length > 0 && (
                  <div className="space-y-2.5 pt-1">
                    {activeScheduleDays.map((day) => (
                      <button
                        key={day.dateKey}
                        type="button"
                        onClick={() => setSelectedDayKey(day.dateKey)}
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
                            {/* Visual mini-bars for each slot */}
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

                {/* Minimal Visual Legend */}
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
            ) : (
              /* State B: Visual Day Drill-Down (Loyang Box Grid + Customer Chips) */
              <>
                <header className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline pb-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setSelectedDayKey(null)}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-hairline bg-surface px-4 py-1.5 text-xs font-bold text-ink shadow-[0_2px_0_rgba(15,23,42,0.08)] hover:border-ink/40 hover:bg-canvas active:translate-y-[1px] active:shadow-none transition-all"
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
                            onClick={() => setSelectedDayKey(d.dateKey)}
                            className="inline-flex min-h-10 items-center rounded-full bg-ink px-4 py-1.5 text-xs font-semibold text-white shadow-[0_2px_0_rgba(2,6,23,0.28)] hover:bg-ink-hover active:translate-y-[1px] active:shadow-none transition-all tabular-nums"
                          >
                            {d.dayFull}, {d.dayNum} {d.monthShort} ({d.remainingQuota} sisa)
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-4">
                    {selectedDay.stocks.map((stock) => {
                      const pct =
                        stock.quota_total > 0
                          ? Math.min(
                              100,
                              Math.round(
                                (stock.quota_allocated / stock.quota_total) *
                                  100,
                              ),
                            )
                          : 0
                      const isLow = stock.quota_remaining <= 2
                      const slotRevenue =
                        stock.quota_allocated * stock.unit_price_idr
                      const ticket = ticketsByStockId.get(stock.id)
                      const pendingCount = pendingByStockId.get(stock.id) ?? 0

                      // Visual tray boxes (1 tile = 1 box when <= 24, otherwise 20 scaled visual tiles)
                      const visualTileCount =
                        stock.quota_total <= 24 ? stock.quota_total : 20
                      const visualFilledCount =
                        stock.quota_total <= 24
                          ? stock.quota_allocated
                          : Math.round(
                              (stock.quota_allocated /
                                Math.max(1, stock.quota_total)) *
                                visualTileCount,
                            )

                      return (
                        <article
                          key={stock.id}
                          className="rounded-[18px] border border-hairline bg-canvas/55 p-4 sm:p-5 space-y-4"
                        >
                          {/* Top Visual Header: Ring + Menu + Remaining */}
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <MiniCapacityRing
                                pct={pct}
                                isLow={isLow}
                                size={50}
                              />
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="rounded-full bg-surface border border-hairline px-2.5 py-0.5 text-[11px] font-bold text-ink">
                                    {getSlotTimeLabel(stock.po_slot)}
                                  </span>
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

                          {/* Visual Box-Slot Tray Grid (See Open vs Filled Boxes Instantly) */}
                          <div className="rounded-[14px] border border-hairline bg-surface p-3 space-y-2.5">
                            <div
                              aria-label={`${stock.quota_allocated} terisi dari ${stock.quota_total} box`}
                              className="flex flex-wrap gap-1.5"
                            >
                              {Array.from(
                                { length: visualTileCount },
                                (_, idx) => {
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
                                },
                              )}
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
                              <span>
                                {formatIdr(stock.unit_price_idr)}/box
                              </span>
                            </div>
                          </div>

                          {/* Compact Customer Chips (From Confirmed Tickets / Pending) */}
                          {((ticket && ticket.orders.length > 0) ||
                            pendingCount > 0) && (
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
                  </div>
                )}
              </>
            )}
          </div>
        </section>

        {/* Right: Deep-Navy Bank Reconciliation Card */}
        <aside
          data-surface="dark"
          aria-label="Ringkasan Mutasi Rekening"
          className="rounded-[22px] bg-night p-6 text-on-night space-y-5 lg:col-span-5"
        >
          <div className="space-y-1 border-b border-white/14 pb-4">
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-focus-dark">
              Rekening Terhubung (Sintetis)
            </p>
            <p className="font-sans text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-white tabular-nums">
              {formatIdr(bankStats.totalIdr)}
            </p>
            <p className="text-xs text-on-night-muted">
              Total transfer masuk yang tercatat hari ini
            </p>
          </div>

          <div className="space-y-3">
            <button
              type="button"
              onClick={() =>
                setMutationFilter(
                  mutationFilter === 'CLAIMED' ? 'ALL' : 'CLAIMED',
                )
              }
              className={`flex w-full items-center justify-between gap-3 rounded-[16px] border p-4 text-left transition-all active:translate-y-[1px] ${
                mutationFilter === 'CLAIMED'
                  ? 'border-focus-dark bg-white/14'
                  : 'border-white/14 bg-white/6 hover:bg-white/12'
              }`}
            >
              <div>
                <p className="text-sm font-bold text-white">
                  Sudah Cocok Pesanan
                </p>
                <p className="text-xs text-on-night-muted tabular-nums">
                  {bankStats.claimedCount} mutasi terpakai
                </p>
              </div>
              <span className="text-base font-bold text-focus-dark tabular-nums">
                {formatIdr(bankStats.claimedIdr)}
              </span>
            </button>

            <button
              type="button"
              onClick={() =>
                setMutationFilter(
                  mutationFilter === 'UNCLAIMED' ? 'ALL' : 'UNCLAIMED',
                )
              }
              className={`flex w-full items-center justify-between gap-3 rounded-[16px] border p-4 text-left transition-all active:translate-y-[1px] ${
                mutationFilter === 'UNCLAIMED'
                  ? 'border-white bg-white/14'
                  : 'border-white/14 bg-white/6 hover:bg-white/12'
              }`}
            >
              <div>
                <p className="text-sm font-bold text-white">
                  Belum Diklaim Pembeli
                </p>
                <p className="text-xs text-on-night-muted tabular-nums">
                  {bankStats.unclaimedCount} mutasi tersedia
                </p>
              </div>
              <span className="text-base font-bold text-white tabular-nums">
                {formatIdr(bankStats.unclaimedIdr)}
              </span>
            </button>
          </div>

          <p className="text-xs leading-relaxed text-on-night-muted">
            Satu kode mutasi hanya bisa diklaim oleh satu pesanan untuk mencegah pemakaian struk berulang.
          </p>
        </aside>
      </div>

      {/* 3. Filterable M-Banking Mutation Ledger */}
      <section
        aria-labelledby="mutations-heading"
        className="rounded-[22px] border border-hairline bg-surface overflow-hidden"
      >
        <div className="flex flex-col gap-4 border-b border-hairline p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1">
            <h2 id="mutations-heading" className="text-base font-bold text-ink">
              Buku Mutasi Rekening ({filteredMutations.length})
            </h2>
            <div className="flex flex-wrap gap-2 pt-1">
              {(
                [
                  ['ALL', 'Semua Mutasi'],
                  ['UNCLAIMED', 'Belum Dipakai'],
                  ['CLAIMED', 'Sudah Dipakai'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={mutationFilter === key}
                  onClick={() => setMutationFilter(key)}
                  className={`min-h-9 rounded-full border px-3.5 py-1 text-xs font-semibold transition-all active:translate-y-[1px] ${
                    mutationFilter === key
                      ? 'border-ink bg-ink text-white shadow-[0_2px_0_rgba(2,6,23,0.25)]'
                      : 'border-hairline bg-canvas text-ink-muted hover:border-ink/40 hover:text-ink'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="relative w-full lg:w-72">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-ink-muted"
              strokeWidth={1.8}
              aria-hidden="true"
            />
            <label htmlFor="mutation-search" className="sr-only">
              Cari pengirim atau kode referensi mutasi
            </label>
            <input
              id="mutation-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama bank / kode ref..."
              className="min-h-10 w-full rounded-full border border-hairline bg-canvas pl-10 pr-4 text-xs sm:text-sm font-medium text-ink placeholder:text-ink-muted focus:border-ink focus:outline-none"
            />
          </div>
        </div>

        {filteredMutations.length === 0 ? (
          <p role="status" className="px-6 py-10 text-sm text-ink-muted">
            Tidak ada catatan mutasi rekening yang cocok dengan filter ini.
          </p>
        ) : (
          <ul className="divide-y divide-hairline">
            {filteredMutations.map((m) => {
              const isClaimed = m.claimed_by_chat_id !== null
              return (
                <li
                  key={m.id}
                  className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6 hover:bg-canvas/55 transition-colors"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <span
                      aria-hidden="true"
                      className={`flex size-11 shrink-0 items-center justify-center rounded-full ${
                        isClaimed
                          ? 'bg-accent-soft text-accent'
                          : 'bg-canvas border border-hairline text-ink'
                      }`}
                    >
                      <ArrowDownLeft className="size-5" strokeWidth={2} />
                    </span>

                    <div className="min-w-0 space-y-0.5">
                      <p className="truncate text-sm sm:text-base font-bold text-ink">
                        {m.raw_description || m.sender_bank_name}
                      </p>
                      <p className="text-xs font-medium text-ink-muted tabular-nums">
                        {m.sender_bank_name} · {formatShortTime(m.mutation_time)}{' '}
                        ·{' '}
                        <span className="font-semibold text-ink">
                          {m.reference_code}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-end sm:gap-1 shrink-0">
                    <p className="font-sans text-base sm:text-lg font-bold tabular-nums text-accent">
                      +{formatIdr(m.amount_idr)}
                    </p>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                        isClaimed
                          ? 'border-accent/25 bg-accent-soft/60 text-accent'
                          : 'border-hairline bg-canvas text-ink-muted'
                      }`}
                    >
                      {isClaimed ? (
                        <CheckCircle2
                          className="size-3"
                          strokeWidth={2}
                          aria-hidden="true"
                        />
                      ) : (
                        <Clock3
                          className="size-3"
                          strokeWidth={2}
                          aria-hidden="true"
                        />
                      )}
                      <span>
                        {isClaimed ? 'Sudah Dipakai' : 'Belum Dipakai'}
                      </span>
                    </span>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </div>
  )
}
