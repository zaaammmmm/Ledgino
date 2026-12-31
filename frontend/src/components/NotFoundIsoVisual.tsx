import { useId, useRef } from 'react'
import { useNotFoundIsoMotion } from '@/hooks/useNotFoundIsoMotion'

interface PrismSpec {
  u: number
  v: number
  z: number
  du: number
  dv: number
  dz: number
  tone: 'light' | 'navy' | 'sky'
  radius?: number
}

const ORIGIN_X = 112
const ORIGIN_Y = 178
const UNIT = 13.5

type Pt = [number, number]

// True 2:1 isometric projection: +u right-down, +v left-down, +z straight up
function isoXY(u: number, v: number, z: number): Pt {
  return [
    ORIGIN_X + (u - v) * UNIT,
    ORIGIN_Y + (u + v) * (UNIT * 0.5) - z * UNIT,
  ]
}

function ptsAttr(pts: Pt[]): string {
  return pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
}

function roundedPolyPath(pts: Pt[], radius: number): string {
  const n = pts.length
  const parts: string[] = []
  for (let i = 0; i < n; i++) {
    const prev = pts[(i - 1 + n) % n]
    const curr = pts[i]
    const next = pts[(i + 1) % n]

    const v1x = prev[0] - curr[0]
    const v1y = prev[1] - curr[1]
    const l1 = Math.hypot(v1x, v1y) || 1

    const v2x = next[0] - curr[0]
    const v2y = next[1] - curr[1]
    const l2 = Math.hypot(v2x, v2y) || 1

    const r = Math.min(radius, l1 * 0.34, l2 * 0.34)
    const sx = curr[0] + (v1x / l1) * r
    const sy = curr[1] + (v1y / l1) * r
    const ex = curr[0] + (v2x / l2) * r
    const ey = curr[1] + (v2y / l2) * r

    parts.push(
      i === 0
        ? `M ${sx.toFixed(1)} ${sy.toFixed(1)}`
        : `L ${sx.toFixed(1)} ${sy.toFixed(1)}`,
    )
    parts.push(
      `Q ${curr[0].toFixed(1)} ${curr[1].toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`,
    )
  }
  parts.push('Z')
  return parts.join(' ')
}

const TONES = {
  light: { top: '#FFFFFF', left: '#E2E8F0', right: '#CBD5E1', stroke: '#0F172A' },
  navy: { top: '#1E293B', left: '#0F172A', right: '#090F1E', stroke: '#0F172A' },
  sky: { top: '#38BDF8', left: '#0284C7', right: '#0369A1', stroke: '#0C4A6E' },
} as const

function IsoPrism({ u, v, z, du, dv, dz, tone, radius = 4.2 }: PrismSpec) {
  const clipId = useId()
  const c = TONES[tone]

  // Convex 6-point outer silhouette rounded cleanly so adjacent faces never leave corner pinholes
  const silhouette = roundedPolyPath(
    [
      isoXY(u, v, z + dz),
      isoXY(u + du, v, z + dz),
      isoXY(u + du, v, z),
      isoXY(u + du, v + dv, z),
      isoXY(u, v + dv, z),
      isoXY(u, v + dv, z + dz),
    ],
    radius,
  )

  const top = ptsAttr([
    isoXY(u, v, z + dz),
    isoXY(u + du, v, z + dz),
    isoXY(u + du, v + dv, z + dz),
    isoXY(u, v + dv, z + dz),
  ])
  const frontLeft = ptsAttr([
    isoXY(u, v + dv, z + dz),
    isoXY(u + du, v + dv, z + dz),
    isoXY(u + du, v + dv, z),
    isoXY(u, v + dv, z),
  ])
  const frontRight = ptsAttr([
    isoXY(u + du, v, z + dz),
    isoXY(u + du, v + dv, z + dz),
    isoXY(u + du, v + dv, z),
    isoXY(u + du, v, z),
  ])

  const innerCorner = isoXY(u + du, v + dv, z + dz)
  const topLeftCorner = isoXY(u, v + dv, z + dz)
  const topRightCorner = isoXY(u + du, v, z + dz)
  const bottomFrontCorner = isoXY(u + du, v + dv, z)

  return (
    <g>
      <defs>
        <clipPath id={clipId}>
          <path d={silhouette} />
        </clipPath>
      </defs>

      <g clipPath={`url(#${clipId})`}>
        <polygon points={frontLeft} fill={c.left} />
        <polygon points={frontRight} fill={c.right} />
        <polygon points={top} fill={c.top} />
        {/* Soft inner clay ridge crease */}
        <path
          d={`M ${topLeftCorner[0].toFixed(1)} ${topLeftCorner[1].toFixed(1)} L ${innerCorner[0].toFixed(1)} ${innerCorner[1].toFixed(1)} L ${topRightCorner[0].toFixed(1)} ${topRightCorner[1].toFixed(1)} M ${innerCorner[0].toFixed(1)} ${innerCorner[1].toFixed(1)} L ${bottomFrontCorner[0].toFixed(1)} ${bottomFrontCorner[1].toFixed(1)}`}
          fill="none"
          stroke={tone === 'light' ? '#0F172A' : '#FFFFFF'}
          strokeOpacity={tone === 'light' ? 0.1 : 0.12}
          strokeWidth="1"
          strokeLinecap="round"
        />
      </g>

      <path
        d={silhouette}
        fill="none"
        stroke={c.stroke}
        strokeOpacity={tone === 'light' ? 0.16 : 0.28}
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </g>
  )
}

