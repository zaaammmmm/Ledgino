import { useEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import { AlertTriangle, ArrowRight, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import type {
  IncomingChatSummary,
  KitchenStock,
  PendingApproval,
} from '../../types/api'
import { formatIdr, formatSlotLabel } from './helpers'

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

function describeArc(
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number,
): string {
  const start = polarToCartesian(cx, cy, r, endAngle)
  const end = polarToCartesian(cx, cy, r, startAngle)
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1'
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y}`
}

export function QuotaRadialBoard({
  stocks,
  selectedSlotId,
  onSelectSlot,
  chats,
  pendingApprovals,
}: QuotaRadialBoardProps) {
  const [hoveredDonut, setHoveredDonut] = useState<'safe' | 'risk' | null>(null)
  const archArcRef = useRef<SVGPathElement>(null)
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

  // 240-degree precision arch geometry (-120 deg to +120 deg)
  const archRadius = 88
  const startAngle = -120
  const sweepAngle = 240
  const activeRatio = activeStock && activeStock.quota_total > 0
    ? Math.min(1, activeStock.quota_allocated / activeStock.quota_total)
    : 0
  const activeIsLow = activeStock ? activeStock.quota_remaining <= 2 : false
  const fullArchPath = describeArc(
    120,
    124,
    archRadius,
    startAngle,
    startAngle + sweepAngle,
  )
  const archLength = (2 * Math.PI * archRadius * sweepAngle) / 360
  const targetArchOffset = archLength * (1 - activeRatio)
  const knobPoint = polarToCartesian(
    120,
    124,
    archRadius,
    startAngle + sweepAngle * activeRatio,
  )

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced) return

    if (archArcRef.current) {
      gsap.fromTo(
        archArcRef.current,
        { strokeDashoffset: archLength },
        {
          strokeDashoffset: targetArchOffset,
          duration: 0.75,
          ease: 'power3.out',
        },
      )
    }
  }, [activeStock?.id, archLength, targetArchOffset])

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
      aria-label="Grafik Kuota Loyang dan Keamanan Dana"
      className="grid grid-cols-1 gap-6 lg:grid-cols-12"
    >
      {/* Left: Clean 240° Precision Kitchen Arch Dial + Schedule List */}
      <div className="flex flex-col justify-between rounded-[22px] border border-hairline bg-surface p-5 sm:p-6 space-y-5 lg:col-span-7 text-left">
        <header className="flex flex-col gap-3 border-b border-hairline pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-0.5">
            <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-ink">
              <span className="h-[2px] w-4 bg-accent" aria-hidden="true" />
              <span className="text-accent">01</span>
              <span>Kapasitas Loyang Dapur</span>
            </p>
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
          {/* Sleek Single-Focus 240° Arch Dial */}
          <div className="relative flex flex-col items-center justify-center sm:col-span-6">
            <svg
              viewBox="0 0 240 220"
              className="w-full max-w-[252px] h-auto"
              role="img"
              aria-label={
                activeStock
                  ? `Kapasitas loyang ${formatSlotLabel(activeStock.po_slot)}: terisi ${activeStock.quota_allocated} dari ${activeStock.quota_total}, tersisa ${activeStock.quota_remaining} box`
                  : 'Kapasitas loyang dapur'
              }
            >
              {/* Subtle calibrated scale ticks inside the arch */}
              {Array.from({ length: 25 }).map((_, i) => {
                const angle = startAngle + (i / 24) * sweepAngle
                const isMajor = i % 6 === 0
                const p1 = polarToCartesian(120, 124, 70, angle)
                const p2 = polarToCartesian(120, 124, isMajor ? 62 : 66, angle)
                return (
                  <line
                    key={i}
                    x1={p1.x}
                    y1={p1.y}
                    x2={p2.x}
                    y2={p2.y}
                    stroke={
                      isMajor
                        ? 'rgba(15, 23, 42, 0.24)'
                        : 'rgba(15, 23, 42, 0.1)'
                    }
                    strokeWidth={isMajor ? 1.5 : 1}
                    strokeLinecap="round"
                  />
                )
              })}

              {/* Wayfarer Alabaster-Sunrise track (#E2E8F0) */}
              <path
                d={fullArchPath}
                fill="none"
                stroke="#e2e8f0"
                strokeWidth="12"
                strokeLinecap="round"
              />

              {/* Solid Wayfarer progress arch (zero gradient slop) */}
              <path
                ref={archArcRef}
                d={fullArchPath}
                fill="none"
                stroke={activeIsLow ? '#0f172a' : '#0369a1'}
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray={archLength}
                strokeDashoffset={targetArchOffset}
              />

              {/* Crisp Wayfarer end-cap dot */}
              {activeRatio > 0 && (
                <circle
                  cx={knobPoint.x}
                  cy={knobPoint.y}
                  r="5.5"
                  fill="#ffffff"
                  stroke={activeIsLow ? '#0f172a' : '#0369a1'}
                  strokeWidth="3"
                />
              )}

              {/* Min / Max scale labels */}
              <text
                x="44"
                y="196"
                textAnchor="middle"
                className="fill-ink-muted text-[11px] font-semibold tabular-nums"
              >
                0
              </text>
              <text
                x="196"
                y="196"
                textAnchor="middle"
                className="fill-ink-muted text-[11px] font-semibold tabular-nums"
              >
                {activeStock?.quota_total ?? 0} box
              </text>
            </svg>

            {/* Airy Center Readout */}
            {activeStock && (
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pt-2 text-center">
                <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
                  Tersisa
                </span>
                <span
                  className="mt-0.5 font-sans text-5xl font-bold leading-none tracking-[-0.04em] tabular-nums text-ink"
                >
                  {activeStock.quota_remaining}
                </span>
                <span className="mt-1 text-xs font-semibold text-ink-muted tabular-nums">
                  {activeStock.quota_allocated} terisi · {activeStock.quota_total} total
                </span>
                <span
                  className={`mt-2.5 rounded-full border px-3 py-0.5 text-[11px] font-semibold ${
                    activeIsLow
                      ? 'border-ink/20 bg-canvas text-ink'
                      : 'border-accent/25 bg-accent-soft/60 text-accent'
                  }`}
                >
                  {activeStock.quota_remaining === 0
                    ? 'Kuota Penuh'
                    : activeIsLow
                      ? 'Hampir Penuh'
                      : 'Masih Tersedia'}
                </span>
              </div>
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
                  className={`flex w-full items-center justify-between gap-3 rounded-[16px] border p-3.5 text-left transition-all duration-200 ${
                    isSelected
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
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0 text-right">
                    <span
                      className={`inline-block rounded-full border px-2.5 py-1 text-[11px] font-semibold tabular-nums ${
                        isNearFull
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
          <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-ink">
            <span className="h-[2px] w-4 bg-accent" aria-hidden="true" />
            <span className="text-accent">02</span>
            <span>Keamanan Uang Masuk</span>
          </p>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold tabular-nums ${
              heldRupiah > 0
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
              aria-label={`Uang cocok bank ${formatIdr(verifiedRupiah)}, ditahan ${formatIdr(heldRupiah)}`}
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
                {safePercent}%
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
                Uang Cocok Bank ({allocatedChatsCount})
              </p>
              <p className="mt-0.5 text-lg font-bold tracking-[-0.02em] text-ink tabular-nums">
                {formatIdr(verifiedRupiah)}
              </p>
            </div>

            <div
              onMouseEnter={() => setHoveredDonut('risk')}
              onMouseLeave={() => setHoveredDonut(null)}
              className={`rounded-[14px] border p-3 transition-colors ${
                heldRupiah > 0
                  ? 'border-risk-border bg-risk-bg hover:border-risk'
                  : 'border-hairline bg-canvas'
              }`}
            >
              <p
                className={`inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] ${
                  heldRupiah > 0 ? 'text-risk' : 'text-ink-muted'
                }`}
              >
                <span className="size-2.5 rounded-full bg-risk" aria-hidden="true" />
                Uang Ditahan / Selisih
              </p>
              <p
                className={`mt-0.5 text-lg font-bold tracking-[-0.02em] tabular-nums ${
                  heldRupiah > 0 ? 'text-risk' : 'text-ink'
                }`}
              >
                {formatIdr(heldRupiah)}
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
            className={`text-xs font-semibold leading-snug ${
              highRiskCount > 0 ? 'text-risk' : 'text-ink-muted'
            }`}
          >
            {highRiskCount > 0
              ? `Perhatian: ${highRiskCount} bukti transfer tidak cocok mutasi bank.`
              : 'Semua uang masuk hari ini cocok dengan rekening.'}
          </p>
          <Link
            to={pendingCount > 0 ? '/persetujuan' : '/laporan'}
            className={`inline-flex min-h-11 w-full sm:w-auto shrink-0 items-center justify-center gap-2 rounded-full px-5 py-2 text-xs font-semibold transition-colors duration-200 no-underline whitespace-nowrap ${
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
    </section>
  )
}
