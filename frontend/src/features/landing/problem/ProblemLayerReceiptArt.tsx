import { boxFaces, pts, sIso, SLAB_CX } from '@/lib/problemIsoMath'

interface ProblemLayerArtProps {
  cy: number
}

// LAYER 01: Smartphone Chat + Valid & Forged Thermal Paper Receipts
export function ProblemLayerReceiptArt({ cy }: ProblemLayerArtProps) {
  const phone = boxFaces(SLAB_CX, cy, -3.7, -1.75, -3.1, 0.4, 0, 0.22)
  const screen = pts([
    sIso(SLAB_CX, cy, -3.52, -2.85, 0.23),
    sIso(SLAB_CX, cy, -1.93, -2.85, 0.23),
    sIso(SLAB_CX, cy, -1.93, 0.12, 0.23),
    sIso(SLAB_CX, cy, -3.52, 0.12, 0.23),
  ])
  const chatBar = pts([
    sIso(SLAB_CX, cy, -3.52, -2.85, 0.24),
    sIso(SLAB_CX, cy, -1.93, -2.85, 0.24),
    sIso(SLAB_CX, cy, -1.93, -2.2, 0.24),
    sIso(SLAB_CX, cy, -3.52, -2.2, 0.24),
  ])
  const bubble1 = pts([
    sIso(SLAB_CX, cy, -3.32, -1.85, 0.24),
    sIso(SLAB_CX, cy, -2.18, -1.85, 0.24),
    sIso(SLAB_CX, cy, -2.18, -1.1, 0.24),
    sIso(SLAB_CX, cy, -3.32, -1.1, 0.24),
  ])
  const bubble2 = pts([
    sIso(SLAB_CX, cy, -3.32, -0.75, 0.24),
    sIso(SLAB_CX, cy, -2.25, -0.75, 0.24),
    sIso(SLAB_CX, cy, -2.25, -0.1, 0.24),
    sIso(SLAB_CX, cy, -3.32, -0.1, 0.24),
  ])

  // Valid rounded slip receipt #1
  const vU0 = 0.28
  const vU1 = 3.02
  const vV0 = -3.22
  const vV1 = 1.12
  const vZ = 0.28
  const validSlip = pts([
    sIso(SLAB_CX, cy, vU0, vV0, vZ),
    sIso(SLAB_CX, cy, vU1, vV0, vZ),
    sIso(SLAB_CX, cy, vU1, vV1, vZ),
    sIso(SLAB_CX, cy, vU0, vV1, vZ),
  ])
  const validShadow = pts([
    sIso(SLAB_CX, cy, vU0 + 0.14, vV0 + 0.14, 0),
    sIso(SLAB_CX, cy, vU1 + 0.14, vV0 + 0.14, 0),
    sIso(SLAB_CX, cy, vU1 + 0.14, vV1 + 0.14, 0),
    sIso(SLAB_CX, cy, vU0 + 0.14, vV1 + 0.14, 0),
  ])
  const validHdr = pts([
    sIso(SLAB_CX, cy, vU0 + 0.25, vV0 + 0.4, vZ),
    sIso(SLAB_CX, cy, vU1 - 0.25, vV0 + 0.4, vZ),
    sIso(SLAB_CX, cy, vU1 - 0.25, vV0 + 0.9, vZ),
    sIso(SLAB_CX, cy, vU0 + 0.25, vV0 + 0.9, vZ),
  ])
  const validTextAnchor = sIso(SLAB_CX, cy, (vU0 + vU1) / 2, vV0 + 1.62, vZ)
  const checkBadge = sIso(SLAB_CX, cy, vU1 - 0.65, vV1 - 0.65, vZ)

  // Forged rounded slip receipt #2
  const fU0 = -1.55
  const fU1 = 1.45
  const fV0 = -0.75
  const fV1 = 3.45
  const fZ = 0.65
  const forgedSlip = pts([
    sIso(SLAB_CX, cy, fU0, fV0, fZ),
    sIso(SLAB_CX, cy, fU1, fV0, fZ),
    sIso(SLAB_CX, cy, fU1, fV1, fZ),
    sIso(SLAB_CX, cy, fU0, fV1, fZ),
  ])
  const forgedShadow = pts([
    sIso(SLAB_CX, cy, fU0 + 0.22, fV0 + 0.22, 0),
    sIso(SLAB_CX, cy, fU1 + 0.22, fV0 + 0.22, 0),
    sIso(SLAB_CX, cy, fU1 + 0.22, fV1 + 0.22, 0),
    sIso(SLAB_CX, cy, fU0 + 0.22, fV1 + 0.22, 0),
  ])
  const topBand = pts([
    sIso(SLAB_CX, cy, fU0 + 0.22, fV0 + 0.35, fZ),
    sIso(SLAB_CX, cy, fU1 - 0.22, fV0 + 0.35, fZ),
    sIso(SLAB_CX, cy, fU1 - 0.22, fV0 + 0.9, fZ),
    sIso(SLAB_CX, cy, fU0 + 0.22, fV0 + 0.9, fZ),
  ])
  const editedBox = pts([
    sIso(SLAB_CX, cy, fU0 + 0.28, fV0 + 1.18, fZ),
    sIso(SLAB_CX, cy, fU1 - 0.28, fV0 + 1.18, fZ),
    sIso(SLAB_CX, cy, fU1 - 0.28, fV0 + 2.02, fZ),
    sIso(SLAB_CX, cy, fU0 + 0.28, fV0 + 2.02, fZ),
  ])
  const nomAnchor = sIso(SLAB_CX, cy, (fU0 + fU1) / 2, fV0 + 1.62, fZ)
  const perfA = sIso(SLAB_CX, cy, fU0 + 0.2, fV1 - 1.25, fZ)
  const perfB = sIso(SLAB_CX, cy, fU1 - 0.2, fV1 - 1.25, fZ)
  const alertDot = sIso(SLAB_CX, cy, fU1 - 0.55, fV1 - 0.65, fZ)

  return (
    <g>
      <g className="problem-bit">
        <polygon points={phone.left} fill="#1e293b" stroke="#1e293b" strokeWidth="7" strokeLinejoin="round" />
        <polygon points={phone.right} fill="#0b1220" stroke="#0b1220" strokeWidth="7" strokeLinejoin="round" />
        <polygon points={phone.top} fill="#334155" stroke="#334155" strokeWidth="7" strokeLinejoin="round" />
        <polygon points={screen} fill="#0f172a" stroke="#0f172a" strokeWidth="4.5" strokeLinejoin="round" />
        <polygon points={chatBar} fill="#15803d" stroke="#15803d" strokeWidth="4" strokeLinejoin="round" />
        <polygon points={bubble1} fill="#38bdf8" fillOpacity="0.88" stroke="#38bdf8" strokeWidth="4" strokeLinejoin="round" />
        <polygon points={bubble2} fill="#ef4444" fillOpacity="0.92" stroke="#ef4444" strokeWidth="4" strokeLinejoin="round" />
      </g>

      <g className="problem-bit" style={{ transitionDelay: '40ms' }}>
        <polygon points={validShadow} fill="rgba(11, 18, 32, 0.14)" stroke="rgba(11, 18, 32, 0.14)" strokeWidth="7" strokeLinejoin="round" />
        <polygon points={validSlip} fill="#ffffff" stroke="rgba(15, 23, 42, 0.16)" strokeWidth="8" strokeLinejoin="round" />
        <polygon points={validSlip} fill="#ffffff" stroke="#ffffff" strokeWidth="6.4" strokeLinejoin="round" />
        <polygon points={validHdr} fill="#e0f2fe" stroke="#e0f2fe" strokeWidth="3.5" strokeLinejoin="round" />
        <g transform={`matrix(0.866, 0.48, -0.866, 0.48, ${validTextAnchor[0]}, ${validTextAnchor[1]})`}>
          <text
            x="0"
            y="0"
            textAnchor="middle"
            dominantBaseline="central"
            fill="#0f172a"
            fontFamily="var(--font-head)"
            fontSize="6.1"
            fontWeight="700"
          >
            Rp 270.000
          </text>
        </g>
        {[2.45, 3.05, 3.55].map((off) => {
          const a = sIso(SLAB_CX, cy, vU0 + 0.35, vV0 + off, vZ)
          const b = sIso(SLAB_CX, cy, vU1 - (off === 3.05 ? 1.1 : 0.45), vV0 + off, vZ)
          return (
            <line
              key={off}
              x1={a[0]}
              y1={a[1]}
              x2={b[0]}
              y2={b[1]}
              stroke="#94a3b8"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
          )
        })}
        <circle cx={checkBadge[0]} cy={checkBadge[1]} r="4.8" fill="#15803d" />
        <path
          d={`M ${checkBadge[0] - 2.2} ${checkBadge[1]} l 1.5 1.5 l 3 -3`}
          fill="none"
          stroke="#ffffff"
          strokeWidth="1.25"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>

      <g className="problem-bit" style={{ transitionDelay: '85ms' }}>
        <polygon points={forgedShadow} fill="rgba(11, 18, 32, 0.18)" stroke="rgba(11, 18, 32, 0.18)" strokeWidth="7" strokeLinejoin="round" />
        <polygon points={forgedSlip} fill="#fffafa" stroke="#dc2626" strokeWidth="8.4" strokeLinejoin="round" />
        <polygon points={forgedSlip} fill="#fffafa" stroke="#fffafa" strokeWidth="6.2" strokeLinejoin="round" />
        <polygon points={topBand} fill="#fee2e2" stroke="#fee2e2" strokeWidth="3.5" strokeLinejoin="round" />
        <polygon
          points={editedBox}
          fill="#fef2f2"
          stroke="#dc2626"
          strokeWidth="1"
          strokeDasharray="3 2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <g transform={`matrix(0.866, 0.48, -0.866, 0.48, ${nomAnchor[0]}, ${nomAnchor[1]})`}>
          <text
            x="0"
            y="0"
            textAnchor="middle"
            dominantBaseline="central"
            fill="#b91c1c"
            fontFamily="var(--font-head)"
            fontSize="6.7"
            fontWeight="700"
          >
            Rp 350.000
          </text>
        </g>
        {[2.4, 2.85].map((off) => {
          const a = sIso(SLAB_CX, cy, fU0 + 0.35, fV0 + off, fZ)
          const b = sIso(SLAB_CX, cy, fU1 - (off === 2.85 ? 1.15 : 0.45), fV0 + off, fZ)
          return (
            <line
              key={off}
              x1={a[0]}
              y1={a[1]}
              x2={b[0]}
              y2={b[1]}
              stroke="#94a3b8"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
          )
        })}
        <line
          x1={perfA[0]}
          y1={perfA[1]}
          x2={perfB[0]}
          y2={perfB[1]}
          stroke="rgba(185, 28, 28, 0.3)"
          strokeWidth="0.9"
          strokeDasharray="2.5 2.5"
          strokeLinecap="round"
        />
        {[0.35, 0.55, 0.8, 1.05, 1.25, 1.55, 1.8].map((bu) => {
          const a = sIso(SLAB_CX, cy, fU0 + bu, fV1 - 0.95, fZ)
          const b = sIso(SLAB_CX, cy, fU0 + bu, fV1 - 0.4, fZ)
          return (
            <line
              key={bu}
              x1={a[0]}
              y1={a[1]}
              x2={b[0]}
              y2={b[1]}
              stroke="#0f172a"
              strokeOpacity="0.6"
              strokeLinecap="round"
              strokeWidth={bu === 0.8 || bu === 1.55 ? '1.8' : '1.05'}
            />
          )
        })}
        <circle cx={alertDot[0]} cy={alertDot[1]} r="5.2" fill="#b91c1c" />
        <text
          x={alertDot[0]}
          y={alertDot[1] + 2.7}
          textAnchor="middle"
          fill="#ffffff"
          fontFamily="var(--font-head)"
          fontSize="8.2"
          fontWeight="700"
        >
          !
        </text>
      </g>
    </g>
  )
}
