import type { StageNode } from '@/data/landingHero'
import {
  iso,
  poly,
  PORTAL_L_BOT,
  PORTAL_L_TOP,
  PORTAL_R_BOT,
  PORTAL_R_TOP,
} from '@/lib/heroIsoMath'

interface HeroStationDetailsProps {
  node: StageNode
  rightFaceOrigin: readonly [number, number]
}

// Per-stage physical detail overlays (scan laser & portal, ledger tiers, risk beacon, 18-cell quota matrix, approve keycap)
export function HeroStationDetails({
  node,
  rightFaceOrigin,
}: HeroStationDetailsProps) {
  if (node.variant === 'receipt') {
    const scanA = iso(node.u1 - 0.72, node.v0 + 0.42, node.h)
    const scanB = iso(node.u1 - 0.72, node.v1 - 0.42, node.h)
    return (
      <g aria-hidden="true">
        <line
          x1={scanA[0]}
          y1={scanA[1]}
          x2={scanB[0]}
          y2={scanB[1]}
          stroke="#0284c7"
          strokeWidth="1.75"
          strokeLinecap="round"
          className="iso-scan-sweep"
        />
        <polygon
          points={poly([
            PORTAL_L_BOT,
            PORTAL_L_TOP,
            PORTAL_R_TOP,
            PORTAL_R_BOT,
          ])}
          fill="#0f172a"
          stroke="#0f172a"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        <polyline
          points={poly([PORTAL_L_TOP, PORTAL_R_TOP])}
          fill="none"
          stroke="#38bdf8"
          strokeWidth="1.2"
          className="iso-drawer-glow"
        />
      </g>
    )
  }

  if (node.variant === 'ledger') {
    return (
      <g aria-hidden="true" fill="none">
        {[0.76, 1.52].map((zLayer) => {
          const l0 = iso(node.u0, node.v1, zLayer)
          const l1 = iso(node.u1, node.v1, zLayer)
          const l2 = iso(node.u1, node.v0, zLayer)
          return (
            <polyline
              key={zLayer}
              points={poly([l0, l1, l2])}
              stroke="rgba(3, 25, 46, 0.28)"
              strokeWidth="1.1"
            />
          )
        })}
      </g>
    )
  }

  if (node.variant === 'gate') {
    return (
      <polygon
        aria-hidden="true"
        points={poly([
          iso(node.u1 - 0.56, node.v0 + 0.55, node.h),
          iso(node.u1 - 0.34, node.v0 + 0.55, node.h),
          iso(node.u1 - 0.34, node.v0 + 1.25, node.h),
          iso(node.u1 - 0.56, node.v0 + 1.25, node.h),
        ])}
        fill="#dc2626"
        stroke="#dc2626"
        strokeWidth="4"
        strokeLinejoin="round"
        className="iso-risk-blink"
      />
    )
  }

  if (node.variant === 'quota') {
    return (
      <g
        transform={`matrix(0.866, -0.5, 0, 1, ${rightFaceOrigin[0]}, ${rightFaceOrigin[1]})`}
        aria-hidden="true"
      >
        {Array.from({ length: 18 }).map((_, cellIdx) => {
          const col = cellIdx % 6
          const row = Math.floor(cellIdx / 6)
          return (
            <rect
              key={cellIdx}
              x={8 + col * 16}
              y={10 + row * 17}
              width="11"
              height="11"
              rx="3.5"
              fill={
                cellIdx === 17
                  ? 'rgba(5, 46, 22, 0.35)'
                  : node.palette.cellLit
              }
              fillOpacity={cellIdx === 17 ? 1 : 0.86}
              className={cellIdx < 17 ? 'iso-matrix-cell' : undefined}
              style={
                cellIdx < 17
                  ? { animationDelay: `${(cellIdx % 6) * 0.45}s` }
                  : undefined
              }
            />
          )
        })}
      </g>
    )
  }

  if (node.variant === 'decision') {
    return (
      <polygon
        aria-hidden="true"
        points={poly([
          iso(node.u1 - 0.85, node.v1 - 0.7, node.h),
          iso(node.u1 - 0.42, node.v1 - 0.7, node.h),
          iso(node.u1 - 0.42, node.v1 - 0.42, node.h),
          iso(node.u1 - 0.85, node.v1 - 0.42, node.h),
        ])}
        fill="#38bdf8"
        stroke="#38bdf8"
        strokeWidth="4"
        strokeLinejoin="round"
        className="iso-keycap-press"
      />
    )
  }

  return null
}
