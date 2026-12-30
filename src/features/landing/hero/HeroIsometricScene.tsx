import type { CSSProperties, RefObject } from 'react'
import { STAGE_NODES } from '@/data/landingHero'
import type { StageNode } from '@/data/landingHero'
import {
  BELT_H,
  BELT_SLAT_US,
  BELT_U0,
  BELT_U1,
  BELT_V0,
  BELT_V1,
  DRAW_ORDER,
  FLOOR_CUBES,
  FLOOR_PULSE_TILES,
  FLOOR_TILE_LAYERS,
  INTAKE_CUBES,
  INTAKE_FLOW_DX,
  INTAKE_FLOW_DY,
  INTAKE_H,
  INTAKE_SIZE,
  INTAKE_START_U,
  INTAKE_V,
  iso,
  poly,
  PORTAL_L_BOT,
  PORTAL_L_TOP,
  PORTAL_R_BOT,
  PORTAL_R_TOP,
  RAIL_FULL_PATH,
  TAIL_L_BOT,
  TAIL_R_BOT,
  TRACK_SEGMENTS,
} from './heroIsoMath'

interface HeroIsometricSceneProps {
  sceneWrapRef: RefObject<HTMLDivElement | null>
  traceRefs: RefObject<Array<SVGPathElement | null>>
  activeHighlight: number | null
  onHoverStage: (idx: number | null, briefIndex?: number) => void
  onSelectNode: (node: StageNode) => void
}