function buildDigitFour(baseU: number): PrismSpec[] {
  return [
    { u: baseU + 2.2, v: 0, z: 0, du: 1.1, dv: 1.2, dz: 5.2, tone: 'light' },
    { u: baseU, v: 0, z: 1.9, du: 2.2, dv: 1.2, dz: 1.0, tone: 'light' },
    { u: baseU, v: 0, z: 2.9, du: 1.05, dv: 1.2, dz: 2.3, tone: 'light' },
  ]
}

function buildDigitZero(baseU: number): PrismSpec[] {
  return [
    { u: baseU, v: 0, z: 0, du: 3.6, dv: 1.3, dz: 1.0, tone: 'navy' },
    { u: baseU, v: 0, z: 1.0, du: 1.0, dv: 1.3, dz: 3.2, tone: 'navy' },
    { u: baseU + 2.6, v: 0, z: 1.0, du: 1.0, dv: 1.3, dz: 3.2, tone: 'navy' },
    { u: baseU, v: 0, z: 4.2, du: 3.6, dv: 1.3, dz: 1.0, tone: 'navy' },
  ]
}

const LEFT_FOUR = buildDigitFour(0)
const CENTER_ZERO = buildDigitZero(5.0)
const RIGHT_FOUR = buildDigitFour(10.3)

export function NotFoundIsoVisual() {
  const stageRef = useRef<HTMLDivElement | null>(null)
  const tiltRef = useRef<HTMLDivElement | null>(null)
  const digitRefs = useRef<Array<SVGGElement | null>>([null, null, null])
  const shadowRefs = useRef<Array<SVGEllipseElement | null>>([null, null, null])
  const coreCubeRef = useRef<SVGGElement | null>(null)

  const { bounceDigit, hoverDigit } = useNotFoundIsoMotion({
    stageRef,
    tiltRef,
    digitRefs,
    shadowRefs,
    coreCubeRef,
  })

  const digits: Array<{ id: string; label: string; prisms: PrismSpec[] }> = [
    { id: 'four-left', label: 'Angka 4 kiri', prisms: LEFT_FOUR },
    { id: 'zero-mid', label: 'Angka 0 tengah', prisms: CENTER_ZERO },
    { id: 'four-right', label: 'Angka 4 kanan', prisms: RIGHT_FOUR },
  ]

  return (
    <div
      ref={stageRef}
      style={{ perspective: '900px' }}
      className="relative flex w-full items-center justify-center select-none"
    >
      <div
        ref={tiltRef}
        style={{ transformStyle: 'preserve-3d' }}
        className="w-full max-w-[440px] sm:max-w-[560px]"
      >
        <svg
          viewBox="74 82 246 208"
          role="img"
          aria-label="Ilustrasi isometrik interaktif angka 404 Ledgino"
          className="h-auto w-full overflow-visible"
        >
          <defs>
            <radialGradient id="nf404-shadow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#0F172A" stopOpacity="0.2" />
              <stop offset="70%" stopColor="#0F172A" stopOpacity="0.06" />
              <stop offset="100%" stopColor="#0F172A" stopOpacity="0" />
            </radialGradient>
          </defs>

          <ellipse
            ref={(el) => {
              shadowRefs.current[0] = el
            }}
            cx="126"
            cy="202"
            rx="42"
            ry="13"
            fill="url(#nf404-shadow)"
          />
          <ellipse
            ref={(el) => {
              shadowRefs.current[1] = el
            }}
            cx="196"
            cy="236"
            rx="46"
            ry="14"
            fill="url(#nf404-shadow)"
          />
          <ellipse
            ref={(el) => {
              shadowRefs.current[2] = el
            }}
            cx="268"
            cy="270"
            rx="42"
            ry="13"
            fill="url(#nf404-shadow)"
          />

          {digits.map((digit, idx) => (
            <g
              key={digit.id}
              ref={(el) => {
                digitRefs.current[idx] = el
              }}
              role="button"
              tabIndex={0}
              aria-label={digit.label}
              onClick={() => bounceDigit(idx)}
              onMouseEnter={() => hoverDigit(idx, true)}
              onMouseLeave={() => hoverDigit(idx, false)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  bounceDigit(idx)
                }
              }}
              className="cursor-pointer focus:outline-none"
            >
              {digit.prisms.map((p, pIdx) => (
                <IsoPrism key={`${digit.id}-${pIdx}`} {...p} />
              ))}

              {idx === 1 && (
                <g ref={coreCubeRef}>
                  <IsoPrism
                    u={6.35}
                    v={0.18}
                    z={2.05}
                    du={0.95}
                    dv={0.95}
                    dz={0.95}
                    tone="sky"
                    radius={3.4}
                  />
                </g>
              )}
            </g>
          ))}
        </svg>
      </div>
    </div>
  )
}
