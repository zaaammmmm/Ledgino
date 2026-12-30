import { useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties, FormEvent } from 'react'
import { createPortal } from 'react-dom'
import gsap from 'gsap'
import {
  ArrowDownLeft,
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Plus,
  Search,
  Wallet,
  X,
} from 'lucide-react'
import {
  formatIdr,
  formatShortTime,
  formatSlotLabel,
} from '../components/DashboardBento/helpers'
import { CountUpNumber } from '../components/ui/CountUpNumber'
import { OriginSelect } from '../components/ui/OriginSelect'
import { StockBankSkeleton } from '../components/ui/SectionSkeletons'
import { useWorkspace } from '../context/workspace-context'
import type { KitchenStock } from '../types/api'

type MutationFilter = 'ALL' | 'USED' | 'HELD'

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
  const { workspace, isLoading, errorMessage, refreshWorkspace, addStock } =
    useWorkspace()

  const [mutationFilter, setMutationFilter] = useState<MutationFilter>('ALL')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL')
  const [selectedDateInput, setSelectedDateInput] = useState<string>('')
  const [selectedDayKey, setSelectedDayKey] = useState<string | null>(null)
  const [showAddStock, setShowAddStock] = useState(false)
  const [stockMenuName, setStockMenuName] = useState('')
  const [stockCategoryInput, setStockCategoryInput] = useState('Makanan Berat')
  const [stockDaySlot, setStockDaySlot] = useState('SABTU')
  const [stockSessionSlot, setStockSessionSlot] = useState('PAGI')
  const [stockQuotaTotal, setStockQuotaTotal] = useState('15')
  const [stockUnitPrice, setStockUnitPrice] = useState('45000')
  const [stockFeedback, setStockFeedback] = useState<string | null>(null)
  const scheduleContainerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    document.title = 'Stok & E-Wallet | Ledgino'
    return () => {
      document.title = 'Ledgino'
    }
  }, [])

  const stocks = useMemo(() => workspace?.stocks ?? [], [workspace?.stocks])
  const categoryBreakdown = useMemo(() => {
    const map = new Map<
      string,
      { category: string; remaining: number; total: number; items: number }
    >()
    for (const st of stocks) {
      const cat = st.category?.trim() || 'Produk Utama'
      const cur = map.get(cat)
      if (cur) {
        cur.remaining += st.quota_remaining
        cur.total += st.quota_total
        cur.items += 1
      } else {
        map.set(cat, {
          category: cat,
          remaining: st.quota_remaining,
          total: st.quota_total,
          items: 1,
        })
      }
    }
    return Array.from(map.values())
  }, [stocks])

  const filteredStocks = useMemo(() => {
    if (selectedCategory === 'ALL') return stocks
    return stocks.filter(
      (st) => (st.category?.trim() || 'Produk Utama') === selectedCategory,
    )
  }, [stocks, selectedCategory])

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
    const totalQuota = filteredStocks.reduce((s, st) => s + st.quota_total, 0)
    const allocatedQuota = filteredStocks.reduce(
      (s, st) => s + st.quota_allocated,
      0,
    )
    const remainingQuota = filteredStocks.reduce(
      (s, st) => s + st.quota_remaining,
      0,
    )
    const soldRevenue = filteredStocks.reduce(
      (s, st) => s + st.quota_allocated * st.unit_price_idr,
      0,
    )
    const maxRevenue = filteredStocks.reduce(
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
  }, [filteredStocks])

  const todayAnchor = useMemo(() => {
    const validTimes = stocks
      .map((s) => new Date(s.updated_at).getTime())
      .filter((t) => Number.isFinite(t))
    return validTimes.length > 0 ? new Date(Math.max(...validTimes)) : new Date()
  }, [stocks])

  const effectiveAnchor = useMemo(() => {
    if (!selectedDateInput) return todayAnchor
    const parsed = new Date(`${selectedDateInput}T00:00:00`)
    return Number.isNaN(parsed.getTime()) ? todayAnchor : parsed
  }, [selectedDateInput, todayAnchor])

  const todayDateKey = toLocalDateKey(todayAnchor)
  const activeDateInputValue = selectedDateInput || todayDateKey

  function shiftScheduleDays(deltaDays: number) {
    const next = new Date(
      effectiveAnchor.getFullYear(),
      effectiveAnchor.getMonth(),
      effectiveAnchor.getDate() + deltaDays,
    )
    setSelectedDateInput(toLocalDateKey(next))
  }

  // Build 7-day calendar schedule anchored to user's chosen date/month/year (defaults to today)
  const { scheduleDays, monthHeaderLabel, activeScheduleDays } = useMemo(() => {
    const baseMonday = getMondayOfWeek(todayAnchor)
    const displayMonday = getMondayOfWeek(effectiveAnchor)

    const stocksByDateKey = new Map<string, KitchenStock[]>()
    for (const st of filteredStocks) {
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

    // Prioritize today's / focused date first in the active list
    const activeSorted = days
      .filter((d) => d.stocks.length > 0)
      .sort((a, b) => {
        if (a.dateKey === activeDateInputValue) return -1
        if (b.dateKey === activeDateInputValue) return 1
        return a.dateKey.localeCompare(b.dateKey)
      })

    return {
      scheduleDays: days,
      monthHeaderLabel: monthLabel,
      activeScheduleDays: activeSorted,
    }
  }, [filteredStocks, todayAnchor, effectiveAnchor, activeDateInputValue])

  const selectedDay = useMemo(
    () => scheduleDays.find((d) => d.dateKey === selectedDayKey) ?? null,
    [scheduleDays, selectedDayKey],
  )

  const bankStats = useMemo(() => {
    const used = mutations.filter((m) => m.claimed_by_chat_id !== null)
    const held = mutations.filter((m) => m.claimed_by_chat_id === null)
    return {
      totalIdr: mutations.reduce((s, m) => s + m.amount_idr, 0),
      usedCount: used.length,
      usedIdr: used.reduce((s, m) => s + m.amount_idr, 0),
      heldCount: held.length,
      heldIdr: held.reduce((s, m) => s + m.amount_idr, 0),
    }
  }, [mutations])

  const filteredMutations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return mutations.filter((m) => {
      if (mutationFilter === 'USED' && m.claimed_by_chat_id === null) {
        return false
      }
      if (mutationFilter === 'HELD' && m.claimed_by_chat_id !== null) {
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
  }, [selectedDayKey, activeDateInputValue])

  function handleCreateStock(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const cleanName = stockMenuName.trim()
    if (!cleanName) return
    const qty = Math.max(1, Math.round(Number(stockQuotaTotal) || 1))
    const price = Math.max(0, Math.round(Number(stockUnitPrice) || 0))
    const cleanCategory = stockCategoryInput.trim() || 'Produk Utama'
    const poSlot = `${stockDaySlot}_${stockSessionSlot}`
    const skuPrefix = cleanName
      .replace(/[^A-Za-z0-9]/g, '')
      .slice(0, 6)
      .toUpperCase() || 'STK'

    const newStock: KitchenStock = {
      id: `stk-custom-${Date.now()}`,
      sku_code: `${skuPrefix}-${stockDaySlot.slice(0, 2)}${stockSessionSlot.slice(0, 1)}`,
      menu_name: cleanName,
      category: cleanCategory,
      po_slot: poSlot,
      unit_price_idr: price,
      quota_total: qty,
      quota_allocated: 0,
      quota_remaining: qty,
      updated_at: new Date().toISOString(),
    }

    addStock(newStock)
    setStockMenuName('')
    setShowAddStock(false)
    setSelectedCategory('ALL')
    setStockFeedback(
      `Stok "${cleanName}" (${qty} unit · ${formatSlotLabel(poSlot)}) berhasil ditambahkan.`,
    )
  }

  return (
    <div className="space-y-4 lg:space-y-6 pb-16 lg:pb-0 text-left">
      {/* 1. Page Header */}
      <header className="flex flex-col gap-4 border-b border-hairline pb-4 lg:pb-6 md:flex-row md:items-end md:justify-between">
        <div className="space-y-1">
          <h1 className="font-sans text-[clamp(1.65rem,3.4vw,2.65rem)] font-bold leading-[1.08] tracking-[-0.03em] text-ink text-balance">
            Stok &amp; Mutasi E-Wallet.
          </h1>
          <p className="text-xs sm:text-base font-medium text-ink-muted">
            Tersisa{' '}
            <strong className="text-ink tabular-nums">
              <CountUpNumber value={stockStats.remainingQuota} /> stok
            </strong>{' '}
            dari {stockStats.totalQuota} kapasitas ·{' '}
            <strong className="text-ink tabular-nums">
              <CountUpNumber value={mutations.length} /> mutasi
            </strong>{' '}
            e-wallet.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex w-full sm:w-auto items-center gap-3 rounded-[16px] border border-hairline bg-surface px-4 py-3">
            <Wallet className="size-5 text-accent shrink-0" aria-hidden="true" />
            <div className="tabular-nums">
              <span className="block text-[11px] font-semibold text-ink-muted">
                Estimasi Omzet Terisi
              </span>
              <span className="text-base font-bold text-ink">
                <CountUpNumber value={stockStats.soldRevenue} format={formatIdr} />{' '}
                <span className="text-xs font-medium text-ink-muted">
                  / {formatIdr(stockStats.maxRevenue)}
                </span>
              </span>
            </div>
          </div>

          <button
            type="button"
            aria-expanded={showAddStock}
            onClick={() => {
              setStockFeedback(null)
              setShowAddStock((prev) => !prev)
            }}
            className="t-press hidden lg:inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-ink px-5 text-sm font-semibold text-white hover:bg-ink-hover whitespace-nowrap"
          >
            {showAddStock ? (
              <>
                <X className="size-4" strokeWidth={2} aria-hidden="true" />
                <span>Tutup Form</span>
              </>
            ) : (
              <>
                <Plus className="size-4" strokeWidth={2} aria-hidden="true" />
                <span>Tambah Stok</span>
              </>
            )}
          </button>
        </div>
      </header>

      {stockFeedback && (
        <div
          role="status"
          className="flex items-center justify-between gap-2 rounded-[16px] border border-safe-border bg-safe-bg px-4 py-3 text-xs sm:text-sm font-semibold text-safe"
        >
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
            <span>{stockFeedback}</span>
          </span>
          <button
            type="button"
            onClick={() => setStockFeedback(null)}
            aria-label="Tutup pemberitahuan"
            className="inline-flex size-8 items-center justify-center rounded-full hover:bg-safe/10"
          >
            <X className="size-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Add Stock Drawer (Bottom sheet on mobile <1024px, inline dark panel on desktop) */}
      {showAddStock && (
        <div
          className="t-modal-backdrop fixed inset-0 z-50 flex items-end bg-ink/50 p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] backdrop-blur-[2px] lg:static lg:inset-auto lg:z-auto lg:block lg:bg-transparent lg:p-0 lg:backdrop-blur-none lg:animate-none"
          onClick={() => setShowAddStock(false)}
        >
          <section
            data-surface="dark"
            aria-label="Form Tambah Stok Produk"
            onClick={(e) => e.stopPropagation()}
            style={{ '--t-origin': 'top right' } as CSSProperties}
            className="t-modal-surface lg:t-collapse-in w-full max-h-[86dvh] overflow-y-auto lg:max-h-none lg:overflow-visible rounded-[22px] bg-night p-5 sm:p-6 text-on-night space-y-5 shadow-[0_24px_60px_rgba(15,23,42,0.4)] lg:shadow-none"
          >
            <div className="flex items-start justify-between gap-3 border-b border-white/14 pb-4">
              <div className="space-y-0.5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-focus-dark">
                  Input Stok Usaha
                </p>
                <h2 className="text-base sm:text-xl font-bold tracking-[-0.02em] text-white">
                  Tambah Stok Produk Baru
                </h2>
              </div>
              <button
                type="button"
                aria-label="Tutup form tambah stok"
                onClick={() => setShowAddStock(false)}
                className="t-press inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white hover:bg-white/20"
              >
                <X className="size-4" strokeWidth={2} aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleCreateStock} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label
                    htmlFor="add-stock-name"
                    className="block text-xs font-semibold text-on-night-muted"
                  >
                    Nama Produk / Menu *
                  </label>
                  <input
                    id="add-stock-name"
                    type="text"
                    required
                    autoFocus
                    value={stockMenuName}
                    onChange={(e) => setStockMenuName(e.target.value)}
                    placeholder="Contoh: Nasi Kebuli Kambing"
                    className="min-h-12 w-full rounded-[14px] border border-white/18 bg-white/6 px-4 text-sm text-white placeholder:text-on-night-muted/70 focus:border-focus-dark focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="add-stock-category"
                    className="block text-xs font-semibold text-on-night-muted"
                  >
                    Kategori Stok *
                  </label>
                  <input
                    id="add-stock-category"
                    type="text"
                    required
                    list="stock-category-suggestions"
                    value={stockCategoryInput}
                    onChange={(e) => setStockCategoryInput(e.target.value)}
                    placeholder="Contoh: Makanan Berat"
                    className="min-h-12 w-full rounded-[14px] border border-white/18 bg-white/6 px-4 text-sm text-white placeholder:text-on-night-muted/70 focus:border-focus-dark focus:outline-none"
                  />
                  <datalist id="stock-category-suggestions">
                    {categoryBreakdown.map((c) => (
                      <option key={c.category} value={c.category} />
                    ))}
                    <option value="Makanan Berat" />
                    <option value="Camilan & Dimsum" />
                    <option value="Minuman" />
                    <option value="Produk Utama" />
                  </datalist>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="add-stock-day"
                    className="block text-xs font-semibold text-on-night-muted"
                  >
                    Hari Jadwal *
                  </label>
                  <select
                    id="add-stock-day"
                    value={stockDaySlot}
                    onChange={(e) => setStockDaySlot(e.target.value)}
                    className="min-h-12 w-full rounded-[14px] border border-white/18 bg-night-card px-3 text-sm font-medium text-white focus:border-focus-dark focus:outline-none"
                  >
                    <option value="SENIN" className="bg-night">Senin</option>
                    <option value="SELASA" className="bg-night">Selasa</option>
                    <option value="RABU" className="bg-night">Rabu</option>
                    <option value="KAMIS" className="bg-night">Kamis</option>
                    <option value="JUMAT" className="bg-night">Jumat</option>
                    <option value="SABTU" className="bg-night">Sabtu</option>
                    <option value="MINGGU" className="bg-night">Minggu</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="add-stock-session"
                    className="block text-xs font-semibold text-on-night-muted"
                  >
                    Sesi *
                  </label>
                  <select
                    id="add-stock-session"
                    value={stockSessionSlot}
                    onChange={(e) => setStockSessionSlot(e.target.value)}
                    className="min-h-12 w-full rounded-[14px] border border-white/18 bg-night-card px-3 text-sm font-medium text-white focus:border-focus-dark focus:outline-none"
                  >
                    <option value="PAGI" className="bg-night">Pagi</option>
                    <option value="SIANG" className="bg-night">Siang</option>
                    <option value="SORE" className="bg-night">Sore</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="add-stock-qty"
                    className="block text-xs font-semibold text-on-night-muted"
                  >
                    Jumlah Stok *
                  </label>
                  <input
                    id="add-stock-qty"
                    type="number"
                    min={1}
                    max={500}
                    required
                    value={stockQuotaTotal}
                    onChange={(e) => setStockQuotaTotal(e.target.value)}
                    className="min-h-12 w-full rounded-[14px] border border-white/18 bg-white/6 px-3.5 text-sm font-bold tabular-nums text-white focus:border-focus-dark focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="add-stock-price"
                    className="block text-xs font-semibold text-on-night-muted"
                  >
                    Harga / Unit (Rp) *
                  </label>
                  <input
                    id="add-stock-price"
                    type="number"
                    min={0}
                    step={500}
                    required
                    value={stockUnitPrice}
                    onChange={(e) => setStockUnitPrice(e.target.value)}
                    className="min-h-12 w-full rounded-[14px] border border-white/18 bg-white/6 px-3.5 text-sm font-bold tabular-nums text-white focus:border-focus-dark focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
                <button
                  type="submit"
                  className="t-press inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-white px-6 text-sm font-semibold text-ink hover:bg-canvas whitespace-nowrap"
                >
                  <Plus className="size-4" strokeWidth={2.2} aria-hidden="true" />
                  <span>Simpan Stok</span>
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {isLoading ? (
        <StockBankSkeleton />
      ) : (
        <>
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

          {/* Mobile-Native E-Wallet Passbook Card (< 1024px: Crisp Passbook Header + White 2-Col Hairline Split) */}
          <section
            aria-label="Ringkasan Cepat E-Wallet Ponsel"
            className="lg:hidden overflow-hidden rounded-[20px] border border-hairline bg-surface"
          >
            <div
              data-surface="dark"
              className="flex items-center justify-between gap-3 bg-night px-4 py-3.5 text-on-night tabular-nums"
            >
              <div className="min-w-0">
                <span className="block text-[10px] font-semibold uppercase tracking-[0.08em] text-focus-dark">
                  Mutasi E-Wallet Hari Ini
                </span>
                <p className="mt-0.5 text-xl font-bold leading-none text-white">
                  +<CountUpNumber value={bankStats.totalIdr} format={formatIdr} />
                </p>
              </div>
              <span className="shrink-0 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white">
                {mutations.length} transaksi
              </span>
            </div>

            <div className="grid grid-cols-2 divide-x divide-hairline bg-surface tabular-nums">
              <button
                type="button"
                onClick={() =>
                  setMutationFilter(mutationFilter === 'USED' ? 'ALL' : 'USED')
                }
                className={`t-press relative min-h-12 px-4 py-3 text-left ${
                  mutationFilter === 'USED'
                    ? 'bg-safe-bg/60'
                    : 'hover:bg-canvas/60'
                }`}
              >
                <span className="block text-[11px] font-semibold text-safe">
                  Uang Terpakai ({bankStats.usedCount})
                </span>
                <span className="mt-0.5 block text-sm font-bold text-ink">
                  +<CountUpNumber value={bankStats.usedIdr} format={formatIdr} />
                </span>
                {mutationFilter === 'USED' && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-[2.5px] bg-safe"
                  />
                )}
              </button>

              <button
                type="button"
                onClick={() =>
                  setMutationFilter(mutationFilter === 'HELD' ? 'ALL' : 'HELD')
                }
                className={`t-press relative min-h-12 px-4 py-3 text-left ${
                  mutationFilter === 'HELD'
                    ? 'bg-risk-bg/65'
                    : 'hover:bg-canvas/60'
                }`}
              >
                <span className="block text-[11px] font-semibold text-risk">
                  Uang Tertahan ({bankStats.heldCount})
                </span>
                <span className="mt-0.5 block text-sm font-bold text-risk">
                  <CountUpNumber value={bankStats.heldIdr} format={formatIdr} />
                </span>
                {mutationFilter === 'HELD' && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-[2.5px] bg-risk"
                  />
                )}
              </button>
            </div>
          </section>

          {/* Stok Tersedia per Kategori (Backend-driven UMKM Category Strip) */}
          {categoryBreakdown.length > 0 && (
            <section
              aria-label="Stok Tersedia per Kategori"
              className="rounded-[20px] border border-hairline bg-surface p-4 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs sm:text-sm font-bold text-ink">
                  Stok Tersedia per Kategori
                </h2>
                <span className="text-[11px] font-semibold text-ink-muted tabular-nums">
                  {categoryBreakdown.length} kategori
                </span>
              </div>
              <div className="t-scroll-strip -mx-1 flex gap-2 overflow-x-auto px-1">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('ALL')}
                  className={`t-press inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-3.5 text-xs font-semibold tabular-nums ${
                    selectedCategory === 'ALL'
                      ? 'border-ink bg-ink text-white'
                      : 'border-hairline bg-canvas text-ink hover:border-ink/40'
                  }`}
                >
                  <span>Semua</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      selectedCategory === 'ALL'
                        ? 'bg-white/20 text-white'
                        : 'bg-surface text-ink-muted'
                    }`}
                  >
                    {stocks.reduce((s, st) => s + st.quota_remaining, 0)}
                  </span>
                </button>

                {categoryBreakdown.map((cat) => {
                  const isSelected = selectedCategory === cat.category
                  return (
                    <button
                      key={cat.category}
                      type="button"
                      onClick={() =>
                        setSelectedCategory(isSelected ? 'ALL' : cat.category)
                      }
                      className={`t-press inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-3.5 text-xs font-semibold tabular-nums ${
                        isSelected
                          ? 'border-accent bg-accent text-white'
                          : 'border-hairline bg-canvas text-ink hover:border-accent/50'
                      }`}
                    >
                      <span>{cat.category}</span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          isSelected
                            ? 'bg-white/20 text-white'
                            : 'bg-accent-soft text-accent'
                        }`}
                      >
                        {cat.remaining} tersedia
                      </span>
                    </button>
                  )
                })}
              </div>
            </section>
          )}

          {/* 2. Asymmetric Split: Left Visual Calendar Quota Board (7) + Right Deep-Navy E-Wallet Summary (5 on lg+) */}
          <div className="grid grid-cols-1 gap-4 lg:gap-6 lg:grid-cols-12 lg:items-start">
            <section
              aria-labelledby="stocks-heading"
              className="rounded-[22px] border border-hairline bg-surface p-4 sm:p-6 lg:col-span-7"
            >
              <div
                key={selectedDayKey ?? `week-${activeDateInputValue}`}
                ref={scheduleContainerRef}
                className="t-panel-swap space-y-5"
              >
                {!selectedDay ? (
                  <>
                    {/* Visual Calendar Header: Month + Date/Month/Year Picker + Week Switcher */}
                    <header className="flex flex-col gap-3 border-b border-hairline pb-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="space-y-0.5">
                        <h2
                          id="stocks-heading"
                          className="text-base font-bold text-ink"
                        >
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
                          onChange={(e) => {
                            setSelectedDateInput(e.target.value)
                            if (e.target.value) setSelectedDayKey(e.target.value)
                          }}
                          className="min-h-11 sm:min-h-9 flex-1 sm:flex-none rounded-full border border-hairline bg-canvas px-3 text-xs font-semibold text-ink tabular-nums focus:border-ink focus:outline-none"
                        />
                        {activeDateInputValue !== todayDateKey && (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedDateInput('')
                              setSelectedDayKey(null)
                            }}
                            className="t-press min-h-11 sm:min-h-9 rounded-full border border-accent/30 bg-accent-soft px-3 text-xs font-bold text-accent"
                          >
                            Hari Ini
                          </button>
                        )}
                        <button
                          type="button"
                          aria-label="Minggu sebelumnya"
                          onClick={() => shiftScheduleDays(-7)}
                          className="t-press inline-flex size-11 sm:size-9 items-center justify-center rounded-full border border-hairline bg-surface text-ink shadow-[0_2px_0_rgba(15,23,42,0.06)] hover:border-ink/40 active:shadow-none"
                        >
                          <ChevronLeft className="size-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          aria-label="Minggu berikutnya"
                          onClick={() => shiftScheduleDays(7)}
                          className="t-press inline-flex size-11 sm:size-9 items-center justify-center rounded-full border border-hairline bg-surface text-ink shadow-[0_2px_0_rgba(15,23,42,0.06)] hover:border-ink/40 active:shadow-none"
                        >
                          <ChevronRight className="size-4" aria-hidden="true" />
                        </button>
                      </div>
                    </header>

                    {/* 7-Day Visual Calendar Tiles (Horizontal snap-strip on phone, 4-col on small tablet, 7-col on md+) */}
                    <div
                      role="list"
                      aria-label="Kalender mingguan kuota dapur"
                      className="t-scroll-strip -mx-1 flex gap-2 overflow-x-auto px-1 pb-1 snap-x snap-mandatory sm:mx-0 sm:grid sm:grid-cols-4 sm:gap-2.5 sm:overflow-visible sm:px-0 sm:pb-0 md:grid-cols-7"
                    >
                      {scheduleDays.map((day) => {
                        const hasSlots = day.stocks.length > 0
                        return (
                          <button
                            key={day.dateKey}
                            type="button"
                            onClick={() => setSelectedDayKey(day.dateKey)}
                            aria-label={`Buka rincian loyang ${day.fullDateLabel}`}
                            className={`t-press group flex min-w-[78px] shrink-0 snap-start flex-col items-center justify-between gap-2.5 rounded-[16px] border px-2 py-3 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:min-w-0 sm:shrink ${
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

            {/* Right: Deep-Navy E-Wallet Reconciliation Card (Desktop lg+) */}
            <aside
              data-surface="dark"
              aria-label="Ringkasan Mutasi E-Wallet"
              className="hidden lg:block rounded-[22px] bg-night p-6 text-on-night space-y-5 lg:col-span-5"
            >
              <div className="space-y-1 border-b border-white/14 pb-4">
                <p className="text-xs font-semibold uppercase tracking-[0.08em] text-focus-dark">
                  E-Wallet Terhubung (Sintetis)
                </p>
                <p className="font-sans text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-white tabular-nums">
                  <CountUpNumber value={bankStats.totalIdr} format={formatIdr} />
                </p>
                <p className="text-xs text-on-night-muted">
                  Total transfer e-wallet (GoPay, ShopeePay, DANA, OVO) hari ini
                </p>
              </div>

              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() =>
                    setMutationFilter(mutationFilter === 'USED' ? 'ALL' : 'USED')
                  }
                  className={`t-press flex w-full items-center justify-between gap-3 rounded-[16px] border p-4 text-left ${
                    mutationFilter === 'USED'
                      ? 'border-focus-dark bg-white/14'
                      : 'border-white/14 bg-white/6 hover:bg-white/12'
                  }`}
                >
                  <div>
                    <p className="text-sm font-bold text-white">Uang Terpakai</p>
                    <p className="text-xs text-on-night-muted tabular-nums">
                      {bankStats.usedCount} mutasi cocok pesanan
                    </p>
                  </div>
                  <span className="text-base font-bold text-emerald-300 tabular-nums">
                    +{formatIdr(bankStats.usedIdr)}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setMutationFilter(mutationFilter === 'HELD' ? 'ALL' : 'HELD')
                  }
                  className={`t-press flex w-full items-center justify-between gap-3 rounded-[16px] border p-4 text-left ${
                    mutationFilter === 'HELD'
                      ? 'border-rose-300/70 bg-white/14'
                      : 'border-white/14 bg-white/6 hover:bg-white/12'
                  }`}
                >
                  <div>
                    <p className="text-sm font-bold text-white">Uang Tertahan</p>
                    <p className="text-xs text-on-night-muted tabular-nums">
                      {bankStats.heldCount} mutasi menunggu putusan
                    </p>
                  </div>
                  <span className="text-base font-bold text-rose-200 tabular-nums">
                    {formatIdr(bankStats.heldIdr)}
                  </span>
                </button>
              </div>

              <p className="text-xs leading-relaxed text-on-night-muted">
                Mutasi hanya dicatat sebagai terpakai atau tertahan sampai diverifikasi oleh pemilik usaha.
              </p>
            </aside>
          </div>

          {/* 3. Authentic E-Wallet Mutation Ledger (Origin Menu Filter + Terpakai/Tertahan only) */}
          <section
            aria-labelledby="mutations-heading"
            className="rounded-[20px] sm:rounded-[22px] border border-hairline bg-surface"
          >
            <div className="flex flex-col gap-3 border-b border-hairline p-4 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex items-center justify-between gap-2">
                <h2 id="mutations-heading" className="text-base font-bold text-ink">
                  Buku Mutasi E-Wallet
                </h2>
                <span className="rounded-full bg-canvas border border-hairline px-2.5 py-0.5 text-[11px] font-bold text-ink-muted tabular-nums">
                  {filteredMutations.length} mutasi
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:flex sm:items-center">
                <OriginSelect<MutationFilter>
                  ariaLabel="Filter status mutasi e-wallet"
                  value={mutationFilter}
                  onChange={setMutationFilter}
                  align="left"
                  options={[
                    {
                      value: 'ALL',
                      label: 'Semua Mutasi',
                      count: mutations.length,
                    },
                    {
                      value: 'USED',
                      label: 'Uang Terpakai',
                      count: bankStats.usedCount,
                      dotClass: 'bg-safe',
                    },
                    {
                      value: 'HELD',
                      label: 'Uang Tertahan',
                      count: bankStats.heldCount,
                      dotClass: 'bg-risk',
                    },
                  ]}
                />

                <div className="relative w-full sm:w-64">
                  <Search
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-ink-muted"
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />
                  <label htmlFor="mutation-search" className="sr-only">
                    Cari e-wallet, pengirim, atau kode referensi mutasi
                  </label>
                  <input
                    id="mutation-search"
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari GoPay / ShopeePay / ref..."
                    className="min-h-12 sm:min-h-11 w-full rounded-full border border-hairline bg-canvas pl-10 pr-4 text-xs sm:text-sm font-medium text-ink placeholder:text-ink-muted focus:border-ink focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {filteredMutations.length === 0 ? (
              <p role="status" className="px-4 sm:px-6 py-8 text-sm text-ink-muted">
                Tidak ada catatan mutasi e-wallet yang cocok dengan filter ini.
              </p>
            ) : (
              <ul className="divide-y divide-hairline overflow-hidden rounded-b-[20px] sm:rounded-b-[22px]">
                {filteredMutations.map((m, idx) => {
                  const isUsed = m.claimed_by_chat_id !== null
                  const cleanBank = m.sender_bank_name
                    .replace(/\[.*?\]/g, '')
                    .trim()
                  return (
                    <li
                      key={`${mutationFilter}-${m.id}`}
                      style={{ '--stagger-i': Math.min(idx, 8) } as CSSProperties}
                      className="t-stagger-item flex items-start justify-between gap-3 px-4 py-3.5 sm:px-6 sm:py-4 hover:bg-canvas/55 transition-colors"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <span
                          aria-hidden="true"
                          className={`mt-0.5 flex size-9 sm:size-10 shrink-0 items-center justify-center rounded-full border ${
                            isUsed
                              ? 'border-safe-border bg-safe-bg text-safe'
                              : 'border-risk-border bg-risk-bg text-risk'
                          }`}
                        >
                          <ArrowDownLeft className="size-4 sm:size-5" strokeWidth={2.2} />
                        </span>

                        <div className="min-w-0 space-y-0.5">
                          <p className="truncate text-sm font-bold text-ink leading-snug">
                            {m.raw_description || cleanBank}
                          </p>
                          <p className="truncate text-[11px] sm:text-xs font-medium text-ink-muted tabular-nums">
                            {formatShortTime(m.mutation_time)} · {cleanBank}
                          </p>
                          <p className="text-[11px] font-semibold text-ink-muted/85 tabular-nums">
                            Ref: {m.reference_code}
                          </p>
                        </div>
                      </div>

                      <div className="shrink-0 text-right tabular-nums">
                        <p
                          className={`font-sans text-sm sm:text-base font-bold leading-snug ${
                            isUsed ? 'text-safe' : 'text-risk'
                          }`}
                        >
                          +{formatIdr(m.amount_idr)}
                        </p>
                        <span
                          className={`mt-1 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                            isUsed
                              ? 'border-safe-border bg-safe-bg text-safe'
                              : 'border-risk-border bg-risk-bg text-risk'
                          }`}
                        >
                          {isUsed ? (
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
                          <span>{isUsed ? 'Terpakai' : 'Tertahan'}</span>
                        </span>
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>
        </>
      )}

      {/* Mobile & Tablet Floating "+" Button (Portaled to body so always viewport-fixed during scroll, only on /stok) */}
      {!showAddStock &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            aria-label="Tambah Stok Cepat"
            className="fixed right-4 bottom-[calc(5.25rem+env(safe-area-inset-bottom,0px))] z-40 lg:hidden"
          >
            <button
              type="button"
              aria-label="Tambah stok produk baru"
              onClick={() => {
                setStockFeedback(null)
                setShowAddStock(true)
              }}
              className="t-press inline-flex size-14 items-center justify-center rounded-full bg-ink text-white shadow-[0_14px_32px_rgba(15,23,42,0.34)] hover:bg-ink-hover"
            >
              <Plus className="size-6" strokeWidth={2.3} aria-hidden="true" />
            </button>
          </div>,
          document.body,
        )}
    </div>
  )
}
