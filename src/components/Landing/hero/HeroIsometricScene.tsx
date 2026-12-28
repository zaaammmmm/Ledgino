import type { CSSProperties, RefObject } from 'react'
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
  STAGE_NODES,
  TAIL_L_BOT,
  TAIL_R_BOT,
  TRACK_SEGMENTS,
} from './heroData'
import type { StageNode } from './heroData'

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
    <div className="order-1 overflow-hidden bg-[#eef2f6] lg:order-none lg:col-[1/-1] lg:row-[1/-1]">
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
            {/* Studio radial floor lighting */}
            <radialGradient id="iso-stage-bg" cx="62%" cy="46%" r="58%">
              <stop offset="0%" stopColor="#f6f9fc" />
              <stop offset="68%" stopColor="#edf2f7" />
              <stop offset="100%" stopColor="#e3eaf2" />
            </radialGradient>

            {/* Soft physical drop shadow for 3D blocks */}
            <filter
              id="iso-soft-shadow"
              x="-25%"
              y="-25%"
              width="150%"
              height="160%"
            >
              <feGaussianBlur in="SourceAlpha" stdDeviation="6.5" />
              <feOffset dx="5" dy="9" result="offsetblur" />
              <feComponentTransfer>
                <feFuncA type="linear" slope="0.18" />
              </feComponentTransfer>
              <feMerge>
                <feMergeNode />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>

            {/* Per-station 3-face directional studio lighting gradients */}
            {STAGE_NODES.map((node) => (
              <g key={`grads-${node.id}`}>
                <linearGradient
                  id={`grad-top-${node.id}`}
                  x1="0%"
                  y1="0%"
                  x2="100%"
                  y2="100%"
                >
                  <stop offset="0%" stopColor={node.palette.topGrad[0]} />
                  <stop offset="100%" stopColor={node.palette.topGrad[1]} />
                </linearGradient>
                <linearGradient
                  id={`grad-left-${node.id}`}
                  x1="0%"
                  y1="0%"
                  x2="0%"
                  y2="100%"
                >
                  <stop offset="0%" stopColor={node.palette.leftGrad[0]} />
                  <stop offset="100%" stopColor={node.palette.leftGrad[1]} />
                </linearGradient>
                <linearGradient
                  id={`grad-right-${node.id}`}
                  x1="0%"
                  y1="0%"
                  x2="0%"
                  y2="100%"
                >
                  <stop offset="0%" stopColor={node.palette.rightGrad[0]} />
                  <stop offset="100%" stopColor={node.palette.rightGrad[1]} />
                </linearGradient>
              </g>
            ))}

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

            {/* Clips marching treadmill slats cleanly inside the dark rubber belt surface */}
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

            {/* Exact isometric floor-socket clip masks for the 9 satellite cubes (aifordevs.org press-into-floor effect) */}
            {FLOOR_CUBES.map((cube, idx) => {
              const t0 = iso(cube.u, cube.v, cube.h)
              const b1 = iso(cube.u + cube.size, cube.v, 0)
              const b2 = iso(cube.u + cube.size, cube.v + cube.size, 0)
              const b3 = iso(cube.u, cube.v + cube.size, 0)
              const topY = t0[1] - 24
              return (
                <clipPath key={`sat-clip-${idx}`} id={`sat-socket-clip-${idx}`}>
                  <polygon
                    points={poly([
                      [b3[0] - 2, topY],
                      [b1[0] + 2, topY],
                      [b1[0] + 2, b1[1]],
                      b2,
                      [b3[0] - 2, b3[1]],
                    ])}
                  />
                </clipPath>
              )
            })}
          </defs>

          {/* Uniform gutter canvas behind full-bleed isometric floor tiles */}
          <rect width="1400" height="580" fill="#e6edf4" />

          {/* Wide multi-tile isometric floor grid + 3-tier tinted station zones (aifordevs.org rhythm) */}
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

          {/* 9 Auxiliary Satellite Cubes with aifordevs.org mechanical press-into-floor-socket animation */}
          <g aria-hidden="true">
            {FLOOR_CUBES.map((cube, idx) => {
              const t0 = iso(cube.u, cube.v, cube.h)
              const t1 = iso(cube.u + cube.size, cube.v, cube.h)
              const t2 = iso(cube.u + cube.size, cube.v + cube.size, cube.h)
              const t3 = iso(cube.u, cube.v + cube.size, cube.h)
              const b1 = iso(cube.u + cube.size, cube.v, 0)
              const b2 = iso(cube.u + cube.size, cube.v + cube.size, 0)
              const b3 = iso(cube.u, cube.v + cube.size, 0)
              const isKitchenStack = idx === 3 || idx === 4
              const topStripeA = iso(cube.u + cube.size * 0.25, cube.v + cube.size * 0.5, cube.h)
              const topStripeB = iso(cube.u + cube.size * 0.75, cube.v + cube.size * 0.5, cube.h)
              const topPip = iso(cube.u + cube.size * 0.5, cube.v + cube.size * 0.5, cube.h)
              return (
                <g key={`floor-cube-${idx}`}>
                  {/* Grounded floor socket shadow */}
                  <polygon
                    points={poly([
                      iso(cube.u + 0.08, cube.v + 0.08, 0),
                      iso(cube.u + cube.size + 0.08, cube.v + 0.08, 0),
                      iso(cube.u + cube.size + 0.08, cube.v + cube.size + 0.08, 0),
                      iso(cube.u + 0.08, cube.v + cube.size + 0.08, 0),
                    ])}
                    fill="rgba(15, 23, 42, 0.14)"
                  />
                  {/* Floor-socket clipped piston cube pressing cleanly down into the floor */}
                  <g clipPath={`url(#sat-socket-clip-${idx})`}>
                    <g
                      className="iso-floor-press"
                      style={{ '--t': cube.pressDelay } as CSSProperties}
                    >
                      <polygon points={poly([t0, t1, t2, t3])} fill={cube.top} />
                      <polygon points={poly([t3, t2, b2, b3])} fill={cube.left} />
                      <polygon points={poly([t2, t1, b1, b2])} fill={cube.right} />
                      {/* Machined top detail: seal tape on green quota boxes, status pip on bank/decision cubes */}
                      {isKitchenStack ? (
                        <line
                          x1={topStripeA[0]}
                          y1={topStripeA[1]}
                          x2={topStripeB[0]}
                          y2={topStripeB[1]}
                          stroke="#ffffff"
                          strokeOpacity="0.88"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                        />
                      ) : (
                        <circle
                          cx={topPip[0]}
                          cy={topPip[1]}
                          r="2.1"
                          fill="#ffffff"
                          fillOpacity="0.78"
                        />
                      )}
                      {/* Specular edge bevel */}
                      <polyline
                        points={poly([t3, t2, t1])}
                        fill="none"
                        stroke="rgba(255, 255, 255, 0.62)"
                        strokeWidth="0.85"
                      />
                      <line
                        x1={t2[0]}
                        y1={t2[1]}
                        x2={b2[0]}
                        y2={b2[1]}
                        stroke="rgba(255, 255, 255, 0.25)"
                        strokeWidth="0.75"
                      />
                    </g>
                  </g>
                </g>
              )
            })}
          </g>

          {/* Continuous 3D recessed conveyor belt running beneath all 5 blocks + 12 traveling cubes */}
          <g aria-hidden="true">
            {/* Soft floor drop shadow under main conveyor track */}
            <g transform="translate(3, 5)" opacity="0.15">
              <path
                d={RAIL_FULL_PATH}
                fill="none"
                stroke="#0b1220"
                strokeWidth="26"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            </g>

            {/* True 3D isometric intake treadmill slab (exact 30° geometry, zero crooked butt-cap) */}
            <g>
              {/* Treadmill floor shadow */}
              <polygon
                points={poly([
                  iso(BELT_U0 + 0.08, BELT_V0 + 0.08, 0),
                  iso(BELT_U1 + 0.1, BELT_V0 + 0.08, 0),
                  iso(BELT_U1 + 0.1, BELT_V1 + 0.1, 0),
                  iso(BELT_U0 + 0.08, BELT_V1 + 0.1, 0),
                ])}
                fill="rgba(15, 23, 42, 0.15)"
              />
              {/* Left steel side frame */}
              <polygon
                points={poly([
                  iso(BELT_U0, BELT_V1, BELT_H),
                  iso(BELT_U1, BELT_V1, BELT_H),
                  iso(BELT_U1, BELT_V1, 0),
                  iso(BELT_U0, BELT_V1, 0),
                ])}
                fill="#334155"
              />
              {/* Tail-end 3D roller housing face */}
              <polygon
                points={poly([
                  iso(BELT_U1, BELT_V1, BELT_H),
                  iso(BELT_U1, BELT_V0, BELT_H),
                  iso(BELT_U1, BELT_V0, 0),
                  iso(BELT_U1, BELT_V1, 0),
                ])}
                fill="#1e293b"
              />
              {/* Top metallic deck flange */}
              <polygon
                points={poly([
                  iso(BELT_U0, BELT_V0, BELT_H),
                  iso(BELT_U1, BELT_V0, BELT_H),
                  iso(BELT_U1, BELT_V1, BELT_H),
                  iso(BELT_U0, BELT_V1, BELT_H),
                ])}
                fill="#475569"
              />
              {/* Inset dark rubber belt surface */}
              <polygon
                points={poly([
                  iso(BELT_U0, BELT_V0 + 0.07, BELT_H),
                  iso(BELT_U1 - 0.08, BELT_V0 + 0.07, BELT_H),
                  iso(BELT_U1 - 0.08, BELT_V1 - 0.07, BELT_H),
                  iso(BELT_U0, BELT_V1 - 0.07, BELT_H),
                ])}
                fill="#0f172a"
              />
              {/* Continuously marching isometric belt slats synced to cube velocity */}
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
                        stroke="rgba(148, 163, 184, 0.3)"
                        strokeWidth="1.25"
                      />
                    )
                  })}
                </g>
              </g>
              {/* Specular front-tail ridge */}
              <polyline
                points={poly([
                  iso(BELT_U0, BELT_V1, BELT_H),
                  iso(BELT_U1, BELT_V1, BELT_H),
                  iso(BELT_U1, BELT_V0, BELT_H),
                ])}
                fill="none"
                stroke="rgba(226, 232, 240, 0.4)"
                strokeWidth="0.9"
              />
            </g>

            {/* Unified main rail bed: metallic guardrails + rubber belt + roller slats */}
            <path
              d={RAIL_FULL_PATH}
              fill="none"
              stroke="#475569"
              strokeWidth="24"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            <path
              d={RAIL_FULL_PATH}
              fill="none"
              stroke="#0f172a"
              strokeWidth="18"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            <path
              d={RAIL_FULL_PATH}
              fill="none"
              stroke="rgba(148, 163, 184, 0.32)"
              strokeWidth="14"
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
                    strokeWidth="3.5"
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
                      {/* Contact shadow on belt */}
                      <polygon
                        points={`${fx},${fy + 1} ${fx + 10.5},${fy + 6.5} ${fx},${fy + 11.5} ${fx - 10.5},${fy + 6.5}`}
                        fill="rgba(2, 6, 23, 0.38)"
                      />
                      <polygon
                        points={`${fx},${fy - 11} ${fx + 9.5},${fy - 5.5} ${fx},${fy} ${fx - 9.5},${fy - 5.5}`}
                        fill={seg.cubeTop}
                      />
                      <polygon
                        points={`${fx - 9.5},${fy - 5.5} ${fx},${fy} ${fx},${fy + 8} ${fx - 9.5},${fy + 2.5}`}
                        fill={seg.cubeLeft}
                      />
                      <polygon
                        points={`${fx},${fy} ${fx + 9.5},${fy - 5.5} ${fx + 9.5},${fy + 2.5} ${fx},${fy + 8}`}
                        fill={seg.cubeRight}
                      />
                      <polyline
                        points={`${fx - 9.5},${fy - 5.5} ${fx},${fy} ${fx + 9.5},${fy - 5.5}`}
                        fill="none"
                        stroke="rgba(255,255,255,0.55)"
                        strokeWidth="0.7"
                      />
                    </g>
                  ))}
                </g>
              )
            })}
          </g>

          {/* 5 Interactive 3D Isometric Station Blocks */}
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

            const labelAnchor = iso(node.u0 + 0.3, node.v1 - 0.24, node.h)
            const leftFaceOrigin = iso(node.u0 + 0.25, node.v1, node.h - 0.28)
            const rightFaceOrigin = iso(node.u1, node.v1 - 0.25, node.h - 0.28)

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
                {/* Layered floor shadow: diffused cast shadow + tight ambient occlusion footprint */}
                <polygon
                  points={poly([
                    iso(node.u0 + 0.18, node.v0 + 0.18, 0),
                    iso(node.u1 + 0.28, node.v0 + 0.18, 0),
                    iso(node.u1 + 0.28, node.v1 + 0.28, 0),
                    iso(node.u0 + 0.18, node.v1 + 0.28, 0),
                  ])}
                  fill="rgba(15, 23, 42, 0.16)"
                  filter="url(#iso-soft-shadow)"
                />

                <g className="iso-block-lift">
                  {/* Top face (directional studio gradient + neutral white active rim) */}
                  <polygon
                    points={poly([t0, t1, t2, t3])}
                    fill={`url(#grad-top-${node.id})`}
                    stroke={
                      isActive
                        ? node.variant === 'receipt'
                          ? 'rgba(15, 23, 42, 0.24)'
                          : 'rgba(255, 255, 255, 0.94)'
                        : 'rgba(15, 23, 42, 0.12)'
                    }
                    strokeWidth={isActive ? '1.8' : '0.8'}
                  />
                  {/* Left-front face (key light + bottom ambient occlusion) */}
                  <polygon
                    points={poly([t3, t2, b2, b3])}
                    fill={`url(#grad-left-${node.id})`}
                  />
                  {/* Right-front face (deeper shadow + floor bounce) */}
                  <polygon
                    points={poly([t2, t1, b1, b2])}
                    fill={`url(#grad-right-${node.id})`}
                  />

                  {/* Machined specular bevel highlights & bottom occlusion edge */}
                  <g aria-hidden="true" fill="none">
                    <polyline
                      points={poly([t3, t2, t1])}
                      stroke={node.palette.rimLight}
                      strokeWidth="1.25"
                      strokeLinejoin="round"
                    />
                    <line
                      x1={t2[0]}
                      y1={t2[1]}
                      x2={b2[0]}
                      y2={b2[1]}
                      stroke={node.palette.rimLight}
                      strokeOpacity="0.4"
                      strokeWidth="1"
                    />
                    <polyline
                      points={poly([b3, b2, b1])}
                      stroke="rgba(2, 6, 23, 0.26)"
                      strokeWidth="1"
                    />
                  </g>

                  {/* 01 Struk hardware: sweeping optical scanner slit + live portal glow */}
                  {node.variant === 'receipt' && (
                    <g aria-hidden="true">
                      <polygon
                        points={poly([
                          iso(node.u1 - 0.85, node.v0 + 0.3, node.h),
                          iso(node.u1 - 0.32, node.v0 + 0.3, node.h),
                          iso(node.u1 - 0.32, node.v1 - 0.3, node.h),
                          iso(node.u1 - 0.85, node.v1 - 0.3, node.h),
                        ])}
                        fill="#0f172a"
                        fillOpacity="0.08"
                        stroke="rgba(15, 23, 42, 0.16)"
                        strokeWidth="0.85"
                      />
                      <line
                        x1={iso(node.u1 - 0.82, node.v0 + 0.38, node.h)[0]}
                        y1={iso(node.u1 - 0.82, node.v0 + 0.38, node.h)[1]}
                        x2={iso(node.u1 - 0.82, node.v1 - 0.38, node.h)[0]}
                        y2={iso(node.u1 - 0.82, node.v1 - 0.38, node.h)[1]}
                        stroke="#0284c7"
                        strokeWidth="2"
                        strokeLinecap="round"
                        className="iso-scan-sweep"
                      />
                      <polygon
                        points={poly([
                          iso(2.9, 2.15, BELT_H),
                          iso(2.9, 2.15, BELT_H + 0.64),
                          iso(2.9, 1.47, BELT_H + 0.64),
                          iso(2.9, 1.47, BELT_H),
                        ])}
                        fill="#475569"
                      />
                      <polygon
                        points={poly([
                          PORTAL_L_BOT,
                          PORTAL_L_TOP,
                          PORTAL_R_TOP,
                          PORTAL_R_BOT,
                        ])}
                        fill="#060a12"
                      />
                      <polyline
                        points={poly([PORTAL_L_TOP, PORTAL_R_TOP])}
                        fill="none"
                        stroke="#38bdf8"
                        strokeWidth="1.4"
                        className="iso-drawer-glow"
                      />
                    </g>
                  )}

                  {/* 02 Mutasi hardware: 3D recessed drawer grooves + live bank-sync top bar */}
                  {node.variant === 'ledger' && (
                    <g aria-hidden="true" fill="none">
                      {[0.74, 1.48].map((zLayer, zIdx) => {
                        const l0 = iso(node.u0, node.v1, zLayer)
                        const l1 = iso(node.u1, node.v1, zLayer)
                        const l2 = iso(node.u1, node.v0, zLayer)
                        const hl0 = iso(node.u0, node.v1, zLayer - 0.04)
                        const hl1 = iso(node.u1, node.v1, zLayer - 0.04)
                        const hl2 = iso(node.u1, node.v0, zLayer - 0.04)
                        return (
                          <g key={zLayer}>
                            <polyline
                              points={poly([l0, l1, l2])}
                              stroke="rgba(3, 25, 46, 0.52)"
                              strokeWidth="1.7"
                            />
                            <polyline
                              points={poly([hl0, hl1, hl2])}
                              stroke="#bae6fd"
                              strokeWidth="1"
                              className="iso-drawer-glow"
                              style={{ animationDelay: `${zIdx * 0.9}s` }}
                            />
                          </g>
                        )
                      })}
                      {/* Live 3-dot bank sync telemetry on top-right corner */}
                      {[0, 1, 2].map((bIdx) => {
                        const dot = iso(node.u1 - 0.45, node.v0 + 0.55 + bIdx * 0.42, node.h)
                        return (
                          <circle
                            key={bIdx}
                            cx={dot[0]}
                            cy={dot[1]}
                            r="2.4"
                            fill="#ffffff"
                            className="iso-led-chase"
                            style={{ animationDelay: `${bIdx * 0.35}s` }}
                          />
                        )
                      })}
                    </g>
                  )}

                  {/* 03 Risiko hardware: active top-edge risk filter beacon strip */}
                  {node.variant === 'gate' && (
                    <g aria-hidden="true">
                      {[0, 1, 2].map((rIdx) => {
                        const p0 = iso(node.u1 - 0.72, node.v0 + 0.45 + rIdx * 0.58, node.h)
                        const p1 = iso(node.u1 - 0.34, node.v0 + 0.45 + rIdx * 0.58, node.h)
                        const p2 = iso(node.u1 - 0.34, node.v0 + 0.8 + rIdx * 0.58, node.h)
                        const p3 = iso(node.u1 - 0.72, node.v0 + 0.8 + rIdx * 0.58, node.h)
                        return (
                          <polygon
                            key={rIdx}
                            points={poly([p0, p1, p2, p3])}
                            fill={rIdx === 1 ? '#dc2626' : '#92400e'}
                            className={rIdx === 1 ? 'iso-risk-blink' : 'iso-led-chase'}
                            style={{ animationDelay: `${rIdx * 0.45}s` }}
                          />
                        )
                      })}
                    </g>
                  )}

                  {/* 04 Kuota Dapur hardware: animated vent louvers + pulsing capacity lock dot */}
                  {node.variant === 'quota' && (
                    <g aria-hidden="true">
                      {[0, 1, 2, 3].map((vIdx) => {
                        const pA = iso(node.u1 - 1.35 + vIdx * 0.24, node.v0 + 0.55, node.h)
                        const pB = iso(node.u1 - 1.35 + vIdx * 0.24, node.v0 + 1.35, node.h)
                        return (
                          <line
                            key={vIdx}
                            x1={pA[0]}
                            y1={pA[1]}
                            x2={pB[0]}
                            y2={pB[1]}
                            stroke="#052e16"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            className="iso-vent-shimmer"
                            style={{ animationDelay: `${vIdx * 0.32}s` }}
                          />
                        )
                      })}
                      <circle
                        cx={iso(node.u1 - 0.45, node.v0 + 0.95, node.h)[0]}
                        cy={iso(node.u1 - 0.45, node.v0 + 0.95, node.h)[1]}
                        r="3.2"
                        fill="#dcfce7"
                        className="iso-led-chase"
                      />
                    </g>
                  )}

                  {/* 05 Keputusan hardware: animated pressing confirmation keycap */}
                  {node.variant === 'decision' && (
                    <polygon
                      aria-hidden="true"
                      points={poly([
                        iso(node.u1 - 0.9, node.v1 - 0.72, node.h),
                        iso(node.u1 - 0.42, node.v1 - 0.72, node.h),
                        iso(node.u1 - 0.42, node.v1 - 0.42, node.h),
                        iso(node.u1 - 0.9, node.v1 - 0.42, node.h),
                      ])}
                      fill="#38bdf8"
                      className="iso-keycap-press"
                    />
                  )}

                  {/* Top-face isometric title */}
                  <g
                    transform={`matrix(0.866, -0.5, 0.866, 0.5, ${labelAnchor[0]}, ${labelAnchor[1]})`}
                  >
                    <text
                      x="0"
                      y="0"
                      fill={node.palette.inkTop}
                      opacity="0.7"
                      fontFamily="var(--font-code)"
                      fontSize="11"
                      fontWeight="600"
                      letterSpacing="0.08em"
                    >
                      {node.num}
                    </text>
                    <text
                      x="0"
                      y="21"
                      fill={node.palette.inkTop}
                      fontFamily="var(--font-head)"
                      fontSize="18"
                      fontWeight="600"
                      letterSpacing="-0.02em"
                    >
                      {node.title}
                    </text>
                  </g>

                  {/* Left-front face labels (for 02 Mutasi, centered individually inside each drawer tier) */}
                  <g
                    transform={`matrix(0.866, 0.5, 0, 1, ${leftFaceOrigin[0]}, ${leftFaceOrigin[1]})`}
                  >
                    {node.subLines.map((line, lineIdx) => (
                      <text
                        key={line}
                        x="0"
                        y={
                          node.variant === 'ledger'
                            ? 8 + lineIdx * 24
                            : 12 + lineIdx * 15
                        }
                        fill={node.palette.inkSide}
                        fontFamily="var(--font-code)"
                        fontSize="9.5"
                        fontWeight="600"
                        letterSpacing="0.07em"
                      >
                        {line}
                      </text>
                    ))}
                  </g>

                  {/* Right-front face live matrix (18-box quota grid on 04 Kuota, status bars on others) */}
                  <g
                    transform={`matrix(0.866, -0.5, 0, 1, ${rightFaceOrigin[0]}, ${rightFaceOrigin[1]})`}
                    aria-hidden="true"
                  >
                    {node.variant === 'quota' ? (
                      <>
                        <rect
                          x="1"
                          y="5"
                          width="107"
                          height="58"
                          rx="3"
                          fill="rgba(5, 28, 14, 0.62)"
                          stroke="rgba(187, 247, 208, 0.26)"
                          strokeWidth="1"
                        />
                        {Array.from({ length: 18 }).map((_, cellIdx) => {
                          const col = cellIdx % 6
                          const row = Math.floor(cellIdx / 6)
                          return (
                            <rect
                              key={cellIdx}
                              x={6 + col * 17}
                              y={10 + row * 18}
                              width="12"
                              height="12"
                              rx="1.5"
                              fill={
                                cellIdx === 17
                                  ? 'rgba(255,255,255,0.16)'
                                  : node.palette.cellLit
                              }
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
                      </>
                    ) : node.variant === 'ledger' ? (
                      <>
                        <rect
                          x="4"
                          y="22"
                          width="61"
                          height="14"
                          rx="2"
                          fill="rgba(2, 6, 23, 0.36)"
                          stroke="rgba(186, 230, 253, 0.2)"
                          strokeWidth="0.8"
                        />
                        {[0, 1, 2, 3].map((col) => (
                          <rect
                            key={col}
                            x={8 + col * 14}
                            y={26}
                            width="10"
                            height="6"
                            rx="1"
                            fill={
                              col < 3
                                ? node.palette.cellLit
                                : node.palette.cellFill
                            }
                            className="iso-led-chase"
                            style={{ animationDelay: `${col * 0.35}s` }}
                          />
                        ))}
                      </>
                    ) : node.variant === 'receipt' ? (
                      [0, 1, 2].map((ledIdx) => (
                        <rect
                          key={ledIdx}
                          x={48 + ledIdx * 14}
                          y={10}
                          width="9"
                          height="5"
                          rx="1"
                          fill={
                            ledIdx === 0
                              ? node.palette.cellLit
                              : node.palette.cellFill
                          }
                          className="iso-led-chase"
                          style={{ animationDelay: `${ledIdx * 0.32}s` }}
                        />
                      ))
                    ) : (
                      <>
                        <rect
                          x="2"
                          y="6"
                          width="63"
                          height="27"
                          rx="2"
                          fill="rgba(2, 6, 23, 0.34)"
                          stroke="rgba(255, 255, 255, 0.14)"
                          strokeWidth="0.8"
                        />
                        {Array.from({ length: 8 }).map((_, cellIdx) => {
                          const col = cellIdx % 4
                          const row = Math.floor(cellIdx / 4)
                          const isFlagged = cellIdx % 3 === 0
                          return (
                            <rect
                              key={cellIdx}
                              x={6 + col * 15}
                              y={10 + row * 12}
                              width="10"
                              height="7"
                              rx="1"
                              fill={
                                isFlagged
                                  ? node.palette.cellLit
                                  : node.palette.cellFill
                              }
                              className={
                                node.variant === 'gate' && isFlagged
                                  ? 'iso-risk-blink'
                                  : 'iso-matrix-cell'
                              }
                              style={{
                                animationDelay: `${col * 0.3 + row * 0.45}s`,
                              }}
                            />
                          )
                        })}
                      </>
                    )}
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
                    fill="rgba(2, 6, 23, 0.28)"
                  />
                  <polygon points={poly([t0, t1, t2, t3])} fill={cube.top} />
                  <polygon points={poly([t3, t2, b2, b3])} fill={cube.left} />
                  <polygon points={poly([t2, t1, b1, b2])} fill={cube.right} />
                  <polyline
                    points={poly([t3, t2, t1])}
                    fill="none"
                    stroke="rgba(255, 255, 255, 0.65)"
                    strokeWidth="0.8"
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
