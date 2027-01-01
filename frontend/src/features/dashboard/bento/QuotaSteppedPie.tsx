import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import type { KitchenStock } from '@/types/api'
import { CountUpNumber } from '@/components/ui/CountUpNumber'
import { formatSlotLabel } from '@/lib/formatters'
import {
  computeSteppedPieGeometry,
  describeAnnularSector,
  describeArcLine,
  type ActiveSlotMetrics,
} from '@/lib/dashboard/quotaChartGeometry'

interface QuotaSteppedPieProps {
  activeStock: KitchenStock
  slotMetrics: ActiveSlotMetrics
}

export function QuotaSteppedPie({
  activeStock,
  slotMetrics,
}: QuotaSteppedPieProps) {
  const [activeSlice, setActiveSlice] = useState<
    'allocated' | 'remaining' | null
  >(null)
  const pieGroupRef = useRef<SVGGElement>(null)

  const {
    allocatedPct,
    remainingPct,
    isLow,
    pendingBoxes,
    shortfall,
    orderedVsRemainingGap,
  } = slotMetrics

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced || !pieGroupRef.current) return

    const ctx = gsap.context(() => {
      if (!pieGroupRef.current) return
      gsap.fromTo(
        pieGroupRef.current,
        { scale: 0.9, opacity: 0.4, transformOrigin: '130px 130px' },
        { scale: 1, opacity: 1, duration: 0.55, ease: 'power3.out' },
      )
    }, pieGroupRef)

    return () => ctx.revert()
  }, [activeStock.id])

  const {
    allocStart,
    allocEnd,
    remStart,
    remEnd,
    allocShift,
    remShift,
    pendingArcSweep,
  } = computeSteppedPieGeometry(activeStock, pendingBoxes, activeSlice)

  return (
    <div className="flex flex-col items-center justify-center space-y-3 sm:col-span-6">
      <div className="relative flex items-center justify-center w-full max-w-[248px]">
        <svg
          viewBox="0 0 260 260"
          className="w-full h-auto overflow-visible"
          role="img"
          aria-label={`Diagram pie kuota ${formatSlotLabel(activeStock.po_slot)}: dipesan ${activeStock.quota_allocated} box (${allocatedPct}%), tersisa ${activeStock.quota_remaining} box (${remainingPct}%) dari ${activeStock.quota_total} box`}
        >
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
                  fill={isLow ? '#0f172a' : '#0369a1'}
                  opacity={activeSlice === 'remaining' ? 0.55 : 1}
                  className="transition-opacity duration-200"
                />
              </g>
            )}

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
                  d={describeAnnularSector(130, 130, 50, 82, remStart, remEnd)}
                  fill="#e0f2fe"
                  stroke="#0369a1"
                  strokeWidth="1.5"
                  strokeDasharray="4 3"
                  opacity={activeSlice === 'allocated' ? 0.5 : 1}
                  className="transition-opacity duration-200"
                />
              </g>
            )}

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
                {allocatedPct}% · dari {activeStock.quota_total}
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
                {remainingPct}% kosong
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
          className={`t-press inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold ${
            activeSlice === 'allocated'
              ? 'border-ink bg-ink text-white'
              : 'border-hairline bg-canvas text-ink hover:border-ink/40'
          }`}
        >
          <span
            className={`size-2 rounded-full ${
              activeSlice === 'allocated'
                ? 'bg-white'
                : isLow
                  ? 'bg-ink'
                  : 'bg-accent'
            }`}
            aria-hidden="true"
          />
          <span>
            Dipesan {activeStock.quota_allocated} ({allocatedPct}%)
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
          className={`t-press inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold ${
            activeSlice === 'remaining'
              ? 'border-accent bg-accent-soft text-accent'
              : 'border-hairline bg-canvas text-ink hover:border-accent/50'
          }`}
        >
          <span
            className="size-2 rounded-full border border-dashed border-accent bg-accent-soft"
            aria-hidden="true"
          />
          <span>
            Tersisa {activeStock.quota_remaining} ({remainingPct}%)
          </span>
        </button>
      </div>

      <p
        className={`text-center text-xs font-semibold tabular-nums ${
          shortfall > 0 ? 'text-risk' : 'text-ink-muted'
        }`}
      >
        {shortfall > 0
          ? `Antrean +${pendingBoxes} box · selisih kurang ${shortfall} box`
          : `Selisih ${orderedVsRemainingGap} box (${activeStock.quota_allocated} dipesan · ${activeStock.quota_remaining} sisa)`}
      </p>
    </div>
  )
}
