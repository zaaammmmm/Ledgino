import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { AlertTriangle, ArrowRight, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { CountUpNumber } from '@/components/ui/CountUpNumber'
import { formatIdr } from '@/lib/formatters'
import type { CashflowSummary } from '@/lib/dashboard/quotaChartGeometry'

interface CashflowDonutCardProps {
  cashflow: CashflowSummary
  pendingCount: number
  highRiskCount: number
}

export function CashflowDonutCard({
  cashflow,
  pendingCount,
  highRiskCount,
}: CashflowDonutCardProps) {
  const [hoveredDonut, setHoveredDonut] = useState<'safe' | 'risk' | null>(null)
  const donutRef = useRef<SVGSVGElement>(null)

  const {
    verifiedRupiah,
    heldRupiah,
    allocatedChatsCount,
    safeRatio,
    riskRatio,
    safePercent,
  } = cashflow

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced || !donutRef.current) return

    const ctx = gsap.context(() => {
      const arcs = donutRef.current?.querySelectorAll<SVGCircleElement>(
        '[data-donut-arc]',
      )
      arcs?.forEach((arc, idx) => {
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
    }, donutRef)

    return () => ctx.revert()
  }, [verifiedRupiah, heldRupiah])

  const donutRadius = 66
  const donutCirc = 2 * Math.PI * donutRadius
  const safeArcLen = donutCirc * safeRatio
  const riskArcLen = donutCirc * riskRatio

  return (
    <div className="flex flex-col justify-between rounded-[22px] border border-hairline bg-surface p-5 sm:p-6 space-y-5 lg:col-span-5 text-left">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-4">
        <h2 className="text-base font-bold tracking-[-0.015em] text-ink">
          Keamanan Uang Masuk
        </h2>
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
              <span
                className="size-2.5 rounded-full bg-accent"
                aria-hidden="true"
              />
              Uang Cocok E-Wallet ({allocatedChatsCount})
            </p>
            <p className="mt-0.5 text-lg font-bold tracking-[-0.02em] text-ink tabular-nums">
              <CountUpNumber value={verifiedRupiah} format={formatIdr} />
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
              <span
                className="size-2.5 rounded-full bg-risk"
                aria-hidden="true"
              />
              Uang Ditahan / Selisih
            </p>
            <p
              className={`mt-0.5 text-lg font-bold tracking-[-0.02em] tabular-nums ${
                heldRupiah > 0 ? 'text-risk' : 'text-ink'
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
  )
}
