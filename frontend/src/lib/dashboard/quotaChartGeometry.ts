import type {
  IncomingChatSummary,
  KitchenStock,
  PendingApproval,
} from '@/types/api'

export function polarToCartesian(
  cx: number,
  cy: number,
  r: number,
  angleDeg: number,
): { x: number; y: number } {
  const rad = ((angleDeg - 90) * Math.PI) / 180
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  }
}

export function describeAnnularSector(
  cx: number,
  cy: number,
  innerR: number,
  outerR: number,
  startDeg: number,
  endDeg: number,
): string {
  const sweep = Math.min(359.99, Math.max(0.5, endDeg - startDeg))
  const finalEnd = startDeg + sweep
  const outerStart = polarToCartesian(cx, cy, outerR, startDeg)
  const outerEnd = polarToCartesian(cx, cy, outerR, finalEnd)
  const innerEnd = polarToCartesian(cx, cy, innerR, finalEnd)
  const innerStart = polarToCartesian(cx, cy, innerR, startDeg)
  const largeArc = sweep > 180 ? 1 : 0

  return [
    `M ${outerStart.x.toFixed(2)} ${outerStart.y.toFixed(2)}`,
    `A ${outerR} ${outerR} 0 ${largeArc} 1 ${outerEnd.x.toFixed(2)} ${outerEnd.y.toFixed(2)}`,
    `L ${innerEnd.x.toFixed(2)} ${innerEnd.y.toFixed(2)}`,
    `A ${innerR} ${innerR} 0 ${largeArc} 0 ${innerStart.x.toFixed(2)} ${innerStart.y.toFixed(2)}`,
    'Z',
  ].join(' ')
}

export function describeArcLine(
  cx: number,
  cy: number,
  r: number,
  startDeg: number,
  endDeg: number,
): string {
  const sweep = Math.min(359.99, Math.max(1, endDeg - startDeg))
  const finalEnd = startDeg + sweep
  const start = polarToCartesian(cx, cy, r, startDeg)
  const end = polarToCartesian(cx, cy, r, finalEnd)
  const largeArc = sweep > 180 ? 1 : 0
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`
}

export function sliceOffset(
  startDeg: number,
  endDeg: number,
  distance: number,
): { x: number; y: number } {
  const midDeg = (startDeg + endDeg) / 2
  const rad = ((midDeg - 90) * Math.PI) / 180
  return {
    x: Math.cos(rad) * distance,
    y: Math.sin(rad) * distance,
  }
}

export function readPendingQty(approval: PendingApproval): number {
  const payload = approval.agent_proposed_payload
  const raw =
    approval.tool_name === 'propose_reschedule_offer'
      ? payload.offered_qty
      : payload.allocated_qty
  return typeof raw === 'number' && Number.isFinite(raw) ? raw : 0
}

export interface CashflowSummary {
  verifiedRupiah: number
  heldRupiah: number
  allocatedChatsCount: number
  safeRatio: number
  riskRatio: number
  safePercent: number
}

export function computeCashflowSummary(
  chats: IncomingChatSummary[],
): CashflowSummary {
  let verifiedRupiah = 0
  let heldRupiah = 0
  let allocatedChatsCount = 0

  for (const chat of chats) {
    const amount = chat.extracted_receipt_cache?.claimed_amount_idr ?? 0
    if (
      chat.processing_status === 'ALLOCATED' ||
      chat.processing_status === 'RESCHEDULE_OFFERED'
    ) {
      verifiedRupiah += amount
      allocatedChatsCount += 1
    } else if (chat.processing_status === 'HOLD_VERIFICATION') {
      heldRupiah += amount
    }
  }

  const totalRupiah = verifiedRupiah + heldRupiah
  const safeRatio = totalRupiah > 0 ? verifiedRupiah / totalRupiah : 1
  const riskRatio = totalRupiah > 0 ? heldRupiah / totalRupiah : 0

  return {
    verifiedRupiah,
    heldRupiah,
    allocatedChatsCount,
    safeRatio,
    riskRatio,
    safePercent: Math.round(safeRatio * 100),
  }
}

export interface ActiveSlotMetrics {
  allocatedPct: number
  remainingPct: number
  isLow: boolean
  pendingBoxes: number
  shortfall: number
  orderedVsRemainingGap: number
}

export function computeActiveSlotMetrics(
  activeStock: KitchenStock | null,
  pendingApprovals: PendingApproval[],
): ActiveSlotMetrics {
  const allocatedPct =
    activeStock && activeStock.quota_total > 0
      ? Math.min(
          100,
          Math.round(
            (activeStock.quota_allocated / activeStock.quota_total) * 100,
          ),
        )
      : 0
  const remainingPct = activeStock ? Math.max(0, 100 - allocatedPct) : 0
  const isLow = activeStock ? activeStock.quota_remaining <= 2 : false

  const pendingBoxes = activeStock
    ? pendingApprovals
        .filter(
          (p) =>
            p.approval_status === 'PENDING' &&
            p.risk_level === 'MEDIUM' &&
            p.target_stock_id === activeStock.id,
        )
        .reduce((sum, p) => sum + readPendingQty(p), 0)
    : 0

  const shortfall =
    activeStock && pendingBoxes > activeStock.quota_remaining
      ? pendingBoxes - activeStock.quota_remaining
      : 0
  const orderedVsRemainingGap = activeStock
    ? Math.abs(activeStock.quota_allocated - activeStock.quota_remaining)
    : 0

  return {
    allocatedPct,
    remainingPct,
    isLow,
    pendingBoxes,
    shortfall,
    orderedVsRemainingGap,
  }
}

export interface SteppedPieGeometry {
  allocStart: number
  allocEnd: number
  remStart: number
  remEnd: number
  allocShift: { x: number; y: number }
  remShift: { x: number; y: number }
  pendingArcSweep: number
}

export function computeSteppedPieGeometry(
  stock: KitchenStock,
  pendingBoxes: number,
  activeSlice: 'allocated' | 'remaining' | null,
): SteppedPieGeometry {
  const hasBothSlices = stock.quota_allocated > 0 && stock.quota_remaining > 0
  const sliceGap = hasBothSlices ? 2.5 : 0
  const allocatedSweep =
    stock.quota_allocated <= 0
      ? 0
      : stock.quota_remaining <= 0
        ? 359.99
        : Math.max(
            20,
            Math.min(
              340,
              (stock.quota_allocated / Math.max(1, stock.quota_total)) * 360,
            ),
          )

  const allocStart = sliceGap
  const allocEnd = Math.max(allocStart + 1, allocatedSweep - sliceGap)
  const remStart = hasBothSlices ? allocatedSweep + sliceGap : 0
  const remEnd = hasBothSlices ? 360 - sliceGap : 359.99

  return {
    allocStart,
    allocEnd,
    remStart,
    remEnd,
    allocShift:
      activeSlice === 'allocated'
        ? sliceOffset(allocStart, allocEnd, 7)
        : { x: 0, y: 0 },
    remShift:
      activeSlice === 'remaining'
        ? sliceOffset(remStart, remEnd, 7)
        : { x: 0, y: 0 },
    pendingArcSweep:
      pendingBoxes > 0 && stock.quota_total > 0
        ? Math.min(350, (pendingBoxes / stock.quota_total) * 360)
        : 0,
  }
}
