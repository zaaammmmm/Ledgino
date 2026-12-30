import { boxFaces, pts, sIso, SLAB_CX } from '@/lib/problemIsoMath'

interface ProblemLayerRackArtProps {
  cy: number
}

const BACK_ROW_US = [-3.05, -1.25, 0.55] as const
const FRONT_ROW_SLOTS = [
  { u: -3.05, fake: true },
  { u: -1.25, fake: false },
  { u: 0.55, fake: false },
] as const

// LAYER 03: Crisp Architectural Storage Rack + Blocked Real Buyer Box
export function ProblemLayerRackArt({ cy }: ProblemLayerRackArtProps) {
  const deck = boxFaces(SLAB_CX, cy, -3.65, 2.15, -3.15, 2.45, 0, 0.24)
  const backPanel = boxFaces(SLAB_CX, cy, -3.65, 2.15, -3.15, -2.85, 0.24, 1.85)
  const leftPanel = boxFaces(SLAB_CX, cy, -3.65, -3.35, -3.15, 2.45, 0.24, 1.85)
  const postBackR = boxFaces(SLAB_CX, cy, 1.88, 2.15, -3.15, -2.85, 0.24, 1.92)
  const postFrontL = boxFaces(SLAB_CX, cy, -3.65, -3.35, 2.15, 2.45, 0.24, 1.92)
  const div = boxFaces(SLAB_CX, cy, -3.35, 2.15, -0.5, -0.22, 0.24, 1.52)
  const frontLip = boxFaces(SLAB_CX, cy, -3.35, 2.15, 2.25, 2.45, 0.24, 0.5)

  const outside = boxFaces(SLAB_CX, cy, 2.84, 4.01, 0.29, 1.81, 0, 1.05)
  const outsideLid = boxFaces(SLAB_CX, cy, 2.79, 4.06, 0.24, 1.86, 1.05, 1.24)
  const outsideRibbon = pts([
    sIso(SLAB_CX, cy, 3.24, 0.26, 1.26),
    sIso(SLAB_CX, cy, 3.6, 0.26, 1.26),
    sIso(SLAB_CX, cy, 3.6, 1.84, 1.26),
    sIso(SLAB_CX, cy, 3.24, 1.84, 1.26),
  ])
  const barA = sIso(SLAB_CX, cy, 2.45, 0.05, 0.72)
  const barB = sIso(SLAB_CX, cy, 2.45, 2.05, 0.72)
  const postA = sIso(SLAB_CX, cy, 2.45, 0.05, 0)
  const postB = sIso(SLAB_CX, cy, 2.45, 2.05, 0)

  return (
    <g>
      <g className="problem-bit">
        <polygon points={deck.left} fill="#1e293b" stroke="#1e293b" strokeWidth="7" strokeLinejoin="round" />
        <polygon points={deck.right} fill="#0b1220" stroke="#0b1220" strokeWidth="7" strokeLinejoin="round" />
        <polygon points={deck.top} fill="#334155" stroke="#334155" strokeWidth="7" strokeLinejoin="round" />
        <polygon points={backPanel.left} fill="#1e293b" stroke="#1e293b" strokeWidth="5" strokeLinejoin="round" />
        <polygon points={backPanel.right} fill="#0f172a" stroke="#0f172a" strokeWidth="5" strokeLinejoin="round" />
        <polygon points={backPanel.top} fill="#475569" stroke="#475569" strokeWidth="5" strokeLinejoin="round" />
        <polygon points={leftPanel.left} fill="#334155" stroke="#334155" strokeWidth="5" strokeLinejoin="round" />
        <polygon points={leftPanel.right} fill="#1e293b" stroke="#1e293b" strokeWidth="5" strokeLinejoin="round" />
        <polygon points={leftPanel.top} fill="#64748b" stroke="#64748b" strokeWidth="5" strokeLinejoin="round" />
        <polygon points={postBackR.left} fill="#475569" stroke="#475569" strokeWidth="4" strokeLinejoin="round" />
        <polygon points={postBackR.right} fill="#1e293b" stroke="#1e293b" strokeWidth="4" strokeLinejoin="round" />
        <polygon points={postBackR.top} fill="#94a3b8" stroke="#94a3b8" strokeWidth="4" strokeLinejoin="round" />
        <polygon points={postFrontL.left} fill="#475569" stroke="#475569" strokeWidth="4" strokeLinejoin="round" />
        <polygon points={postFrontL.right} fill="#1e293b" stroke="#1e293b" strokeWidth="4" strokeLinejoin="round" />
        <polygon points={postFrontL.top} fill="#94a3b8" stroke="#94a3b8" strokeWidth="4" strokeLinejoin="round" />

        {BACK_ROW_US.map((uPos, cIdx) => {
          const pkg = boxFaces(SLAB_CX, cy, uPos + 0.04, uPos + 1.21, -2.46, -0.79, 0.24, 1.32)
          const x1 = sIso(SLAB_CX, cy, uPos + 0.28, -2.18, 1.34)
          const x2 = sIso(SLAB_CX, cy, uPos + 0.97, -1.07, 1.34)
          const x3 = sIso(SLAB_CX, cy, uPos + 0.97, -2.18, 1.34)
          const x4 = sIso(SLAB_CX, cy, uPos + 0.28, -1.07, 1.34)
          return (
            <g key={`rack-back-${cIdx}`}>
              <polygon points={pkg.left} fill="#0f172a" stroke="#0f172a" strokeWidth="6.5" strokeLinejoin="round" />
              <polygon points={pkg.right} fill="#020617" stroke="#020617" strokeWidth="6.5" strokeLinejoin="round" />
              <polygon points={pkg.top} fill="#1e293b" stroke="#1e293b" strokeWidth="6.5" strokeLinejoin="round" />
              <line x1={x1[0]} y1={x1[1]} x2={x2[0]} y2={x2[1]} stroke="#ef4444" strokeWidth="1.35" strokeLinecap="round" />
              <line x1={x3[0]} y1={x3[1]} x2={x4[0]} y2={x4[1]} stroke="#ef4444" strokeWidth="1.35" strokeLinecap="round" />
            </g>
          )
        })}

        <polygon points={div.left} fill="#475569" stroke="#475569" strokeWidth="5" strokeLinejoin="round" />
        <polygon points={div.right} fill="#1e293b" stroke="#1e293b" strokeWidth="5" strokeLinejoin="round" />
        <polygon points={div.top} fill="#94a3b8" stroke="#94a3b8" strokeWidth="5" strokeLinejoin="round" />

        {FRONT_ROW_SLOTS.map((slot, cIdx) => {
          const pkg = boxFaces(
            SLAB_CX,
            cy,
            slot.u + 0.04,
            slot.u + 1.21,
            0.12,
            1.84,
            0.24,
            slot.fake ? 1.32 : 1.18,
          )
          const x1 = sIso(SLAB_CX, cy, slot.u + 0.28, 0.38, 1.34)
          const x2 = sIso(SLAB_CX, cy, slot.u + 0.97, 1.52, 1.34)
          const x3 = sIso(SLAB_CX, cy, slot.u + 0.97, 0.38, 1.34)
          const x4 = sIso(SLAB_CX, cy, slot.u + 0.28, 1.52, 1.34)
          const ribbon = pts([
            sIso(SLAB_CX, cy, slot.u + 0.44, 0.14, 1.2),
            sIso(SLAB_CX, cy, slot.u + 0.8, 0.14, 1.2),
            sIso(SLAB_CX, cy, slot.u + 0.8, 1.82, 1.2),
            sIso(SLAB_CX, cy, slot.u + 0.44, 1.82, 1.2),
          ])
          return (
            <g key={`rack-front-${cIdx}`}>
              <polygon points={pkg.left} fill={slot.fake ? '#0f172a' : '#d6b896'} stroke={slot.fake ? '#0f172a' : '#d6b896'} strokeWidth="6.5" strokeLinejoin="round" />
              <polygon points={pkg.right} fill={slot.fake ? '#020617' : '#b89772'} stroke={slot.fake ? '#020617' : '#b89772'} strokeWidth="6.5" strokeLinejoin="round" />
              <polygon
                points={pkg.top}
                fill={slot.fake ? '#1e293b' : '#f5e7d6'}
                stroke={slot.fake ? '#1e293b' : '#f5e7d6'}
                strokeWidth="6.5"
                strokeLinejoin="round"
              />
              {slot.fake ? (
                <>
                  <line x1={x1[0]} y1={x1[1]} x2={x2[0]} y2={x2[1]} stroke="#ef4444" strokeWidth="1.35" strokeLinecap="round" />
                  <line x1={x3[0]} y1={x3[1]} x2={x4[0]} y2={x4[1]} stroke="#ef4444" strokeWidth="1.35" strokeLinecap="round" />
                </>
              ) : (
                <polygon points={ribbon} fill="#15803d" fillOpacity="0.88" stroke="#15803d" strokeWidth="2.4" strokeLinejoin="round" />
              )}
            </g>
          )
        })}

        <polygon points={frontLip.left} fill="#475569" stroke="#475569" strokeWidth="4.5" strokeLinejoin="round" />
        <polygon points={frontLip.right} fill="#1e293b" stroke="#1e293b" strokeWidth="4.5" strokeLinejoin="round" />
        <polygon points={frontLip.top} fill="#94a3b8" stroke="#94a3b8" strokeWidth="4.5" strokeLinejoin="round" />
      </g>

      <g className="problem-bit" style={{ transitionDelay: '95ms' }}>
        <line x1={postA[0]} y1={postA[1]} x2={barA[0]} y2={barA[1]} stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
        <line x1={postB[0]} y1={postB[1]} x2={barB[0]} y2={barB[1]} stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
        <line x1={barA[0]} y1={barA[1]} x2={barB[0]} y2={barB[1]} stroke="#ffffff" strokeWidth="3.2" strokeLinecap="round" />
        <line x1={barA[0]} y1={barA[1]} x2={barB[0]} y2={barB[1]} stroke="#b91c1c" strokeWidth="1.8" strokeDasharray="5 4" strokeLinecap="round" />
        <polygon points={outside.left} fill="#22c55e" stroke="#22c55e" strokeWidth="7" strokeLinejoin="round" />
        <polygon points={outside.right} fill="#15803d" stroke="#15803d" strokeWidth="7" strokeLinejoin="round" />
        <polygon points={outsideLid.left} fill="#4ade80" stroke="#4ade80" strokeWidth="7" strokeLinejoin="round" />
        <polygon points={outsideLid.right} fill="#16a34a" stroke="#16a34a" strokeWidth="7" strokeLinejoin="round" />
        <polygon points={outsideLid.top} fill="#dcfce7" stroke="#dcfce7" strokeWidth="7" strokeLinejoin="round" />
        <polygon points={outsideRibbon} fill="#15803d" stroke="#15803d" strokeWidth="2.4" strokeLinejoin="round" />
      </g>
    </g>
  )
}
