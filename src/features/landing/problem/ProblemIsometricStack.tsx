import { PROBLEM_LAYERS } from '@/data/landingProblem'
import {
  diamondPts,
  SLAB_CX,
  SLAB_RX,
  SLAB_RY,
  SLAB_THICK,
  SLAB_YS,
} from '@/lib/problemIsoMath'
import { ProblemLayerMealTrayArt } from './ProblemLayerMealTrayArt'
import { ProblemLayerRackArt } from './ProblemLayerRackArt'
import { ProblemLayerReceiptArt } from './ProblemLayerReceiptArt'

interface ProblemIsometricStackProps {
  activeIdx: number
  isCompact: boolean
  onSelectLayer?: (idx: number) => void
}

export function ProblemIsometricStack({
  activeIdx,
  isCompact,
  onSelectLayer,
}: ProblemIsometricStackProps) {
  return (
    <div className="relative mx-auto w-full max-w-[172px] select-none sm:max-w-[216px] lg:max-w-[560px]">
      <svg
        viewBox={isCompact ? '224 14 324 416' : '0 0 560 440'}
        role="img"
        aria-label="Diagram 3 lapis penyebab kebocoran kuota: Struk Masuk, Kuota Terpotong, dan Slot Hilang."
        className="block h-auto w-full select-none"
      >
        {/* Desktop clickable left label badges + architectural connector lines (no tiny dot inside badge) */}
        {!isCompact && (
          <g>
            {PROBLEM_LAYERS.map((layer, idx) => {
              const y = SLAB_YS[idx]
              const isActive = activeIdx === idx
              return (
                <g
                  key={`leader-${layer.id}`}
                  role="button"
                  tabIndex={0}
                  aria-label={`Lihat tahap ${layer.num}: ${layer.shortLabel}`}
                  aria-pressed={isActive}
                  onClick={() => onSelectLayer?.(idx)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      onSelectLayer?.(idx)
                    }
                  }}
                  className="cursor-pointer outline-none"
                >
                  <rect
                    x="0"
                    y={y - 16}
                    width="156"
                    height="32"
                    rx="16"
                    fill={isActive ? '#0f172a' : 'transparent'}
                    className="transition-colors duration-300"
                  />
                  <text
                    x="12"
                    y={y}
                    dominantBaseline="central"
                    fontFamily="var(--font-head)"
                    fontSize="11.5"
                    fontWeight="600"
                    fill={isActive ? '#7dd3fc' : '#94a3b8'}
                    className="transition-colors duration-300"
                  >
                    {layer.num}
                  </text>
                  <text
                    x="34"
                    y={y}
                    dominantBaseline="central"
                    fontFamily="var(--font-head)"
                    fontSize="13"
                    fontWeight={isActive ? '600' : '500'}
                    fill={isActive ? '#ffffff' : '#475569'}
                    className="transition-colors duration-300"
                  >
                    {layer.shortLabel}
                  </text>
                  <line
                    x1="156"
                    y1={y}
                    x2="246"
                    y2={y}
                    stroke={isActive ? '#0f172a' : 'rgba(15, 23, 42, 0.14)'}
                    strokeWidth={isActive ? '1.25' : '1'}
                    className="transition-colors duration-300"
                  />
                </g>
              )
            })}
          </g>
        )}

        {/* 3 Stacked Isometric Architectural Plates — drawn bottom (03) to top (01) */}
        {[2, 1, 0].map((idx) => {
          const layer = PROBLEM_LAYERS[idx]
          const isActive = activeIdx === idx
          const cy = SLAB_YS[idx]

          return (
            <g
              key={layer.id}
              className="problem-slab"
              data-active={isActive ? 'true' : 'false'}
              data-mobile={isCompact ? 'true' : undefined}
              onClick={
                !isCompact && onSelectLayer
                  ? () => onSelectLayer(idx)
                  : undefined
              }
              style={{
                cursor: !isCompact && onSelectLayer ? 'pointer' : undefined,
              }}
            >
              <g className="problem-slab-move">
                {/* Soft rounded matte clay cast shadow */}
                <polygon
                  pointerEvents="none"
                  points={diamondPts(
                    SLAB_CX + 4,
                    cy + SLAB_THICK + 9,
                    SLAB_RX - 10,
                    SLAB_RY - 6,
                  )}
                  fill="rgba(15, 23, 42, 0.08)"
                  stroke="rgba(15, 23, 42, 0.08)"
                  strokeWidth="22"
                  strokeLinejoin="round"
                />

                {/* Left rounded extruded plate rim */}
                <polygon
                  points={`${SLAB_CX - (SLAB_RX - 8)},${cy} ${SLAB_CX},${cy + (SLAB_RY - 5)} ${SLAB_CX},${cy + (SLAB_RY - 5) + SLAB_THICK} ${SLAB_CX - (SLAB_RX - 8)},${cy + SLAB_THICK}`}
                  fill={isActive ? layer.slab.leftActive[0] : layer.slab.leftIdle}
                  stroke={isActive ? layer.slab.leftActive[0] : layer.slab.leftIdle}
                  strokeWidth="22"
                  strokeLinejoin="round"
                />
                {/* Right rounded extruded plate rim */}
                <polygon
                  points={`${SLAB_CX},${cy + (SLAB_RY - 5)} ${SLAB_CX + (SLAB_RX - 8)},${cy} ${SLAB_CX + (SLAB_RX - 8)},${cy + SLAB_THICK} ${SLAB_CX},${cy + (SLAB_RY - 5) + SLAB_THICK}`}
                  fill={isActive ? layer.slab.rightActive[0] : layer.slab.rightIdle}
                  stroke={isActive ? layer.slab.rightActive[0] : layer.slab.rightIdle}
                  strokeWidth="22"
                  strokeLinejoin="round"
                />
                {/* Top matte rounded clay diamond plate */}
                <polygon
                  points={diamondPts(SLAB_CX, cy, SLAB_RX - 8, SLAB_RY - 5)}
                  fill={isActive ? layer.slab.topActive[0] : layer.slab.topIdle[0]}
                  stroke={isActive ? layer.slab.topActive[0] : layer.slab.topIdle[0]}
                  strokeWidth="22"
                  strokeLinejoin="round"
                />
                {/* Subtle precision specular highlight on front diamond edges */}
                <polyline
                  pointerEvents="none"
                  points={`${SLAB_CX - (SLAB_RX - 10)},${cy} ${SLAB_CX},${cy + (SLAB_RY - 6)} ${SLAB_CX + (SLAB_RX - 10)},${cy}`}
                  fill="none"
                  stroke="rgba(255, 255, 255, 0.52)"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {/* Rich domain-authentic physical illustrations (crisp matte architectural polish) */}
                <g aria-hidden="true" pointerEvents="none">
                  {idx === 0 && <ProblemLayerReceiptArt cy={cy} />}
                  {idx === 1 && <ProblemLayerMealTrayArt cy={cy} />}
                  {idx === 2 && <ProblemLayerRackArt cy={cy} />}
                </g>
              </g>
            </g>
          )
        })}
      </svg>
    </div>
  )
}
