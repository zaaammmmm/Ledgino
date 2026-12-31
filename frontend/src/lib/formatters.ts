import type { ProcessingStatus } from '@/types/api'

export function formatSlotLabel(raw: string): string {
  return raw
    .toLowerCase()
    .split('_')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

export function formatIdr(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount)
}

export function formatGroupedDigits(raw: string): string {
  const digits = raw.replace(/\D/g, '')
  if (!digits) return ''
  return new Intl.NumberFormat('id-ID').format(Number(digits))
}

export function formatShortTime(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

export const FRIENDLY_STATUS: Record<
  ProcessingStatus,
  { label: string; badgeClass: string }
> = {
  ALLOCATED: {
    label: 'Sudah Cocok',
    badgeClass: 'border-safe-border bg-safe-bg text-safe',
  },
  RESCHEDULE_OFFERED: {
    label: 'Tawaran Jadwal',
    badgeClass: 'border-info-border bg-info-bg text-info',
  },
  AWAITING_APPROVAL: {
    label: 'Menunggu Putusan',
    badgeClass: 'border-wait-border bg-wait-bg text-wait',
  },
  UNPROCESSED: {
    label: 'Baru Masuk',
    badgeClass: 'border-wait-border bg-wait-bg text-wait',
  },
  PROCESSING: {
    label: 'Sedang Dicek',
    badgeClass: 'border-info-border bg-info-bg text-info',
  },
  HOLD_VERIFICATION: {
    label: 'Perlu Dicek',
    badgeClass: 'border-risk-border bg-risk-bg text-risk',
  },
  REJECTED: {
    label: 'Ditolak',
    badgeClass: 'border-neutral-border bg-neutral-bg text-neutral',
  },
}
