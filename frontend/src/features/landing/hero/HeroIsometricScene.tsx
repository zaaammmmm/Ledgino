import type { CSSProperties, RefObject } from 'react'
import type { StageNode } from '@/data/landingHero'
import {
  BELT_H,
  BELT_U0,
  BELT_U1,
  BELT_V0,
  BELT_V1,
  FLOOR_CUBES,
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
  PORTAL_R_TOP,
  TAIL_L_BOT,
  TAIL_R_BOT,
} from '@/lib/heroIsoMath'
import { HeroConveyorLayer } from './HeroConveyorLayer'
import { HeroFloorLayer } from './HeroFloorLayer'
import { HeroStationBlocks } from './HeroStationBlocks'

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
          aria-label="Diagram isometrik 5 tahap rekonsiliasi Ledgino: Struk, Mutasi, Risiko, Kuota Pesanan, dan Keputusan."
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

          <HeroFloorLayer />

          <HeroConveyorLayer traceRefs={traceRefs} />

          <HeroStationBlocks
            activeHighlight={activeHighlight}
            onHoverStage={onHoverStage}
            onSelectNode={onSelectNode}
          />

          {/* Live incoming receipt queue marching on top of the 3D belt into 01 Struk's portal */}
          <g aria-hidden="true" clipPath="url(#struk-intake-clip)">
            {INTAKE_CUBES.map((cube, idx) => {
              const t0 = iso(INTAKE_START_U, INTAKE_V, BELT_H + INTAKE_H)
              const t1 = iso(
                INTAKE_START_U + INTAKE_SIZE,
                INTAKE_V,
                BELT_H + INTAKE_H,
              )
              const t2 = iso(
                INTAKE_START_U + INTAKE_SIZE,
                INTAKE_V + INTAKE_SIZE,
                BELT_H + INTAKE_H,
              )
              const t3 = iso(
                INTAKE_START_U,
                INTAKE_V + INTAKE_SIZE,
                BELT_H + INTAKE_H,
              )
              const b1 = iso(INTAKE_START_U + INTAKE_SIZE, INTAKE_V, BELT_H)
              const b2 = iso(
                INTAKE_START_U + INTAKE_SIZE,
                INTAKE_V + INTAKE_SIZE,
                BELT_H,
              )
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
                      iso(
                        INTAKE_START_U + INTAKE_SIZE + 0.03,
                        INTAKE_V + 0.03,
                        BELT_H,
                      ),
                      iso(
                        INTAKE_START_U + INTAKE_SIZE + 0.03,
                        INTAKE_V + INTAKE_SIZE + 0.03,
                        BELT_H,
                      ),
                      iso(
                        INTAKE_START_U + 0.03,
                        INTAKE_V + INTAKE_SIZE + 0.03,
                        BELT_H,
                      ),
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
