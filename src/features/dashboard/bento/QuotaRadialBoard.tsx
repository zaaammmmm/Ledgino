import { useEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import { AlertTriangle, ArrowRight, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import type {
  IncomingChatSummary,
  KitchenStock,
  PendingApproval,
} from '@/types/api'
import { CountUpNumber } from '@/components/ui/CountUpNumber'
import { formatIdr, formatSlotLabel } from '@/lib/formatters'

interface QuotaRadialBoardProps {
  stocks: KitchenStock[]
  selectedSlotId: string | null
  onSelectSlot: (id: string) => void
  chats: IncomingChatSummary[]
  pendingApprovals: PendingApproval[]
}

function polarToCartesian(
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

function describeAnnularSector(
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

function describeArcLine(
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

function sliceOffset(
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

function readPendingQty(approval: PendingApproval): number {
  const payload = approval.agent_proposed_payload
  const raw =
    approval.tool_name === 'propose_reschedule_offer'
      ? payload.offered_qty
      : payload.allocated_qty
  return typeof raw === 'number' && Number.isFinite(raw) ? raw : 0
}

export function QuotaRadialBoard({
  stocks,
  selectedSlotId,
  onSelectSlot,
  chats,
  pendingApprovals,
}: QuotaRadialBoardProps) {
  const [hoveredDonut, setHoveredDonut] = useState<'safe' | 'risk' | null>(null)
  const [activeSlice, setActiveSlice] = useState<'allocated' | 'remaining' | null>(
    null,
  )
  const pieGroupRef = useRef<SVGGElement>(null)
  const donutRef = useRef<SVGSVGElement>(null)

  const visibleStocks = useMemo(() => stocks.slice(0, 3), [stocks])
  const activeStock = useMemo(() => {
    if (visibleStocks.length === 0) return null
    return (
      visibleStocks.find((s) => s.id === selectedSlotId) ?? visibleStocks[0]
    )
  }, [visibleStocks, selectedSlotId])

  const pendingCount = pendingApprovals.filter(
    (p) => p.approval_status === 'PENDING',
  ).length
  const highRiskCount = pendingApprovals.filter(
    (p) => p.approval_status === 'PENDING' && p.risk_level === 'HIGH',
  ).length

  const verifiedRupiah = useMemo(
    () =>
      chats
        .filter(
          (c) =>
            c.processing_status === 'ALLOCATED' ||
            c.processing_status === 'RESCHEDULE_OFFERED',
        )
        .reduce(
          (sum, c) =>
            sum + (c.extracted_receipt_cache?.claimed_amount_idr ?? 0),
          0,
        ),
    [chats],
  )

  const heldRupiah = useMemo(
    () =>
      chats
        .filter((c) => c.processing_status === 'HOLD_VERIFICATION')
        .reduce(
          (sum, c) =>
            sum + (c.extracted_receipt_cache?.claimed_amount_idr ?? 0),
          0,
        ),
    [chats],
  )

  const totalRupiah = verifiedRupiah + heldRupiah
  const safeRatio = totalRupiah > 0 ? verifiedRupiah / totalRupiah : 1
  const riskRatio = totalRupiah > 0 ? heldRupiah / totalRupiah : 0
  const safePercent = Math.round(safeRatio * 100)

  const allocatedChatsCount = chats.filter(
    (c) =>
      c.processing_status === 'ALLOCATED' ||
      c.processing_status === 'RESCHEDULE_OFFERED',
  ).length

  const activeAllocatedPct =
    activeStock && activeStock.quota_total > 0
      ? Math.min(
        100,
        Math.round(
          (activeStock.quota_allocated / activeStock.quota_total) * 100,
        ),
      )
      : 0
  const activeRemainingPct = activeStock ? Math.max(0, 100 - activeAllocatedPct) : 0
  const activeIsLow = activeStock ? activeStock.quota_remaining <= 2 : false

  const activePendingBoxes = useMemo(() => {
    if (!activeStock) return 0
    return pendingApprovals
      .filter(
        (p) =>
          p.approval_status === 'PENDING' &&
          p.risk_level === 'MEDIUM' &&
          p.target_stock_id === activeStock.id,
      )
      .reduce((sum, p) => sum + readPendingQty(p), 0)
  }, [activeStock, pendingApprovals])

  const activeShortfall =
    activeStock && activePendingBoxes > activeStock.quota_remaining
      ? activePendingBoxes - activeStock.quota_remaining
      : 0
  const orderedVsRemainingGap = activeStock
    ? Math.abs(activeStock.quota_allocated - activeStock.quota_remaining)
    : 0

  // Stepped-radius Nightingale pie geometry (center 130,130)
  const hasBothSlices =
    activeStock !== null &&
    activeStock.quota_allocated > 0 &&
    activeStock.quota_remaining > 0
  const sliceGap = hasBothSlices ? 2.5 : 0
  const allocatedSweep = !activeStock
    ? 0
    : activeStock.quota_allocated <= 0
      ? 0
      : activeStock.quota_remaining <= 0
        ? 359.99
        : Math.max(
          20,
          Math.min(
            340,
            (activeStock.quota_allocated /
              Math.max(1, activeStock.quota_total)) *
            360,
          ),
        )

  const allocStart = sliceGap
  const allocEnd = Math.max(allocStart + 1, allocatedSweep - sliceGap)
  const remStart = hasBothSlices ? allocatedSweep + sliceGap : 0
  const remEnd = hasBothSlices ? 360 - sliceGap : 359.99

  const allocShift =
    activeSlice === 'allocated'
      ? sliceOffset(allocStart, allocEnd, 7)
      : { x: 0, y: 0 }
  const remShift =
    activeSlice === 'remaining'
      ? sliceOffset(remStart, remEnd, 7)
      : { x: 0, y: 0 }

  const pendingArcSweep =
    activeStock && activePendingBoxes > 0 && activeStock.quota_total > 0
      ? Math.min(350, (activePendingBoxes / activeStock.quota_total) * 360)
      : 0

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced || !pieGroupRef.current) return

    gsap.fromTo(
      pieGroupRef.current,
      { scale: 0.9, opacity: 0.4, transformOrigin: '130px 130px' },
      { scale: 1, opacity: 1, duration: 0.55, ease: 'power3.out' },
    )
  }, [activeStock?.id])

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced || !donutRef.current) return

    const arcs = donutRef.current.querySelectorAll<SVGCircleElement>(
      '[data-donut-arc]',
    )
    arcs.forEach((arc, idx) => {
      const target = Number(arc.dataset.targetOffset ?? 0)
      const length = Number(arc.dataset.circumference ?? 0)
      gsap.fromTo(
        arc,
        { strokeDashoffset: length },
        {
          strokeDashoffset: target,
          duration: 0.8,
          delay: idx * 0.1,
          ease: 'power3.out',
        },
      )
    })
  }, [verifiedRupiah, heldRupiah])

  const donutRadius = 66
  const donutCirc = 2 * Math.PI * donutRadius
  const safeArcLen = donutCirc * safeRatio
  const riskArcLen = donutCirc * riskRatio

  return (
    <section
      data-tour="quota-board"
      aria-label="Grafik Kuota Loyang dan Keamanan Dana"
    >
      {/* Mobile-Native Grouped Capacity & Cashflow Card (< 768px: Tight 16px pad, 8px gaps, 48px pills, no giant vertical stack) */}
      <div className="md:hidden rounded-[20px] border border-hairline bg-surface p-4 space-y-4 text-left">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-ink">Kapasitas Loyang</h2>
          <Link
            to="/stok"
            className="text-xs font-semibold text-accent underline no-underline hover:underline"
          >
            Semua jadwal
          </Link>
        </div>

        {/* Horizontal Thumb-Friendly Slot Pills (48px tall, 8px gap) */}
        <div className="t-scroll-strip -mx-1 flex gap-2 overflow-x-auto px-1">
          {visibleStocks.map((stock) => {
            const isSelected = stock.id === activeStock?.id
            const isNearFull = stock.quota_remaining <= 2
            return (
              <button
                key={stock.id}
                type="button"
                onClick={() => onSelectSlot(stock.id)}
                className={`t-press flex min-h-12 shrink-0 items-center gap-2 rounded-full border px-4 text-xs font-semibold tabular-nums ${isSelected
                  ? isNearFull
                    ? 'border-ink bg-ink text-white'
                    : 'border-accent bg-accent text-white'
                  : 'border-hairline bg-canvas text-ink'
                  }`}
              >
                <span>{formatSlotLabel(stock.po_slot)}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${isSelected
                    ? 'bg-white/20 text-white'
                    : 'bg-surface text-ink-muted'
                    }`}
                >
                  {stock.quota_remaining} sisa
                </span>
              </button>
            )
          })}
        </div>

        {/* Compact Visual Split Meter (Mobile-specific alternative to Desktop Stepped Pie) */}
        {activeStock && (
          <div className="rounded-[14px] border border-hairline bg-canvas p-4 space-y-2 tabular-nums">
            <div className="flex items-baseline justify-between gap-2">
              <div className="min-w-0">
                <span className="block truncate text-xs font-bold text-ink">
                  {activeStock.menu_name}
                </span>
                {activeStock.category && (
                  <span className="text-[10px] font-semibold text-accent">
                    {activeStock.category}
                  </span>
                )}
              </div>
              <span className="shrink-0 text-xs font-bold text-accent">
                <CountUpNumber
                  value={activeAllocatedPct}
                  format={(v) => `${v}% terisi`}
                />
              </span>
            </div>

            <div className="flex h-3 w-full gap-1 overflow-hidden rounded-full bg-surface p-[2px] border border-hairline">
              {activeAllocatedPct > 0 && (
                <div
                  style={{ width: `${activeAllocatedPct}%` }}
                  className={`h-full rounded-full transition-[width] duration-300 ${activeIsLow ? 'bg-ink' : 'bg-accent'
                    }`}
                />
              )}
              {activeRemainingPct > 0 && (
                <div
                  style={{ width: `${activeRemainingPct}%` }}
                  className="h-full rounded-full border border-dashed border-accent/60 bg-accent-soft/50 transition-[width] duration-300"
                />
              )}
            </div>

            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-ink">
                Dipesan <CountUpNumber value={activeStock.quota_allocated} /> box
              </span>
              <span className="text-ink-muted">
                Sisa <strong className="text-ink"><CountUpNumber value={activeStock.quota_remaining} /></strong> / {activeStock.quota_total}
              </span>
            </div>

            <p
              className={`text-[11px] font-semibold ${activeShortfall > 0 ? 'text-risk' : 'text-ink-muted'
                }`}
            >
              {activeShortfall > 0
                ? `Antrean +${activePendingBoxes} box · kurang ${activeShortfall} box`
                : `Selisih ${orderedVsRemainingGap} box antara dipesan & sisa`}
            </p>
          </div>
        )}

        {/* Grouped Cashflow Strip inside same card (Eliminates separate tall Donut card on mobile) */}
        <div className="border-t border-hairline pt-4 space-y-2">
          <div className="grid grid-cols-2 gap-2 tabular-nums">
            <div className="rounded-[14px] border border-hairline bg-canvas p-3">
              <span className="block text-[10px] font-semibold text-accent">
                Uang Cocok ({allocatedChatsCount})
              </span>
              <p className="mt-0.5 text-sm font-bold text-ink">
                <CountUpNumber value={verifiedRupiah} format={formatIdr} />
              </p>
            </div>
            <div
              className={`rounded-[14px] border p-3 ${heldRupiah > 0
                ? 'border-risk-border bg-risk-bg'
                : 'border-hairline bg-canvas'
                }`}
            >
              <span
                className={`block text-[10px] font-semibold ${heldRupiah > 0 ? 'text-risk' : 'text-ink-muted'
                  }`}
              >
                Uang Ditahan
              </span>
              <p
                className={`mt-0.5 text-sm font-bold ${heldRupiah > 0 ? 'text-risk' : 'text-ink'
                  }`}
              >
                <CountUpNumber value={heldRupiah} format={formatIdr} />
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Tablet & Desktop Full Visual Board (md+: Stepped Pie + Schedule List + Cashflow Donut) */}
      <div className="hidden md:grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Clean 240° Precision Kitchen Arch Dial + Schedule List */}
        <div className="flex flex-col justify-between rounded-[22px] border border-hairline bg-surface p-5 sm:p-6 space-y-5 lg:col-span-7 text-left">
          <header className="flex flex-col gap-3 border-b border-hairline pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-0.5">
              <h2 className="text-base font-bold tracking-[-0.015em] text-ink">
                Kapasitas Loyang Dapur
              </h2>
              <p className="text-xs font-medium text-ink-muted">
                Pilih jadwal masak untuk melihat sisa porsi yang tersedia
              </p>
            </div>
            <Link
              to="/stok"
              className="inline-flex min-h-10 w-full sm:w-auto shrink-0 items-center justify-center rounded-full border border-hairline bg-canvas px-4 text-xs font-semibold text-ink hover:border-ink no-underline whitespace-nowrap"
            >
              Kelola Stok
            </Link>
          </header>

          <div className="grid grid-cols-1 items-center gap-6 sm:grid-cols-12">
            {/* Interactive Stepped-Radius Pie Visual (Dipesan vs Sisa + Selisih) */}
            <div className="flex flex-col items-center justify-center space-y-3 sm:col-span-6">
              {activeStock && (
                <>
                  <div className="relative flex items-center justify-center w-full max-w-[248px]">
                    <svg
                      viewBox="0 0 260 260"
                      className="w-full h-auto overflow-visible"
                      role="img"
                      aria-label={`Diagram pie kuota ${formatSlotLabel(activeStock.po_slot)}: dipesan ${activeStock.quota_allocated} box (${activeAllocatedPct}%), tersisa ${activeStock.quota_remaining} box (${activeRemainingPct}%) dari ${activeStock.quota_total} box`}
                    >
                      {/* Subtle reference outer ring for full capacity */}
                      <circle
                        cx="130"
                        cy="130"
                        r="96"
                        fill="none"
                        stroke="#e2e8f0"
                        strokeWidth="1"
                        strokeDasharray="3 4"
                      />

                      <g ref={pieGroupRef}>
                        {/* Slice 1: Sudah Dipesan (Full Outer Radius r=96) */}
                        {activeStock.quota_allocated > 0 && (
                          <g
                            style={{
                              transform: `translate(${allocShift.x.toFixed(1)}px, ${allocShift.y.toFixed(1)}px)`,
                            }}
                            className="cursor-pointer transition-transform duration-200 ease-out"
                            onMouseEnter={() => setActiveSlice('allocated')}
                            onMouseLeave={() => setActiveSlice(null)}
                            onClick={() =>
                              setActiveSlice((prev) =>
                                prev === 'allocated' ? null : 'allocated',
                              )
                            }
                          >
                            <path
                              d={describeAnnularSector(
                                130,
                                130,
                                50,
                                96,
                                allocStart,
                                allocEnd,
                              )}
                              fill={activeIsLow ? '#0f172a' : '#0369a1'}
                              opacity={
                                activeSlice === 'remaining' ? 0.55 : 1
                              }
                              className="transition-opacity duration-200"
                            />
                          </g>
                        )}

                        {/* Slice 2: Sisa Loyang (Stepped Inner Radius r=82 so gap is visually obvious) */}
                        {activeStock.quota_remaining > 0 && (
                          <g
                            style={{
                              transform: `translate(${remShift.x.toFixed(1)}px, ${remShift.y.toFixed(1)}px)`,
                            }}
                            className="cursor-pointer transition-transform duration-200 ease-out"
                            onMouseEnter={() => setActiveSlice('remaining')}
                            onMouseLeave={() => setActiveSlice(null)}
                            onClick={() =>
                              setActiveSlice((prev) =>
                                prev === 'remaining' ? null : 'remaining',
                              )
                            }
                          >
                            <path
                              d={describeAnnularSector(
                                130,
                                130,
                                50,
                                82,
                                remStart,
                                remEnd,
                              )}
                              fill="#e0f2fe"
                              stroke="#0369a1"
                              strokeWidth="1.5"
                              strokeDasharray="4 3"
                              opacity={
                                activeSlice === 'allocated' ? 0.5 : 1
                              }
                              className="transition-opacity duration-200"
                            />
                          </g>
                        )}

                        {/* Optional Outer Warning Arc when Pending Orders Exist for this Slot */}
                        {pendingArcSweep > 0 && (
                          <path
                            d={describeArcLine(
                              130,
                              130,
                              104,
                              remStart,
                              remStart + pendingArcSweep,
                            )}
                            fill="none"
                            stroke="#96383e"
                            strokeWidth="4.5"
                            strokeLinecap="round"
                          />
                        )}
                      </g>
                    </svg>

                    {/* Crisp Interactive Center Hub */}
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center tabular-nums">
                      {activeSlice === 'allocated' ? (
                        <>
                          <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-accent">
                            Dipesan
                          </span>
                          <span className="mt-0.5 font-sans text-3xl font-bold leading-none text-ink">
                            <CountUpNumber value={activeStock.quota_allocated} />
                          </span>
                          <span className="mt-0.5 text-[11px] font-semibold text-ink-muted">
                            {activeAllocatedPct}% · dari {activeStock.quota_total}
                          </span>
                        </>
                      ) : activeSlice === 'remaining' ? (
                        <>
                          <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-accent">
                            Tersisa
                          </span>
                          <span className="mt-0.5 font-sans text-3xl font-bold leading-none text-ink">
                            <CountUpNumber value={activeStock.quota_remaining} />
                          </span>
                          <span className="mt-0.5 text-[11px] font-semibold text-ink-muted">
                            {activeRemainingPct}% kosong
                          </span>
                        </>
                      ) : (
                        <>
                          <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-ink-muted">
                            Sisa Box
                          </span>
                          <span className="mt-0.5 font-sans text-4xl font-bold leading-none tracking-[-0.04em] text-ink">
                            <CountUpNumber value={activeStock.quota_remaining} />
                          </span>
                          <span className="mt-1 text-[11px] font-semibold text-ink-muted">
                            {activeStock.quota_allocated}/{activeStock.quota_total} terisi
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* 2 Interactive Slice Pills + Clean Selisih Caption */}
                  <div className="flex flex-wrap items-center justify-center gap-2 tabular-nums">
                    <button
                      type="button"
                      onMouseEnter={() => setActiveSlice('allocated')}
                      onMouseLeave={() => setActiveSlice(null)}
                      onClick={() =>
                        setActiveSlice((prev) =>
                          prev === 'allocated' ? null : 'allocated',
                        )
                      }
                      className={`t-press inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold ${activeSlice === 'allocated'
                        ? 'border-ink bg-ink text-white'
                        : 'border-hairline bg-canvas text-ink hover:border-ink/40'
                        }`}
                    >
                      <span
                        className={`size-2 rounded-full ${activeSlice === 'allocated'
                          ? 'bg-white'
                          : activeIsLow
                            ? 'bg-ink'
                            : 'bg-accent'
                          }`}
                        aria-hidden="true"
                      />
                      <span>
                        Dipesan {activeStock.quota_allocated} ({activeAllocatedPct}%)
                      </span>
                    </button>

                    <button
                      type="button"
                      onMouseEnter={() => setActiveSlice('remaining')}
                      onMouseLeave={() => setActiveSlice(null)}
                      onClick={() =>
                        setActiveSlice((prev) =>
                          prev === 'remaining' ? null : 'remaining',
                        )
                      }
                      className={`t-press inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold ${activeSlice === 'remaining'
                        ? 'border-accent bg-accent-soft text-accent'
                        : 'border-hairline bg-canvas text-ink hover:border-accent/50'
                        }`}
                    >
                      <span
                        className="size-2 rounded-full border border-dashed border-accent bg-accent-soft"
                        aria-hidden="true"
                      />
                      <span>
                        Tersisa {activeStock.quota_remaining} ({activeRemainingPct}%)
                      </span>
                    </button>
                  </div>

                  <p
                    className={`text-center text-xs font-semibold tabular-nums ${activeShortfall > 0 ? 'text-risk' : 'text-ink-muted'
                      }`}
                  >
                    {activeShortfall > 0
                      ? `Antrean +${activePendingBoxes} box · selisih kurang ${activeShortfall} box`
                      : `Selisih ${orderedVsRemainingGap} box (${activeStock.quota_allocated} dipesan · ${activeStock.quota_remaining} sisa)`}
                  </p>
                </>
              )}
            </div>

            {/* Harmonious Schedule Selector Cards (Soft Wayfarer palette, no harsh black blocks) */}
            <div className="space-y-2.5 sm:col-span-6">
              {visibleStocks.map((stock) => {
                const isSelected = stock.id === activeStock?.id
                const pct =
                  stock.quota_total > 0
                    ? Math.round((stock.quota_allocated / stock.quota_total) * 100)
                    : 0
                const isNearFull = stock.quota_remaining <= 2
                const miniR = 16
                const miniCirc = 2 * Math.PI * miniR
                const miniOffset = miniCirc * (1 - pct / 100)

                return (
                  <button
                    key={stock.id}
                    type="button"
                    onClick={() => onSelectSlot(stock.id)}
                    className={`flex w-full items-center justify-between gap-3 rounded-[16px] border p-3.5 text-left transition-all duration-200 ${isSelected
                      ? 'border-ink bg-surface text-ink shadow-[0_6px_18px_rgba(15,23,42,0.06)]'
                      : 'border-hairline bg-canvas/65 text-ink hover:border-ink/30 hover:bg-canvas'
                      }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <svg
                        viewBox="0 0 40 40"
                        className="size-10 shrink-0"
                        aria-hidden="true"
                      >
                        <circle
                          cx="20"
                          cy="20"
                          r={miniR}
                          fill="none"
                          stroke="#e2e8f0"
                          strokeWidth="4"
                        />
                        <circle
                          cx="20"
                          cy="20"
                          r={miniR}
                          fill="none"
                          stroke={isNearFull ? '#0f172a' : '#0369a1'}
                          strokeWidth="4"
                          strokeLinecap="round"
                          strokeDasharray={miniCirc}
                          strokeDashoffset={miniOffset}
                          transform="rotate(-90 20 20)"
                        />
                        <text
                          x="20"
                          y="23"
                          textAnchor="middle"
                          className="fill-ink text-[9px] font-bold tabular-nums"
                        >
                          {pct}%
                        </text>
                      </svg>

                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold tracking-[-0.01em] text-ink">
                          {formatSlotLabel(stock.po_slot)}
                        </p>
                        <p className="truncate text-xs font-medium text-ink-muted">
                          {stock.menu_name}
                          {stock.category ? ` · ${stock.category}` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <span
                        className={`inline-block rounded-full border px-2.5 py-1 text-[11px] font-semibold tabular-nums ${isNearFull
                          ? 'border-ink/20 bg-canvas text-ink'
                          : 'border-accent/25 bg-accent-soft/50 text-accent'
                          }`}
                      >
                        Sisa {stock.quota_remaining} box
                      </span>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          {activeStock && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-hairline pt-4 text-xs font-medium text-ink-muted">
              <span>
                <strong className="text-ink">
                  {formatSlotLabel(activeStock.po_slot)}
                </strong>{' '}
                · {formatIdr(activeStock.unit_price_idr)} per box
              </span>
              {pendingCount > 0 && (
                <span className="font-semibold text-risk">
                  {pendingCount} pesanan bermasalah tidak memotong kuota loyang
                </span>
              )}
            </div>
          )}
        </div>

        {/* Right: Interactive Cashflow Split Donut + Sensitive Alert Spotlight */}
        <div className="flex flex-col justify-between rounded-[22px] border border-hairline bg-surface p-5 sm:p-6 space-y-5 lg:col-span-5 text-left">
          <header className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-4">
            <h2 className="text-base font-bold tracking-[-0.015em] text-ink">
              Keamanan Uang Masuk
            </h2>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold tabular-nums ${heldRupiah > 0
                ? 'bg-risk-bg text-risk border border-risk-border'
                : 'bg-safe-bg text-safe border border-safe-border'
            }`}
          >
            {heldRupiah > 0 ? (
              <>
                <AlertTriangle className="size-3" aria-hidden="true" />
                Ada Selisih
              </>
            ) : (
              <>
                <ShieldCheck className="size-3" aria-hidden="true" />
                {safePercent}% Aman
              </>
            )}
          </span>
        </header>

            <div className="flex flex-col sm:flex-row items-center gap-5">
              <div className="relative flex size-40 shrink-0 items-center justify-center">
                <svg
                  ref={donutRef}
                  viewBox="0 0 160 160"
                  className="size-full"
                  role="img"
                  aria-label={`Uang cocok e-wallet ${formatIdr(verifiedRupiah)}, ditahan ${formatIdr(heldRupiah)}`}
                >
                  <circle
                    cx="80"
                    cy="80"
                    r={donutRadius}
                    fill="none"
                    stroke="#e2e8f0"
                    strokeWidth="14"
                  />
                  {verifiedRupiah > 0 && (
                    <circle
                      data-donut-arc=""
                      data-circumference={donutCirc}
                      data-target-offset={donutCirc - safeArcLen}
                      cx="80"
                      cy="80"
                      r={donutRadius}
                      fill="none"
                      stroke="#0369a1"
                      strokeWidth={hoveredDonut === 'safe' ? 17 : 14}
                      strokeLinecap="round"
                      strokeDasharray={`${safeArcLen} ${donutCirc}`}
                      strokeDashoffset="0"
                      transform="rotate(-90 80 80)"
                      className="transition-[stroke-width] duration-200"
                    />
                  )}
                  {heldRupiah > 0 && (
                    <circle
                      data-donut-arc=""
                      data-circumference={donutCirc}
                      data-target-offset={donutCirc - riskArcLen}
                      cx="80"
                      cy="80"
                      r={donutRadius}
                      fill="none"
                      stroke="#96383e"
                      strokeWidth={hoveredDonut === 'risk' ? 17 : 14}
                      strokeLinecap="round"
                      strokeDasharray={`${riskArcLen} ${donutCirc}`}
                      strokeDashoffset="0"
                      transform={`rotate(${-90 + safeRatio * 360} 80 80)`}
                      className="transition-[stroke-width] duration-200"
                    />
                  )}
                </svg>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
                    Cocok
                  </span>
                  <span className="font-sans text-2xl font-bold tracking-[-0.03em] text-ink tabular-nums">
                    <CountUpNumber value={safePercent} format={(v) => `${v}%`} />
                  </span>
                </div>
              </div>

              <div className="flex-1 w-full space-y-2.5">
                <div
                  onMouseEnter={() => setHoveredDonut('safe')}
                  onMouseLeave={() => setHoveredDonut(null)}
                  className="rounded-[14px] border border-hairline bg-canvas p-3 transition-colors hover:border-accent"
                >
                  <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
                    <span className="size-2.5 rounded-full bg-accent" aria-hidden="true" />
                    Uang Cocok E-Wallet ({allocatedChatsCount})
                  </p>
                  <p className="mt-0.5 text-lg font-bold tracking-[-0.02em] text-ink tabular-nums">
                    <CountUpNumber value={verifiedRupiah} format={formatIdr} />
                  </p>
                </div>

                <div
                  onMouseEnter={() => setHoveredDonut('risk')}
                  onMouseLeave={() => setHoveredDonut(null)}
                  className={`rounded-[14px] border p-3 transition-colors ${heldRupiah > 0
                    ? 'border-risk-border bg-risk-bg hover:border-risk'
                    : 'border-hairline bg-canvas'
                    }`}
                >
                  <p
                    className={`inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] ${heldRupiah > 0 ? 'text-risk' : 'text-ink-muted'
                      }`}
                  >
                    <span className="size-2.5 rounded-full bg-risk" aria-hidden="true" />
                    Uang Ditahan / Selisih
                  </p>
                  <p
                    className={`mt-0.5 text-lg font-bold tracking-[-0.02em] tabular-nums ${heldRupiah > 0 ? 'text-risk' : 'text-ink'
                      }`}
                  >
                    <CountUpNumber value={heldRupiah} format={formatIdr} />
                  </p>
                </div>
              </div>
            </div>

          <div
            className={`rounded-[16px] border p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between ${
              highRiskCount > 0
                ? 'border-risk-border bg-risk-bg'
                : 'border-hairline bg-canvas'
            }`}
          >
            <p
              className={`text-xs sm:text-sm font-semibold leading-snug ${
                highRiskCount > 0 ? 'text-risk' : 'text-ink'
              }`}
            >
              {highRiskCount > 0
                ? `Perhatian: ${highRiskCount} bukti transfer tidak cocok mutasi e-wallet.`
                : 'Semua uang masuk hari ini cocok dengan e-wallet.'}
            </p>
            <Link
              to={pendingCount > 0 ? '/persetujuan' : '/laporan'}
              className={`t-press inline-flex min-h-12 w-full sm:w-auto shrink-0 items-center justify-center gap-2 rounded-full px-5 py-2 text-xs font-semibold no-underline whitespace-nowrap ${
                highRiskCount > 0
                  ? 'border border-risk-border bg-surface text-risk hover:bg-risk hover:text-white'
                  : 'bg-ink text-white hover:bg-ink-hover'
              }`}
            >
              <span>{pendingCount > 0 ? 'Tinjau Sekarang' : 'Buka Rekap'}</span>
              <ArrowRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
