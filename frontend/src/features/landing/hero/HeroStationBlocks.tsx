import { STAGE_NODES, type StageNode } from '@/data/landingHero'
import { DRAW_ORDER, iso, poly } from '@/lib/heroIsoMath'
import { HeroStationDetails } from './HeroStationDetails'

interface HeroStationBlocksProps {
  activeHighlight: number | null
  onHoverStage: (idx: number | null, briefIndex?: number) => void
  onSelectNode: (node: StageNode) => void
}

export function HeroStationBlocks({
  activeHighlight,
  onHoverStage,
  onSelectNode,
}: HeroStationBlocksProps) {
  return (
    <>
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

              <HeroStationDetails
                node={node}
                rightFaceOrigin={rightFaceOrigin}
              />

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
    </>
  )
}
