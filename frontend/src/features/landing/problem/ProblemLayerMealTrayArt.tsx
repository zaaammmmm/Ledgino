import { boxFaces, pts, sIso, SLAB_CX } from '@/lib/problemIsoMath'

interface ProblemLayerMealTrayArtProps {
  cy: number
}

const MEAL_BOXES = [
  { u: -3.35, v: -2.65, leaked: true, delay: 0 },
  { u: -1.45, v: -2.65, leaked: true, delay: 30 },
  { u: -3.35, v: 0.35, leaked: true, delay: 60 },
  { u: -1.45, v: 0.35, leaked: true, delay: 90 },
  { u: 1.3, v: -2.55, leaked: false, delay: 120 },
  { u: 1.3, v: 0.45, leaked: false, delay: 150 },
] as const

// LAYER 02: Kitchen Prep Tray + Refined Matte Kraft & Crimson Meal Boxes + Quota Cut Line
export function ProblemLayerMealTrayArt({ cy }: ProblemLayerMealTrayArtProps) {
  const board = boxFaces(SLAB_CX, cy, -3.72, 3.52, -3.08, 3.18, 0, 0.14)
  const cutA = sIso(SLAB_CX, cy, 0.45, -3.4, 0.18)
  const cutB = sIso(SLAB_CX, cy, 0.45, 3.5, 0.18)

  return (
    <g>
      <g className="problem-bit">
        <polygon points={board.left} fill="rgba(15, 23, 42, 0.16)" stroke="rgba(15, 23, 42, 0.16)" strokeWidth="9" strokeLinejoin="round" />
        <polygon points={board.right} fill="rgba(15, 23, 42, 0.24)" stroke="rgba(15, 23, 42, 0.24)" strokeWidth="9" strokeLinejoin="round" />
        <polygon
          points={board.top}
          fill="rgba(255, 255, 255, 0.52)"
          stroke="rgba(255, 255, 255, 0.52)"
          strokeWidth="9"
          strokeLinejoin="round"
        />
      </g>

      <line
        x1={cutA[0]}
        y1={cutA[1]}
        x2={cutB[0]}
        y2={cutB[1]}
        stroke="#b91c1c"
        strokeWidth="1.7"
        strokeDasharray="4 3.5"
        strokeLinecap="round"
      />

      {MEAL_BOXES.map((box, bIdx) => {
        const w = 1.44
        const d = 2.08
        const base = boxFaces(SLAB_CX, cy, box.u + 0.03, box.u + w, box.v + 0.03, box.v + d, 0.14, 0.88)
        const lid = boxFaces(
          SLAB_CX,
          cy,
          box.u - 0.03,
          box.u + w + 0.04,
          box.v - 0.03,
          box.v + d + 0.04,
          0.88,
          1.14,
        )
        const sticker = pts([
          sIso(SLAB_CX, cy, box.u + 0.3, box.v + 0.38, 1.15),
          sIso(SLAB_CX, cy, box.u + 1.18, box.v + 0.38, 1.15),
          sIso(SLAB_CX, cy, box.u + 1.18, box.v + 1.72, 1.15),
          sIso(SLAB_CX, cy, box.u + 0.3, box.v + 1.72, 1.15),
        ])
        const sLineA = sIso(SLAB_CX, cy, box.u + 0.48, box.v + 0.85, 1.16)
        const sLineB = sIso(SLAB_CX, cy, box.u + 1.0, box.v + 0.85, 1.16)
        const sLine2A = sIso(SLAB_CX, cy, box.u + 0.48, box.v + 1.3, 1.16)
        const sLine2B = sIso(SLAB_CX, cy, box.u + 0.9, box.v + 1.3, 1.16)
        return (
          <g
            key={bIdx}
            className="problem-bit"
            style={{ transitionDelay: `${box.delay}ms` }}
          >
            <polygon points={base.left} fill={box.leaked ? '#b91c1c' : '#d6b896'} stroke={box.leaked ? '#b91c1c' : '#d6b896'} strokeWidth="7.5" strokeLinejoin="round" />
            <polygon points={base.right} fill={box.leaked ? '#7f1d1d' : '#b89772'} stroke={box.leaked ? '#7f1d1d' : '#b89772'} strokeWidth="7.5" strokeLinejoin="round" />
            <polygon points={lid.left} fill={box.leaked ? '#dc2626' : '#e5ccb0'} stroke={box.leaked ? '#dc2626' : '#e5ccb0'} strokeWidth="8" strokeLinejoin="round" />
            <polygon points={lid.right} fill={box.leaked ? '#991b1b' : '#c8a986'} stroke={box.leaked ? '#991b1b' : '#c8a986'} strokeWidth="8" strokeLinejoin="round" />
            <polygon
              points={lid.top}
              fill={box.leaked ? '#ef4444' : '#f5e7d6'}
              stroke={box.leaked ? '#ef4444' : '#f5e7d6'}
              strokeWidth="8"
              strokeLinejoin="round"
            />
            <polygon points={sticker} fill={box.leaked ? '#fff5f5' : '#ffffff'} stroke={box.leaked ? '#fff5f5' : '#ffffff'} strokeWidth="4.5" strokeLinejoin="round" />
            <line
              x1={sLineA[0]}
              y1={sLineA[1]}
              x2={sLineB[0]}
              y2={sLineB[1]}
              stroke={box.leaked ? '#b91c1c' : '#15803d'}
              strokeWidth="1.9"
              strokeLinecap="round"
            />
            <line
              x1={sLine2A[0]}
              y1={sLine2A[1]}
              x2={sLine2B[0]}
              y2={sLine2B[1]}
              stroke="#94a3b8"
              strokeWidth="1.1"
              strokeLinecap="round"
            />
          </g>
        )
      })}
    </g>
  )
}
