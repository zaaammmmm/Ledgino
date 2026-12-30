import { formatSlotLabel } from '@/lib/formatters'
import type { KitchenStock } from '@/types/api'

export type MutationFilter = 'ALL' | 'USED' | 'HELD'

export const DAY_SHORT_ID = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'] as const
export const DAY_FULL_ID = [
  'Minggu',
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
] as const
export const MONTH_SHORT_ID = [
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
export const MONTH_FULL_ID = [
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
export const SLOT_DAY_INDEX: Record<string, number> = {
  SENIN: 0,
  SELASA: 1,
  RABU: 2,
  KAMIS: 3,
  JUMAT: 4,
  SABTU: 5,
  MINGGU: 6,
}

export interface ScheduleDayCell {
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

export function toLocalDateKey(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function getMondayOfWeek(d: Date): Date {
  const copy = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  const dow = copy.getDay()
  const diffToMonday = dow === 0 ? -6 : 1 - dow
  copy.setDate(copy.getDate() + diffToMonday)
  return copy
}

export function getSlotTimeLabel(poSlot: string): string {
  const parts = poSlot.split('_').filter(Boolean)
  if (parts.length <= 1) return formatSlotLabel(poSlot)
  return formatSlotLabel(parts.slice(1).join('_'))
}

export function resolveStockDayIndex(stock: KitchenStock): number {
  const firstToken = stock.po_slot.toUpperCase().split('_')[0] ?? ''
  if (firstToken in SLOT_DAY_INDEX) {
    return SLOT_DAY_INDEX[firstToken]
  }
  const dt = new Date(stock.updated_at)
  if (Number.isNaN(dt.getTime())) return 5
  const dow = dt.getDay()
  return dow === 0 ? 6 : dow - 1
}
