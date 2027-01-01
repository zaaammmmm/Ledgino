import { useEffect, useMemo, useState, type RefObject } from 'react'
import gsap from 'gsap'
import { useWorkspace } from '@/hooks/useWorkspace'
import {
  DEFAULT_UMKM_PROFILE,
  loadUmkmProfile,
  UMKM_PROFILE_UPDATED_EVENT,
  type UmkmCategory,
  type UmkmSetupProfile,
} from '@/lib/umkmProfile'
import type { KitchenStock } from '@/types/api'
import { toLocalDateKey, type MutationFilter } from '@/lib/stockCalendarUtils'
import {
  buildStockScheduleWeek,
  computeBankStats,
  computeCategoryBreakdown,
  computeStockStats,
  filterMutationsList,
  filterStocksByCategory,
  getLatestStockAnchorDate,
} from '@/lib/stockBank/stockBankMetrics'

export function useStockBankState(
  scheduleContainerRef: RefObject<HTMLDivElement | null>,
) {
  const { workspace, isLoading, errorMessage, refreshWorkspace, addStock } =
    useWorkspace()

  const [mutationFilter, setMutationFilter] = useState<MutationFilter>('ALL')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL')
  const [selectedDateInput, setSelectedDateInput] = useState<string>('')
  const [selectedDayKey, setSelectedDayKey] = useState<string | null>(null)
  const [showAddStock, setShowAddStock] = useState(false)
  const [stockFeedback, setStockFeedback] = useState<string | null>(null)
  const [businessCategory, setBusinessCategory] = useState<UmkmCategory>(
    () => loadUmkmProfile()?.category ?? DEFAULT_UMKM_PROFILE.category,
  )

  useEffect(() => {
    const onProfileUpdated = (e: Event) => {
      const detail = (e as CustomEvent<UmkmSetupProfile>).detail
      setBusinessCategory(
        detail?.category ??
          loadUmkmProfile()?.category ??
          DEFAULT_UMKM_PROFILE.category,
      )
    }
    window.addEventListener(UMKM_PROFILE_UPDATED_EVENT, onProfileUpdated)
    return () => {
      window.removeEventListener(UMKM_PROFILE_UPDATED_EVENT, onProfileUpdated)
    }
  }, [])

  useEffect(() => {
    document.title = 'Stok & E-Wallet | Ledgino'
    return () => {
      document.title = 'Ledgino'
    }
  }, [])

  const stocks = useMemo(() => workspace?.stocks ?? [], [workspace?.stocks])
  const categoryBreakdown = useMemo(
    () => computeCategoryBreakdown(stocks),
    [stocks],
  )
  const filteredStocks = useMemo(
    () => filterStocksByCategory(stocks, selectedCategory),
    [stocks, selectedCategory],
  )
  const mutations = useMemo(
    () => workspace?.mutations ?? [],
    [workspace?.mutations],
  )
  const ticketsByStockId = useMemo(
    () =>
      new Map((workspace?.kitchen_tickets ?? []).map((t) => [t.stock_id, t])),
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

  const stockStats = useMemo(
    () => computeStockStats(filteredStocks),
    [filteredStocks],
  )
  const totalRemainingAll = useMemo(
    () => stocks.reduce((s, st) => s + st.quota_remaining, 0),
    [stocks],
  )
  const todayAnchor = useMemo(() => getLatestStockAnchorDate(stocks), [stocks])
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

  function handleDateInputChange(value: string) {
    setSelectedDateInput(value)
    if (value) setSelectedDayKey(value)
  }

  function handleResetToday() {
    setSelectedDateInput('')
    setSelectedDayKey(null)
  }

  const { scheduleDays, monthHeaderLabel, activeScheduleDays } = useMemo(
    () =>
      buildStockScheduleWeek(
        filteredStocks,
        todayAnchor,
        effectiveAnchor,
        activeDateInputValue,
      ),
    [filteredStocks, todayAnchor, effectiveAnchor, activeDateInputValue],
  )

  const selectedDay = useMemo(
    () => scheduleDays.find((d) => d.dateKey === selectedDayKey) ?? null,
    [scheduleDays, selectedDayKey],
  )

  const bankStats = useMemo(() => computeBankStats(mutations), [mutations])
  const filteredMutations = useMemo(
    () => filterMutationsList(mutations, mutationFilter, searchQuery),
    [mutations, mutationFilter, searchQuery],
  )

  useEffect(() => {
    const el = scheduleContainerRef.current
    if (!el) return
    const reduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches
    if (reduced) return

    const ctx = gsap.context(() => {
      gsap.fromTo(
        el,
        { opacity: 0, y: 8 },
        { opacity: 1, y: 0, duration: 0.35, ease: 'power2.out' },
      )
    }, scheduleContainerRef)

    return () => ctx.revert()
  }, [selectedDayKey, activeDateInputValue, scheduleContainerRef])

  async function handleCreateStock(newStock: KitchenStock, feedback: string) {
    await addStock(newStock)
    setShowAddStock(false)
    setSelectedCategory('ALL')
    setStockFeedback(feedback)
  }

  return {
    isLoading,
    errorMessage,
    refreshWorkspace,
    mutations,
    categoryBreakdown,
    ticketsByStockId,
    pendingByStockId,
    stockStats,
    totalRemainingAll,
    todayDateKey,
    activeDateInputValue,
    scheduleDays,
    monthHeaderLabel,
    activeScheduleDays,
    selectedDay,
    selectedDayKey,
    setSelectedDayKey,
    bankStats,
    filteredMutations,
    mutationFilter,
    setMutationFilter,
    searchQuery,
    setSearchQuery,
    selectedCategory,
    setSelectedCategory,
    showAddStock,
    setShowAddStock,
    stockFeedback,
    setStockFeedback,
    businessCategory,
    shiftScheduleDays,
    handleDateInputChange,
    handleResetToday,
    handleCreateStock,
  }
}
