import type { IncomingChatSummary } from '@/types/api'
import { formatShortTime } from '@/lib/formatters'
import {
  DAY_FULL_ID,
  DAY_SHORT_ID,
  getMondayOfWeek,
  MONTH_FULL_ID,
  MONTH_SHORT_ID,
  toLocalDateKey,
} from '@/lib/stockCalendarUtils'

export type OrderFilterKey = 'ALL' | 'PENDING' | 'DONE' | 'HOLD'

export interface DayBucket {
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

export interface OrdersMoneySummary {
  doneCount: number
  doneAmount: number
  holdCount: number
  holdAmount: number
  pendingCount: number
  pendingAmount: number
  withReceipt: number
}

export function formatCompactRp(amount: number): string {
  if (amount <= 0) return ''
  if (amount >= 1_000_000) {
    const jt = amount / 1_000_000
    return `${jt % 1 === 0 ? jt.toFixed(0) : jt.toFixed(1).replace('.', ',')}jt`
  }
  return `${Math.round(amount / 1_000)}rb`
}

export function getLatestChatDate(chats: IncomingChatSummary[]): Date {
  const validTimes = chats
    .map((c) => new Date(c.received_at).getTime())
    .filter((t) => Number.isFinite(t))
  if (validTimes.length === 0) return new Date()
  return new Date(Math.max(...validTimes))
}

export function buildWeeklyOrderBuckets(
  chats: IncomingChatSummary[],
  effectiveAnchorDate: Date,
) {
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

  const weekDays: DayBucket[] = Array.from({ length: 7 }, (_, index) => {
    const d = new Date(
      monday.getFullYear(),
      monday.getMonth(),
      monday.getDate() + index,
    )
    const dateKey = toLocalDateKey(d)
    const dayChats = [...(chatsByDate.get(dateKey) ?? [])].sort(
      (a, b) =>
        new Date(a.received_at).getTime() - new Date(b.received_at).getTime(),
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
      const lastT = formatShortTime(dayChats[dayChats.length - 1].received_at)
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

  const first = weekDays[0].date
  const last = weekDays[6].date
  const sameMonth = first.getMonth() === last.getMonth()
  const weekRangeLabel = sameMonth
    ? `${first.getDate()} – ${last.getDate()} ${MONTH_FULL_ID[last.getMonth()]} ${last.getFullYear()}`
    : `${first.getDate()} ${MONTH_SHORT_ID[first.getMonth()]} – ${last.getDate()} ${MONTH_SHORT_ID[last.getMonth()]} ${last.getFullYear()}`

  const maxCount = Math.max(1, ...weekDays.map((d) => d.totalCount))
  const activeDayShortcuts = weekDays.filter((d) => d.totalCount > 0)

  return {
    weekDays,
    weekRangeLabel,
    maxCount,
    activeDayShortcuts,
  }
}

export function computeOrdersSummary(
  chats: IncomingChatSummary[],
): OrdersMoneySummary {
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
}
