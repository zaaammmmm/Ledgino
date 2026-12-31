import type { CSSProperties, RefObject } from 'react'
import {
  BELT_H,
  BELT_SLAT_US,
  BELT_U0,
  BELT_U1,
  BELT_V0,
  BELT_V1,
  iso,
  poly,
  RAIL_FULL_PATH,
  TRACK_SEGMENTS,
} from '@/lib/heroIsoMath'

interface HeroConveyorLayerProps {
  traceRefs: RefObject<Array<SVGPathElement | null>>
}

export function HeroConveyorLayer({ traceRefs }: HeroConveyorLayerProps) {
  return (
    <g aria-hidden="true">
      <g transform="translate(2, 4)" opacity="0.11">
        <path
          d={RAIL_FULL_PATH}
          fill="none"
          stroke="#0b1220"
          strokeWidth="21"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      </g>

      {/* True 3D isometric intake treadmill slab */}
      <g>
        <polygon
          points={poly([
            iso(BELT_U0 + 0.08, BELT_V0 + 0.08, 0),
            iso(BELT_U1 + 0.09, BELT_V0 + 0.08, 0),
            iso(BELT_U1 + 0.09, BELT_V1 + 0.09, 0),
            iso(BELT_U0 + 0.08, BELT_V1 + 0.09, 0),
          ])}
          fill="rgba(15, 23, 42, 0.11)"
        />
        <polygon
          points={poly([
            iso(BELT_U0, BELT_V1, BELT_H),
            iso(BELT_U1, BELT_V1, BELT_H),
            iso(BELT_U1, BELT_V1, 0),
            iso(BELT_U0, BELT_V1, 0),
          ])}
          fill="#334155"
          stroke="#334155"
          strokeWidth="6"
          strokeLinejoin="round"
        />
        <polygon
          points={poly([
            iso(BELT_U1, BELT_V1, BELT_H),
            iso(BELT_U1, BELT_V0, BELT_H),
            iso(BELT_U1, BELT_V0, 0),
            iso(BELT_U1, BELT_V1, 0),
          ])}
          fill="#1e293b"
          stroke="#1e293b"
          strokeWidth="6"
          strokeLinejoin="round"
        />
        <polygon
          points={poly([
            iso(BELT_U0, BELT_V0, BELT_H),
            iso(BELT_U1, BELT_V0, BELT_H),
            iso(BELT_U1, BELT_V1, BELT_H),
            iso(BELT_U0, BELT_V1, BELT_H),
          ])}
          fill="#475569"
          stroke="#475569"
          strokeWidth="6"
          strokeLinejoin="round"
        />
        <polygon
          points={poly([
            iso(BELT_U0, BELT_V0 + 0.07, BELT_H),
            iso(BELT_U1 - 0.08, BELT_V0 + 0.07, BELT_H),
            iso(BELT_U1 - 0.08, BELT_V1 - 0.07, BELT_H),
            iso(BELT_U0, BELT_V1 - 0.07, BELT_H),
          ])}
          fill="#0f172a"
        />
        <g clipPath="url(#intake-belt-surface-clip)">
          <g className="iso-belt-slat-march">
            {[...BELT_SLAT_US, 6.75, 7.15].map((uPos) => {
              const sA = iso(uPos, BELT_V0 + 0.1, BELT_H)
              const sB = iso(uPos, BELT_V1 - 0.1, BELT_H)
              return (
                <line
                  key={uPos}
                  x1={sA[0]}
                  y1={sA[1]}
                  x2={sB[0]}
                  y2={sB[1]}
                  stroke="rgba(148, 163, 184, 0.28)"
                  strokeWidth="1.15"
                />
              )
            })}
          </g>
        </g>
        <polyline
          points={poly([
            iso(BELT_U0, BELT_V1, BELT_H),
            iso(BELT_U1, BELT_V1, BELT_H),
            iso(BELT_U1, BELT_V0, BELT_H),
          ])}
          fill="none"
          stroke="rgba(226, 232, 240, 0.36)"
          strokeWidth="0.85"
        />
      </g>

      {/* Sleek main conveyor track */}
      <path
        d={RAIL_FULL_PATH}
        fill="none"
        stroke="#475569"
        strokeWidth="20"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path
        d={RAIL_FULL_PATH}
        fill="none"
        stroke="#0f172a"
        strokeWidth="14"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path
        d={RAIL_FULL_PATH}
        fill="none"
        stroke="rgba(148, 163, 184, 0.28)"
        strokeWidth="10"
        strokeDasharray="2 7"
        strokeLinejoin="round"
        className="iso-rail-march"
      />

      {/* Scroll-driven inked accent legs + 3 staggered traveling cubes per leg */}
      {TRACK_SEGMENTS.map((seg, idx) => {
        const [x1, y1] = seg.from
        const [x2, y2] = seg.to
        const d = `M ${x1} ${y1} L ${x2} ${y2}`
        const [fx, fy] = seg.flowFrom
        const dx = Math.round((seg.flowTo[0] - fx) * 10) / 10
        const dy = Math.round((seg.flowTo[1] - fy) * 10) / 10
        return (
          <g key={`track-${idx}`}>
            <path
              ref={(el) => {
                if (traceRefs.current) traceRefs.current[idx] = el
              }}
              d={d}
              pathLength={1}
              fill="none"
              stroke="#38bdf8"
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray="1 1"
              strokeDashoffset="1"
            />

            {[0, 1, 2].map((cubeStep) => (
              <g
                key={`token-${idx}-${cubeStep}`}
                className="iso-token-flow"
                style={
                  {
                    '--flow-dx': `${dx}px`,
                    '--flow-dy': `${dy}px`,
                    animationDelay: `${-(cubeStep * 1.6 + idx * 0.55)}s`,
                  } as CSSProperties
                }
              >
                <polygon
                  points={`${fx},${fy + 1} ${fx + 10},${fy + 6} ${fx},${fy + 11} ${fx - 10},${fy + 6}`}
                  fill="rgba(2, 6, 23, 0.32)"
                  stroke="rgba(2, 6, 23, 0.32)"
                  strokeWidth="4"
                  strokeLinejoin="round"
                />
                <polygon
                  points={`${fx - 9.5},${fy - 5.5} ${fx},${fy} ${fx},${fy + 8} ${fx - 9.5},${fy + 2.5}`}
                  fill={seg.cubeLeft}
                  stroke={seg.cubeLeft}
                  strokeWidth="4.5"
                  strokeLinejoin="round"
                />
                <polygon
                  points={`${fx},${fy} ${fx + 9.5},${fy - 5.5} ${fx + 9.5},${fy + 2.5} ${fx},${fy + 8}`}
                  fill={seg.cubeRight}
                  stroke={seg.cubeRight}
                  strokeWidth="4.5"
                  strokeLinejoin="round"
                />
                <polygon
                  points={`${fx},${fy - 11} ${fx + 9.5},${fy - 5.5} ${fx},${fy} ${fx - 9.5},${fy - 5.5}`}
                  fill={seg.cubeTop}
                  stroke={seg.cubeTop}
                  strokeWidth="4.5"
                  strokeLinejoin="round"
                />
                <polyline
                  points={`${fx - 9.5},${fy - 5.5} ${fx},${fy} ${fx + 9.5},${fy - 5.5}`}
                  fill="none"
                  stroke="rgba(255,255,255,0.5)"
                  strokeWidth="0.65"
                />
              </g>
            ))}
          </g>
        )
      })}
    </g>
  )
}
