import { PREVIEW_EVENT_LABELS } from '@/data/previewMock'
import type { AgentTraceEvent } from '@/types/api'

export function formatIdr(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount)
}

export function cleanDisplayName(raw: string): string {
  return raw.replace(/\[.*?\]/g, '').trim()
}

export function formatClock(iso: string): string {
  const match = iso.match(/T(\d{2}:\d{2}:\d{2})/)
  return match ? match[1] : iso
}

export function formatPayloadValue(key: string, value: unknown): string {
  if (value === null || value === undefined) return '—'
  if (key.includes('qty') && typeof value === 'number') return `${value} box`
  return String(value)
}

export function buildReasoningMarkdown(trace: AgentTraceEvent[]): {
  fullText: string
  tokens: string[]
  stepEndTokenIdx: number[]
} {
  const lines = trace.map((item) => {
    const label = PREVIEW_EVENT_LABELS[item.event_type] ?? item.event_type
    const clock = formatClock(item.timestamp)
    const prefix = item.event_type === 'REPLAN' ? '> ' : ''
    return `${prefix}**${clock} · ${label}:** ${item.summary}`
  })

  const tokens: string[] = []
  const stepEndTokenIdx: number[] = []
  lines.forEach((line, idx) => {
    const words = line.split(' ')
    words.forEach((w, wIdx) => {
      tokens.push(wIdx === 0 && idx > 0 ? `\n${w}` : w)
    })
    stepEndTokenIdx.push(tokens.length)
  })

  return { fullText: lines.join('\n'), tokens, stepEndTokenIdx }
}

// Stepped-radius donut arc helpers matching QuotaRadialBoard
function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) }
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

export function sliceOffset(startDeg: number, endDeg: number, distance: number) {
  const midDeg = (startDeg + endDeg) / 2
  const rad = ((midDeg - 90) * Math.PI) / 180
  return { x: Math.cos(rad) * distance, y: Math.sin(rad) * distance }
}
