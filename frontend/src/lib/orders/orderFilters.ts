import type { IncomingChatSummary } from '@/types/api'
import type { OrderFilterKey } from './ordersAnalytics'

export type SortOption = 'NEWEST' | 'RISK_FIRST' | 'HIGHEST_AMOUNT'

export type BusinessCategoryOption =
  | 'F&B / Kuliner'
  | 'Fashion & Busana'
  | 'Kriya & Kerajinan'
  | 'Sembako & Retail'
  | 'Jasa & Layanan'

export type PaymentChannelOption =
  | 'EWALLET_GOPAY'
  | 'EWALLET_SHOPEEPAY'
  | 'EWALLET_DANA'
  | 'EWALLET_OVO'
  | 'EWALLET_LINKAJA'

export const BUSINESS_CATEGORIES: BusinessCategoryOption[] = [
  'F&B / Kuliner',
  'Fashion & Busana',
  'Kriya & Kerajinan',
  'Sembako & Retail',
  'Jasa & Layanan',
]

export const PAYMENT_CHANNELS: Array<{
  value: PaymentChannelOption
  label: string
}> = [
  { value: 'EWALLET_GOPAY', label: 'GoPay' },
  { value: 'EWALLET_SHOPEEPAY', label: 'ShopeePay' },
  { value: 'EWALLET_DANA', label: 'DANA' },
  { value: 'EWALLET_OVO', label: 'OVO' },
  { value: 'EWALLET_LINKAJA', label: 'LinkAja' },
]

export interface OrderFilterCounts {
  ALL: number
  HOLD: number
  DONE: number
  PENDING: number
}

export function getInitials(name: string): string {
  const clean = name.replace(/\[.*?\]/g, '').trim()
  const parts = clean.split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'P'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
}

export function getOrderFilterCounts(
  chats: IncomingChatSummary[],
): OrderFilterCounts {
  return {
    ALL: chats.length,
    HOLD: chats.filter((c) => c.processing_status === 'HOLD_VERIFICATION')
      .length,
    DONE: chats.filter(
      (c) =>
        c.processing_status === 'ALLOCATED' ||
        c.processing_status === 'RESCHEDULE_OFFERED',
    ).length,
    PENDING: chats.filter(
      (c) =>
        c.processing_status === 'UNPROCESSED' ||
        c.processing_status === 'PROCESSING' ||
        c.processing_status === 'AWAITING_APPROVAL',
    ).length,
  }
}

export function filterAndSortOrders(
  chats: IncomingChatSummary[],
  filter: OrderFilterKey,
  sortBy: SortOption,
  searchQuery: string,
): IncomingChatSummary[] {
  const q = searchQuery.trim().toLowerCase()
  const list = chats.filter((chat) => {
    if (filter === 'PENDING') {
      const isPending =
        chat.processing_status === 'UNPROCESSED' ||
        chat.processing_status === 'PROCESSING' ||
        chat.processing_status === 'AWAITING_APPROVAL'
      if (!isPending) return false
    } else if (filter === 'HOLD') {
      if (chat.processing_status !== 'HOLD_VERIFICATION') return false
    } else if (filter === 'DONE') {
      const isDone =
        chat.processing_status === 'ALLOCATED' ||
        chat.processing_status === 'RESCHEDULE_OFFERED'
      if (!isDone) return false
    }

    if (!q) return true
    return (
      chat.sender_display_name.toLowerCase().includes(q) ||
      chat.message_text.toLowerCase().includes(q)
    )
  })

  return [...list].sort((a, b) => {
    if (sortBy === 'RISK_FIRST') {
      const score = (s: string) =>
        s === 'HOLD_VERIFICATION' ? 0 : s === 'AWAITING_APPROVAL' ? 1 : 2
      const diff = score(a.processing_status) - score(b.processing_status)
      if (diff !== 0) return diff
    }
    if (sortBy === 'HIGHEST_AMOUNT') {
      const amtA = a.extracted_receipt_cache?.claimed_amount_idr ?? 0
      const amtB = b.extracted_receipt_cache?.claimed_amount_idr ?? 0
      if (amtB !== amtA) return amtB - amtA
    }
    return Date.parse(b.received_at) - Date.parse(a.received_at)
  })
}