export function HeroIsometricScene({
  sceneWrapRef,
  traceRefs,
  activeHighlight,
  onHoverStage,
  onSelectNode,
}: HeroIsometricSceneProps) {
  return (
    <div className="order-1 overflow-hidden rounded-[20px] border border-hairline bg-[#eef2f6] lg:order-none lg:col-[1/-1] lg:row-[1/-1] lg:rounded-[24px]">
      <div
        ref={sceneWrapRef}
        className="h-full w-full will-change-transform"
      >
        <svg
          viewBox="0 0 1400 580"
          role="img"
          aria-label="Diagram isometrik 5 tahap rekonsiliasi Ledgino: Struk, Mutasi, Risiko, Kuota Dapur, dan Keputusan."
          className="ledgino-iso-svg block h-auto w-full select-none lg:h-full lg:min-h-[540px] lg:object-cover"
        >
          <defs>
            {/* Clips incoming receipt cubes flush at 01 Struk's portal wall AND along the treadmill belt floor deck */}
            <clipPath id="struk-intake-clip">
              <polygon
                points={poly([
                  PORTAL_L_BOT,
                  PORTAL_L_TOP,
                  PORTAL_R_TOP,
                  [PORTAL_R_TOP[0], 340],
                  [TAIL_R_BOT[0] + 12, 340],
                  [TAIL_R_BOT[0] + 12, TAIL_R_BOT[1]],
                  TAIL_R_BOT,
                  TAIL_L_BOT,
                ])}
              />
            </clipPath>

            {/* Clips marching treadmill slats cleanly inside the dark belt surface */}
            <clipPath id="intake-belt-surface-clip">
              <polygon
                points={poly([
                  iso(BELT_U0, BELT_V0 + 0.07, BELT_H),
                  iso(BELT_U1 - 0.08, BELT_V0 + 0.07, BELT_H),
                  iso(BELT_U1 - 0.08, BELT_V1 - 0.07, BELT_H),
                  iso(BELT_U0, BELT_V1 - 0.07, BELT_H),
                ])}
              />
            </clipPath>

            {/* Isometric floor-socket clip masks for the 9 rounded satellite cubes (padded so rounded bevels never clip) */}
            {FLOOR_CUBES.map((cube, idx) => {
              const t0 = iso(cube.u, cube.v, cube.h)
              const b1 = iso(cube.u + cube.size, cube.v, 0)
              const b2 = iso(cube.u + cube.size, cube.v + cube.size, 0)
              const b3 = iso(cube.u, cube.v + cube.size, 0)
              const topY = t0[1] - 28
              return (
                <clipPath key={`sat-clip-${idx}`} id={`sat-socket-clip-${idx}`}>
                  <path
                    d={`M ${b3[0] - 6} ${topY} L ${b1[0] + 6} ${topY} L ${b1[0] + 6} ${b1[1] + 2} Q ${b1[0] + 6} ${b1[1] + 5} ${b1[0] + 2} ${b1[1] + 6} L ${b2[0] + 4} ${b2[1] + 4} Q ${b2[0]} ${b2[1] + 6.5} ${b2[0] - 4} ${b2[1] + 4} L ${b3[0] - 2} ${b3[1] + 6} Q ${b3[0] - 6} ${b3[1] + 5} ${b3[0] - 6} ${b3[1] + 2} Z`}
                  />
                </clipPath>
              )
            })}
          </defs>

          {/* Uniform gutter canvas behind full-bleed isometric floor tiles */}
          <rect width="1400" height="580" fill="#e6edf4" />

          {/* Wide multi-tile isometric floor grid + 3-tier tinted station zones */}
          <g aria-hidden="true">
            {FLOOR_TILE_LAYERS.map((layer, i) => (
              <path key={`floor-layer-${i}`} d={layer.d} fill={layer.fill} />
            ))}
          </g>

          {/* Paired glowing floor-tile pulses leading into each satellite cluster */}
          <g aria-hidden="true">
            {FLOOR_PULSE_TILES.map((tile, idx) => (
              <path
                key={`floor-pulse-${idx}`}
                d={tile.d}
                fill={tile.fill}
                className="iso-floor-pulse"
                style={{ '--t': tile.delay } as CSSProperties}
              />
            ))}
          </g>

          {/* 9 Auxiliary Satellite Cubes (soft rounded clay blocks, press animation preserved) */}
          <g aria-hidden="true">
            {FLOOR_CUBES.map((cube, idx) => {
              const pad = 0.055
              const u0 = cube.u + pad
              const v0 = cube.v + pad
              const u1 = cube.u + cube.size - pad
              const v1 = cube.v + cube.size - pad
              const t0 = iso(u0, v0, cube.h)
              const t1 = iso(u1, v0, cube.h)
              const t2 = iso(u1, v1, cube.h)
              const t3 = iso(u0, v1, cube.h)
              const b1 = iso(u1, v0, 0)
              const b2 = iso(u1, v1, 0)
              const b3 = iso(u0, v1, 0)
              return (
                <g key={`floor-cube-${idx}`}>
                  <polygon
                    points={poly([
                      iso(u0 + 0.08, v0 + 0.08, 0),
                      iso(u1 + 0.08, v0 + 0.08, 0),
                      iso(u1 + 0.08, v1 + 0.08, 0),
                      iso(u0 + 0.08, v1 + 0.08, 0),
                    ])}
                    fill="rgba(15, 23, 42, 0.1)"
                    stroke="rgba(15, 23, 42, 0.1)"
                    strokeWidth="9"
                    strokeLinejoin="round"
                  />
                  <g clipPath={`url(#sat-socket-clip-${idx})`}>
                    <g
                      className="iso-floor-press"
                      style={{ '--t': cube.pressDelay } as CSSProperties}
                    >
                      <polygon
                        points={poly([t3, t2, b2, b3])}
                        fill={cube.left}
                        stroke={cube.left}
                        strokeWidth="9"
                        strokeLinejoin="round"
                      />
                      <polygon
                        points={poly([t2, t1, b1, b2])}
                        fill={cube.right}
                        stroke={cube.right}
                        strokeWidth="9"
                        strokeLinejoin="round"
                      />
                      <polygon
                        points={poly([t0, t1, t2, t3])}
                        fill={cube.top}
                        stroke={cube.top}
                        strokeWidth="9"
                        strokeLinejoin="round"
                      />
                      <polyline
                        points={poly([t3, t2, t1])}
                        fill="none"
                        stroke="rgba(255, 255, 255, 0.52)"
                        strokeWidth="0.95"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </g>
                  </g>
                </g>
              )
            })}
          </g>

          {/* Precision-profiled recessed conveyor belt + 12 traveling cubes */}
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

          {/* 5 Interactive Architectural 3D Station Blocks (crisp Swiss matte finish) */}
          {DRAW_ORDER.map((idx) => {
            const node = STAGE_NODES[idx]
            const isActive = activeHighlight === idx

            const t0 = iso(node.u0, node.v0, node.h)
            const t1 = iso(node.u1, node.v0, node.h)
            const t2 = iso(node.u1, node.v1, node.h)
            const t3 = iso(node.u0, node.v1, node.h)

            const b1 = iso(node.u1, node.v0, 0)
            const b2 = iso(node.u1, node.v1, 0)
            const b3 = iso(node.u0, node.v1, 0)

            const labelAnchor = iso(node.u0 + 0.36, node.v1 - 0.32, node.h)
            const leftFaceOrigin = iso(node.u0 + 0.32, node.v1, node.h - 0.42)
            const rightFaceOrigin = iso(node.u1, node.v1 - 0.28, node.h - 0.32)

            return (
              <g
                key={node.id}
                role="button"
                tabIndex={0}
                aria-label={`Tahap ${node.num} ${node.title}: ${node.subLines.join(', ')}`}
                className="iso-block cursor-pointer outline-none"
                data-active={isActive}
                onMouseEnter={() => onHoverStage(idx, node.briefIndex)}
                onMouseLeave={() => onHoverStage(null)}
                onFocus={() => onHoverStage(idx, node.briefIndex)}
                onBlur={() => onHoverStage(null)}
                onClick={() => onSelectNode(node)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    onSelectNode(node)
                  }
                }}
              >
                {/* Soft rounded clay cast shadow */}
                <polygon
                  points={poly([
                    iso(node.u0 + 0.14, node.v0 + 0.14, 0),
                    iso(node.u1 + 0.22, node.v0 + 0.14, 0),
                    iso(node.u1 + 0.22, node.v1 + 0.22, 0),
                    iso(node.u0 + 0.14, node.v1 + 0.22, 0),
                  ])}
                  fill="rgba(15, 23, 42, 0.1)"
                  stroke="rgba(15, 23, 42, 0.1)"
                  strokeWidth="14"
                  strokeLinejoin="round"
                />

                <g className="iso-block-lift">
                  <polygon
                    points={poly([t3, t2, b2, b3])}
                    fill={node.palette.left}
                    stroke={node.palette.left}
                    strokeWidth="14"
                    strokeLinejoin="round"
                  />
                  <polygon
                    points={poly([t2, t1, b1, b2])}
                    fill={node.palette.right}
                    stroke={node.palette.right}
                    strokeWidth="14"
                    strokeLinejoin="round"
                  />
                  <polygon
                    points={poly([t0, t1, t2, t3])}
                    fill={node.palette.top}
                    stroke={node.palette.top}
                    strokeWidth="14"
                    strokeLinejoin="round"
                  />

                  <g aria-hidden="true" fill="none">
                    <polyline
                      points={poly([t3, t2, t1])}
                      stroke={node.palette.rimLight}
                      strokeOpacity="0.62"
                      strokeWidth="1.25"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <line
                      x1={t2[0]}
                      y1={t2[1]}
                      x2={b2[0]}
                      y2={b2[1]}
                      stroke={node.palette.rimLight}
                      strokeOpacity="0.25"
                      strokeWidth="1"
                      strokeLinecap="round"
                    />
                  </g>

                  {node.variant === 'receipt' && (
                    <g aria-hidden="true">
                      <line
                        x1={iso(node.u1 - 0.72, node.v0 + 0.42, node.h)[0]}
                        y1={iso(node.u1 - 0.72, node.v0 + 0.42, node.h)[1]}
                        x2={iso(node.u1 - 0.72, node.v1 - 0.42, node.h)[0]}
                        y2={iso(node.u1 - 0.72, node.v1 - 0.42, node.h)[1]}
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
                  )}

                  {node.variant === 'ledger' && (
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
                  )}

                  {node.variant === 'gate' && (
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
                  )}

                  {node.variant === 'quota' && (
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
                            className={
                              cellIdx < 17 ? 'iso-matrix-cell' : undefined
                            }
                            style={
                              cellIdx < 17
                                ? { animationDelay: `${(cellIdx % 6) * 0.45}s` }
                                : undefined
                            }
                          />
                        )
                      })}
                    </g>
                  )}

                  {node.variant === 'decision' && (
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
                  )}

                  <g
                    transform={`matrix(0.866, -0.5, 0.866, 0.5, ${labelAnchor[0]}, ${labelAnchor[1]})`}
                  >
                    <text
                      x="0"
                      y="0"
                      fill={node.palette.inkTop}
                      opacity="0.6"
                      fontFamily="var(--font-code)"
                      fontSize="10.5"
                      fontWeight="600"
                      letterSpacing="0.08em"
                    >
                      {node.num}
                    </text>
                    <text
                      x="0"
                      y="20"
                      fill={node.palette.inkTop}
                      fontFamily="var(--font-head)"
                      fontSize="17.5"
                      fontWeight="600"
                      letterSpacing="-0.02em"
                    >
                      {node.title}
                    </text>
                  </g>

                  <g
                    transform={`matrix(0.866, 0.5, 0, 1, ${leftFaceOrigin[0]}, ${leftFaceOrigin[1]})`}
                  >
                    <text
                      x="0"
                      y="10"
                      fill={node.palette.inkSide}
                      opacity="0.82"
                      fontFamily="var(--font-code)"
                      fontSize="8.5"
                      fontWeight="600"
                      letterSpacing="0.08em"
                    >
                      {node.subLines[0]}
                    </text>
                  </g>
                </g>
              </g>
            )
          })}

          {/* Live incoming receipt queue marching on top of the 3D belt into 01 Struk's portal */}
          <g aria-hidden="true" clipPath="url(#struk-intake-clip)">
            {INTAKE_CUBES.map((cube, idx) => {
              const t0 = iso(INTAKE_START_U, INTAKE_V, BELT_H + INTAKE_H)
              const t1 = iso(INTAKE_START_U + INTAKE_SIZE, INTAKE_V, BELT_H + INTAKE_H)
              const t2 = iso(INTAKE_START_U + INTAKE_SIZE, INTAKE_V + INTAKE_SIZE, BELT_H + INTAKE_H)
              const t3 = iso(INTAKE_START_U, INTAKE_V + INTAKE_SIZE, BELT_H + INTAKE_H)
              const b1 = iso(INTAKE_START_U + INTAKE_SIZE, INTAKE_V, BELT_H)
              const b2 = iso(INTAKE_START_U + INTAKE_SIZE, INTAKE_V + INTAKE_SIZE, BELT_H)
              const b3 = iso(INTAKE_START_U, INTAKE_V + INTAKE_SIZE, BELT_H)
              return (
                <g
                  key={`intake-cube-${idx}`}
                  className="iso-intake-cube"
                  style={
                    {
                      '--intake-dx': `${INTAKE_FLOW_DX}px`,
                      '--intake-dy': `${INTAKE_FLOW_DY}px`,
                      animationDelay: `${cube.delay}s`,
                    } as CSSProperties
                  }
                >
                  <polygon
                    points={poly([
                      iso(INTAKE_START_U + 0.03, INTAKE_V + 0.03, BELT_H),
                      iso(INTAKE_START_U + INTAKE_SIZE + 0.03, INTAKE_V + 0.03, BELT_H),
                      iso(INTAKE_START_U + INTAKE_SIZE + 0.03, INTAKE_V + INTAKE_SIZE + 0.03, BELT_H),
                      iso(INTAKE_START_U + 0.03, INTAKE_V + INTAKE_SIZE + 0.03, BELT_H),
                    ])}
                    fill="rgba(2, 6, 23, 0.24)"
                  />
                  <polygon
                    points={poly([t3, t2, b2, b3])}
                    fill={cube.left}
                    stroke={cube.left}
                    strokeWidth="5"
                    strokeLinejoin="round"
                  />
                  <polygon
                    points={poly([t2, t1, b1, b2])}
                    fill={cube.right}
                    stroke={cube.right}
                    strokeWidth="5"
                    strokeLinejoin="round"
                  />
                  <polygon
                    points={poly([t0, t1, t2, t3])}
                    fill={cube.top}
                    stroke={cube.top}
                    strokeWidth="5"
                    strokeLinejoin="round"
                  />
                  <polyline
                    points={poly([t3, t2, t1])}
                    fill="none"
                    stroke="rgba(255, 255, 255, 0.55)"
                    strokeWidth="0.85"
                    strokeLinejoin="round"
                  />
                </g>
              )
            })}
          </g>
        </svg>
      </div>
    </div>
  )
}
