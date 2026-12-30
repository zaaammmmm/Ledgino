import type { BankMutation, KitchenStock } from '@/types/api'
import {
  DAY_FULL_ID,
  DAY_SHORT_ID,
  getMondayOfWeek,
  MONTH_FULL_ID,
  MONTH_SHORT_ID,
  resolveStockDayIndex,
  toLocalDateKey,
} from '@/lib/stockCalendarUtils'
import type { MutationFilter, ScheduleDayCell } from '@/lib/stockCalendarUtils'

export interface CategoryBreakdownItem {
  category: string
  remaining: number
  total: number
  items: number
}

export interface StockStats {
  totalQuota: number
  allocatedQuota: number
  remainingQuota: number
  soldRevenue: number
  maxRevenue: number
}

export interface BankStats {
  totalIdr: number
  usedCount: number
  usedIdr: number
  heldCount: number
  heldIdr: number
}

export function computeCategoryBreakdown(
  stocks: KitchenStock[],
): CategoryBreakdownItem[] {
  const map = new Map<string, CategoryBreakdownItem>()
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
}

export function filterStocksByCategory(
  stocks: KitchenStock[],
  selectedCategory: string,
): KitchenStock[] {
  if (selectedCategory === 'ALL') return stocks
  return stocks.filter(
    (st) => (st.category?.trim() || 'Produk Utama') === selectedCategory,
  )
}

export function computeStockStats(filteredStocks: KitchenStock[]): StockStats {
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
}

export function getLatestStockAnchorDate(stocks: KitchenStock[]): Date {
  const validTimes = stocks
    .map((s) => new Date(s.updated_at).getTime())
    .filter((t) => Number.isFinite(t))
  return validTimes.length > 0 ? new Date(Math.max(...validTimes)) : new Date()
}

export function buildStockScheduleWeek(
  filteredStocks: KitchenStock[],
  todayAnchor: Date,
  effectiveAnchor: Date,
  activeDateInputValue: string,
) {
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

  const scheduleDays: ScheduleDayCell[] = Array.from({ length: 7 }, (_, i) => {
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

  const first = scheduleDays[0].date
  const last = scheduleDays[6].date
  const monthHeaderLabel =
    first.getMonth() === last.getMonth()
      ? `${MONTH_FULL_ID[last.getMonth()]} ${last.getFullYear()}`
      : `${MONTH_SHORT_ID[first.getMonth()]} – ${MONTH_SHORT_ID[last.getMonth()]} ${last.getFullYear()}`

  const activeScheduleDays = scheduleDays
    .filter((d) => d.stocks.length > 0)
    .sort((a, b) => {
      if (a.dateKey === activeDateInputValue) return -1
      if (b.dateKey === activeDateInputValue) return 1
      return a.dateKey.localeCompare(b.dateKey)
    })

  return {
    scheduleDays,
    monthHeaderLabel,
    activeScheduleDays,
  }
}

export function computeBankStats(mutations: BankMutation[]): BankStats {
  const used = mutations.filter((m) => m.claimed_by_chat_id !== null)
  const held = mutations.filter((m) => m.claimed_by_chat_id === null)
  return {
    totalIdr: mutations.reduce((s, m) => s + m.amount_idr, 0),
    usedCount: used.length,
    usedIdr: used.reduce((s, m) => s + m.amount_idr, 0),
    heldCount: held.length,
    heldIdr: held.reduce((s, m) => s + m.amount_idr, 0),
  }
}

export function filterMutationsList(
  mutations: BankMutation[],
  mutationFilter: MutationFilter,
  searchQuery: string,
): BankMutation[] {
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
}
