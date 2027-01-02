import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import gsap from 'gsap'
import { ArrowRight, ShieldAlert } from 'lucide-react'
import { Link } from 'react-router-dom'
import { CountUpNumber } from '@/components/ui/CountUpNumber'
import type { PreviewShowcaseResponse } from '@/types/api'
import {
  cleanDisplayName,
  describeAnnularSector,
  describeArcLine,
  formatIdr,
  sliceOffset,
} from '@/lib/previewUtils'

interface PreviewHeroBentoProps {
  data: PreviewShowcaseResponse
  quotaTotal: number
  quotaAllocated: number
  quotaRemaining: number
  verifiedRupiah: number
  verifiedOrdersCount: number
}

export function PreviewHeroBento({
  data,
  quotaTotal,
  quotaAllocated,
  quotaRemaining,
  verifiedRupiah,
  verifiedOrdersCount,
}: PreviewHeroBentoProps) {
  const [activeSlice, setActiveSlice] = useState<'allocated' | 'remaining' | null>(null)
  const pieGroupRef = useRef<SVGGElement>(null)
  const warnArcRef = useRef<SVGPathElement>(null)

  const allocRatio = quotaAllocated / quotaTotal
  const allocatedPct = Math.round(allocRatio * 100)
  const remainingPct = Math.max(0, 100 - allocatedPct)

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const tweens: gsap.core.Tween[] = []
    if (pieGroupRef.current) {
      tweens.push(
        gsap.fromTo(
          pieGroupRef.current,
          { scale: 0.9, opacity: 0.4, transformOrigin: '130px 130px' },
          { scale: 1, opacity: 1, duration: 0.65, ease: 'power3.out' },
        ),
      )
    }
    if (warnArcRef.current) {
      const len = warnArcRef.current.getTotalLength()
      tweens.push(
        gsap.fromTo(
          warnArcRef.current,
          { strokeDasharray: len, strokeDashoffset: len },
          { strokeDashoffset: 0, duration: 0.95, delay: 0.25, ease: 'power3.out' },
        ),
      )
    }
    return () => {
      tweens.forEach((t) => t.kill())
    }
  }, [quotaAllocated, quotaTotal])

  const gapDeg = quotaAllocated > 0 && quotaRemaining > 0 ? 4 : 0
  const allocSweep = Math.max(0, allocRatio * 360 - gapDeg)
  const allocStart = gapDeg / 2
  const allocEnd = allocStart + allocSweep
  const remStart = allocEnd + gapDeg
  const remEnd = 360 - gapDeg / 2
  const allocShift =
    activeSlice === 'allocated'
      ? sliceOffset(allocStart, allocEnd, 7)
      : { x: 0, y: 0 }
  const remShift =
    activeSlice === 'remaining'
      ? sliceOffset(remStart, remEnd, 7)
      : { x: 0, y: 0 }

  const fraud = data.sample_fraud_comparison
  const heldRupiah = fraud.claimed_amount_idr

  return (
    <section
      aria-labelledby="preview-hero-title"
      className="t-stagger-item grid grid-cols-1 items-center gap-6 rounded-[20px] border border-hairline bg-surface p-5 sm:p-7 lg:grid-cols-12 lg:gap-8 lg:rounded-[26px] lg:p-8"
      style={{ '--stagger-i': 0 } as CSSProperties}
    >
      <div className="space-y-5 lg:col-span-7">
        <div className="space-y-2">
          <h1
            id="preview-hero-title"
            className="font-sans text-[clamp(1.75rem,3.2vw,2.75rem)] font-bold leading-[1.08] tracking-[-0.03em] text-ink"
          >
            Halo, Ibu Sari.
          </h1>
          <p className="text-sm font-medium leading-relaxed text-ink-muted">
            Pratinjau dashboard · Tersisa{' '}
            <strong className="text-ink tabular-nums">
              <CountUpNumber value={quotaRemaining} /> dari {quotaTotal} box
            </strong>{' '}
            loyang Sabtu Pagi ·{' '}
            <strong className="text-safe tabular-nums">
              +<CountUpNumber value={verifiedRupiah} format={formatIdr} />
            </strong>{' '}
            cocok e-wallet.
          </p>
        </div>

        <div className="flex flex-col gap-4 rounded-[18px] border border-risk-border bg-risk-bg p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="flex items-start gap-3">
            <ShieldAlert
              className="mt-0.5 size-5 shrink-0 text-risk"
              strokeWidth={2}
              aria-hidden="true"
            />
            <div className="space-y-0.5">
              <p className="text-sm font-bold text-risk">
                Perlu Tindakan: {data.metrics.held_orders} Struk Bermasalah Ditahan
              </p>
              <p className="text-xs font-medium leading-relaxed text-ink-muted">
                Nominal {formatIdr(heldRupiah)} atas nama{' '}
                {cleanDisplayName(fraud.sender_display_name)} tidak cocok mutasi
                e-wallet dan belum memotong kuota loyang.
              </p>
            </div>
          </div>

          <Link
            to="/dashboard"
            className="nav-btn-wipe t-press inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-ink px-6 py-2.5 text-sm font-semibold text-white no-underline whitespace-nowrap"
          >
            <span>Uji di Dashboard</span>
            <ArrowRight className="nav-btn-arrow size-4" strokeWidth={2} aria-hidden="true" />
          </Link>
        </div>

        <dl className="grid grid-cols-2 divide-x divide-hairline overflow-hidden rounded-[14px] border border-hairline bg-canvas tabular-nums">
          <div className="p-3.5 sm:px-4">
            <dt className="text-[11px] font-semibold text-safe">
              Uang Cocok E-Wallet ({verifiedOrdersCount})
            </dt>
            <dd className="mt-0.5 text-base font-bold text-safe sm:text-lg">
              +<CountUpNumber value={verifiedRupiah} format={formatIdr} />
            </dd>
          </div>
          <div className="p-3.5 sm:px-4">
            <dt className="text-[11px] font-semibold text-risk">
              Struk Ditahan ({data.metrics.held_orders})
            </dt>
            <dd className="mt-0.5 text-base font-bold text-risk sm:text-lg">
              <CountUpNumber value={heldRupiah} format={formatIdr} />
            </dd>
          </div>
        </dl>
      </div>

      <div className="flex flex-col items-center justify-center gap-3 lg:col-span-5">
        <div className="relative flex w-full max-w-[236px] items-center justify-center">
          <svg
            viewBox="0 0 260 260"
            className="h-auto w-full overflow-visible"
            role="img"
            aria-label={`Diagram kuota Sabtu Pagi: ${quotaAllocated} dari ${quotaTotal} box terisi, tersisa ${quotaRemaining} box`}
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
              {quotaAllocated > 0 && (
                <g
                  style={{
                    transform: `translate(${allocShift.x.toFixed(1)}px, ${allocShift.y.toFixed(1)}px)`,
                  }}
                  className="cursor-pointer transition-transform duration-200 ease-out"
                  onMouseEnter={() => setActiveSlice('allocated')}
                  onMouseLeave={() => setActiveSlice(null)}
                  onClick={() =>
                    setActiveSlice((prev) => (prev === 'allocated' ? null : 'allocated'))
                  }
                >
                  <path
                    d={describeAnnularSector(130, 130, 54, 96, allocStart, allocEnd)}
                    fill="#0f172a"
                    opacity={activeSlice === 'remaining' ? 0.55 : 1}
                    className="transition-opacity duration-200"
                  />
                </g>
              )}
              {quotaRemaining > 0 && (
                <g
                  style={{
                    transform: `translate(${remShift.x.toFixed(1)}px, ${remShift.y.toFixed(1)}px)`,
                  }}
                  className="cursor-pointer transition-transform duration-200 ease-out"
                  onMouseEnter={() => setActiveSlice('remaining')}
                  onMouseLeave={() => setActiveSlice(null)}
                  onClick={() =>
                    setActiveSlice((prev) => (prev === 'remaining' ? null : 'remaining'))
                  }
                >
                  <path
                    d={describeAnnularSector(130, 130, 54, 82, remStart, remEnd)}
                    fill="#e0f2fe"
                    stroke="#0369a1"
                    strokeWidth="1.5"
                    strokeDasharray="4 3"
                    opacity={activeSlice === 'allocated' ? 0.5 : 1}
                    className="transition-opacity duration-200"
                  />
                </g>
              )}
              <path
                ref={warnArcRef}
                d={describeArcLine(130, 130, 104, remStart, remStart + 72)}
                fill="none"
                stroke="#96383e"
                strokeWidth="4.5"
                strokeLinecap="round"
              />
            </g>
          </svg>

          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center tabular-nums">
            {activeSlice === 'allocated' ? (
              <>
                <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-accent">
                  Siap Masak
                </span>
                <span className="mt-0.5 font-sans text-3xl font-bold leading-none text-ink">
                  {quotaAllocated}
                </span>
                <span className="mt-1 text-[11px] font-semibold text-ink-muted">
                  {allocatedPct}% · dari {quotaTotal}
                </span>
              </>
            ) : activeSlice === 'remaining' ? (
              <>
                <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-accent">
                  Tersisa
                </span>
                <span className="mt-0.5 font-sans text-3xl font-bold leading-none text-ink">
                  {quotaRemaining}
                </span>
                <span className="mt-1 text-[11px] font-semibold text-ink-muted">
                  {remainingPct}% kosong
                </span>
              </>
            ) : (
              <>
                <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-ink-muted">
                  Sisa Box
                </span>
                <span className="mt-0.5 font-sans text-4xl font-bold leading-none tracking-[-0.04em] text-ink">
                  <CountUpNumber value={quotaRemaining} />
                </span>
                <span className="mt-1 text-[11px] font-semibold text-ink-muted">
                  {quotaAllocated}/{quotaTotal} terisi
                </span>
              </>
            )}
          </div>
        </div>

        <p className="text-center text-xs font-medium text-ink-muted tabular-nums">
          <strong className="text-ink">Sabtu Pagi</strong> · Nasi Kebuli Ayam · Rp 45.000/box
        </p>
      </div>
    </section>
  )
}
