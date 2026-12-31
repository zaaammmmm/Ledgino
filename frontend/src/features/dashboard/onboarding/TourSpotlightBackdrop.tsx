import type { CoachmarkLayout } from '@/data/dashboard/onboardingTourSteps'

interface TourSpotlightBackdropProps {
  layout: CoachmarkLayout
}

/**
 * Renders a smooth rounded SVG dim cutout (evenodd fill) while four invisible
 * strips around the hole block stray outside clicks and let inner clicks pass through.
 */
export function TourSpotlightBackdrop({ layout }: TourSpotlightBackdropProps) {
  const { cutTop, cutLeft, cutWidth, cutHeight } = layout
  const radius = Math.min(22, cutWidth / 2, cutHeight / 2)
  const blockerClass = 'fixed z-[9990] bg-transparent pointer-events-auto'
  const vw = typeof window === 'undefined' ? 1440 : window.innerWidth
  const vh = typeof window === 'undefined' ? 900 : window.innerHeight

  const outerPath = `M 0 0 H ${vw} V ${vh} H 0 Z`
  const r = radius
  const x = cutLeft
  const y = cutTop
  const w = cutWidth
  const h = cutHeight
  const holePath =
    `M ${x + r} ${y} ` +
    `H ${x + w - r} A ${r} ${r} 0 0 1 ${x + w} ${y + r} ` +
    `V ${y + h - r} A ${r} ${r} 0 0 1 ${x + w - r} ${y + h} ` +
    `H ${x + r} A ${r} ${r} 0 0 1 ${x} ${y + h - r} ` +
    `V ${y + r} A ${r} ${r} 0 0 1 ${x + r} ${y} Z`

  return (
    <>
      <svg
        aria-hidden="true"
        viewBox={`0 0 ${vw} ${vh}`}
        width={vw}
        height={vh}
        className="pointer-events-none fixed inset-0 z-[9990]"
      >
        <path
          d={`${outerPath} ${holePath}`}
          fill="rgba(15, 23, 42, 0.52)"
          fillRule="evenodd"
        />
        <rect
          x={x}
          y={y}
          width={w}
          height={h}
          rx={r}
          ry={r}
          fill="none"
          stroke="rgba(255, 255, 255, 0.9)"
          strokeWidth={2}
        />
      </svg>

      <div
        aria-hidden="true"
        className={blockerClass}
        style={{ top: 0, left: 0, right: 0, height: `${cutTop}px` }}
      />
      <div
        aria-hidden="true"
        className={blockerClass}
        style={{
          top: `${cutTop + cutHeight}px`,
          left: 0,
          right: 0,
          bottom: 0,
        }}
      />
      <div
        aria-hidden="true"
        className={blockerClass}
        style={{
          top: `${cutTop}px`,
          left: 0,
          width: `${cutLeft}px`,
          height: `${cutHeight}px`,
        }}
      />
      <div
        aria-hidden="true"
        className={blockerClass}
        style={{
          top: `${cutTop}px`,
          left: `${cutLeft + cutWidth}px`,
          right: 0,
          height: `${cutHeight}px`,
        }}
      />
    </>
  )
}
