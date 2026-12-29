import {
  boxFaces,
  diamondPts,
  PROBLEM_LAYERS,
  pts,
  serratedReceiptPts,
  sIso,
  SLAB_CX,
  SLAB_RX,
  SLAB_RY,
  SLAB_THICK,
  SLAB_YS,
} from './problemData'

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
              style={{ cursor: !isCompact && onSelectLayer ? 'pointer' : undefined }}
            >
              <g className="problem-slab-move">
                {/* Crisp flat architectural cast shadow (no muddy gaussian blur) */}
                <polygon
                  pointerEvents="none"
                  points={diamondPts(
                    SLAB_CX + 4,
                    cy + SLAB_THICK + 9,
                    SLAB_RX - 2,
                    SLAB_RY - 2,
                  )}
                  fill="rgba(15, 23, 42, 0.08)"
                />

                {/* Left extruded plate rim */}
                <polygon
                  points={`${SLAB_CX - SLAB_RX},${cy} ${SLAB_CX},${cy + SLAB_RY} ${SLAB_CX},${cy + SLAB_RY + SLAB_THICK} ${SLAB_CX - SLAB_RX},${cy + SLAB_THICK}`}
                  fill={isActive ? layer.slab.leftActive[0] : layer.slab.leftIdle}
                />
                {/* Right extruded plate rim */}
                <polygon
                  points={`${SLAB_CX},${cy + SLAB_RY} ${SLAB_CX + SLAB_RX},${cy} ${SLAB_CX + SLAB_RX},${cy + SLAB_THICK} ${SLAB_CX},${cy + SLAB_RY + SLAB_THICK}`}
                  fill={isActive ? layer.slab.rightActive[0] : layer.slab.rightIdle}
                />
                {/* Top matte diamond plate */}
                <polygon
                  points={diamondPts(SLAB_CX, cy, SLAB_RX, SLAB_RY)}
                  fill={isActive ? layer.slab.topActive[0] : layer.slab.topIdle[0]}
                  stroke={
                    isActive
                      ? 'rgba(255, 255, 255, 0.72)'
                      : 'rgba(15, 23, 42, 0.1)'
                  }
                  strokeWidth={isActive ? '1.1' : '0.8'}
                />
                {/* Subtle precision specular rim on front diamond edges */}
                <polyline
                  pointerEvents="none"
                  points={`${SLAB_CX - SLAB_RX},${cy} ${SLAB_CX},${cy + SLAB_RY} ${SLAB_CX + SLAB_RX},${cy}`}
                  fill="none"
                  stroke="rgba(255, 255, 255, 0.55)"
                  strokeWidth="0.9"
                />

                {/* Rich domain-authentic physical illustrations (crisp matte architectural polish) */}
                <g aria-hidden="true" pointerEvents="none">
                  {/* LAYER 01: Smartphone Chat + Serrated Thermal Paper Receipts */}
                  {idx === 0 && (
                    <g>
                      {(() => {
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
                        return (
                          <g className="problem-bit">
                            <polygon points={phone.left} fill="#1e293b" />
                            <polygon points={phone.right} fill="#0b1220" />
                            <polygon points={phone.top} fill="#334155" />
                            <polygon points={screen} fill="#0f172a" />
                            <polygon points={chatBar} fill="#15803d" />
                            <polygon points={bubble1} fill="#38bdf8" fillOpacity="0.88" />
                            <polygon points={bubble2} fill="#ef4444" fillOpacity="0.92" />
                          </g>
                        )
                      })()}

                      {/* Valid thermal receipt #1 */}
                      {(() => {
                        const u0 = 0.2
                        const u1 = 3.1
                        const v0 = -3.3
                        const v1 = 1.2
                        const z = 0.28
                        const sh = pts([
                          sIso(SLAB_CX, cy, u0 + 0.14, v0 + 0.14, 0),
                          sIso(SLAB_CX, cy, u1 + 0.14, v0 + 0.14, 0),
                          sIso(SLAB_CX, cy, u1 + 0.14, v1 + 0.14, 0),
                          sIso(SLAB_CX, cy, u0 + 0.14, v1 + 0.14, 0),
                        ])
                        const hdr = pts([
                          sIso(SLAB_CX, cy, u0 + 0.25, v0 + 0.4, z),
                          sIso(SLAB_CX, cy, u1 - 0.25, v0 + 0.4, z),
                          sIso(SLAB_CX, cy, u1 - 0.25, v0 + 0.9, z),
                          sIso(SLAB_CX, cy, u0 + 0.25, v0 + 0.9, z),
                        ])
                        const textAnchor = sIso(SLAB_CX, cy, (u0 + u1) / 2, v0 + 1.62, z)
                        const checkBadge = sIso(SLAB_CX, cy, u1 - 0.65, v1 - 0.65, z)
                        return (
                          <g className="problem-bit" style={{ transitionDelay: '40ms' }}>
                            <polygon points={sh} fill="rgba(11, 18, 32, 0.14)" />
                            <polygon
                              points={serratedReceiptPts(SLAB_CX, cy, u0, u1, v0, v1, z, 6)}
                              fill="#ffffff"
                              stroke="rgba(15, 23, 42, 0.16)"
                              strokeWidth="0.8"
                            />
                            <polygon points={hdr} fill="#e0f2fe" />
                            <g transform={`matrix(0.866, 0.48, -0.866, 0.48, ${textAnchor[0]}, ${textAnchor[1]})`}>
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
                              const a = sIso(SLAB_CX, cy, u0 + 0.35, v0 + off, z)
                              const b = sIso(SLAB_CX, cy, u1 - (off === 3.05 ? 1.1 : 0.45), v0 + off, z)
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
                        )
                      })()}

                      {/* Forged transfer receipt #2 */}
                      {(() => {
                        const u0 = -1.65
                        const u1 = 1.55
                        const v0 = -0.85
                        const v1 = 3.55
                        const z = 0.65
                        const sh = pts([
                          sIso(SLAB_CX, cy, u0 + 0.22, v0 + 0.22, 0),
                          sIso(SLAB_CX, cy, u1 + 0.22, v0 + 0.22, 0),
                          sIso(SLAB_CX, cy, u1 + 0.22, v1 + 0.22, 0),
                          sIso(SLAB_CX, cy, u0 + 0.22, v1 + 0.22, 0),
                        ])
                        const topBand = pts([
                          sIso(SLAB_CX, cy, u0 + 0.22, v0 + 0.35, z),
                          sIso(SLAB_CX, cy, u1 - 0.22, v0 + 0.35, z),
                          sIso(SLAB_CX, cy, u1 - 0.22, v0 + 0.9, z),
                          sIso(SLAB_CX, cy, u0 + 0.22, v0 + 0.9, z),
                        ])
                        const editedBox = pts([
                          sIso(SLAB_CX, cy, u0 + 0.25, v0 + 1.15, z),
                          sIso(SLAB_CX, cy, u1 - 0.25, v0 + 1.15, z),
                          sIso(SLAB_CX, cy, u1 - 0.25, v0 + 2.05, z),
                          sIso(SLAB_CX, cy, u0 + 0.25, v0 + 2.05, z),
                        ])
                        const nomAnchor = sIso(SLAB_CX, cy, (u0 + u1) / 2, v0 + 1.62, z)
                        const perfA = sIso(SLAB_CX, cy, u0 + 0.2, v1 - 1.25, z)
                        const perfB = sIso(SLAB_CX, cy, u1 - 0.2, v1 - 1.25, z)
                        const alertDot = sIso(SLAB_CX, cy, u1 - 0.55, v1 - 0.65, z)
                        return (
                          <g className="problem-bit" style={{ transitionDelay: '85ms' }}>
                            <polygon points={sh} fill="rgba(11, 18, 32, 0.18)" />
                            <polygon
                              points={serratedReceiptPts(SLAB_CX, cy, u0, u1, v0, v1, z, 7)}
                              fill="#fffafa"
                              stroke="#dc2626"
                              strokeWidth="1.15"
                            />
                            <polygon points={topBand} fill="#fee2e2" />
                            <polygon
                              points={editedBox}
                              fill="#fef2f2"
                              stroke="#dc2626"
                              strokeWidth="0.95"
                              strokeDasharray="3 2"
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
                              const a = sIso(SLAB_CX, cy, u0 + 0.35, v0 + off, z)
                              const b = sIso(SLAB_CX, cy, u1 - (off === 2.85 ? 1.15 : 0.45), v0 + off, z)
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
                            />
                            {[0.35, 0.55, 0.8, 1.05, 1.25, 1.55, 1.8].map((bu) => {
                              const a = sIso(SLAB_CX, cy, u0 + bu, v1 - 0.95, z)
                              const b = sIso(SLAB_CX, cy, u0 + bu, v1 - 0.4, z)
                              return (
                                <line
                                  key={bu}
                                  x1={a[0]}
                                  y1={a[1]}
                                  x2={b[0]}
                                  y2={b[1]}
                                  stroke="#0f172a"
                                  strokeOpacity="0.6"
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
                        )
                      })()}
                    </g>
                  )}

                  {/* LAYER 02: Kitchen Prep Tray + Refined Matte Kraft & Crimson Meal Boxes + Quota Cut Line */}
                  {idx === 1 && (
                    <g>
                      {(() => {
                        const board = boxFaces(SLAB_CX, cy, -3.85, 3.65, -3.2, 3.3, 0, 0.14)
                        return (
                          <g className="problem-bit">
                            <polygon points={board.left} fill="rgba(15, 23, 42, 0.16)" />
                            <polygon points={board.right} fill="rgba(15, 23, 42, 0.24)" />
                            <polygon
                              points={board.top}
                              fill="rgba(255, 255, 255, 0.52)"
                              stroke="rgba(15, 23, 42, 0.12)"
                              strokeWidth="0.8"
                            />
                          </g>
                        )
                      })()}

                      <line
                        x1={sIso(SLAB_CX, cy, 0.45, -3.4, 0.18)[0]}
                        y1={sIso(SLAB_CX, cy, 0.45, -3.4, 0.18)[1]}
                        x2={sIso(SLAB_CX, cy, 0.45, 3.5, 0.18)[0]}
                        y2={sIso(SLAB_CX, cy, 0.45, 3.5, 0.18)[1]}
                        stroke="#b91c1c"
                        strokeWidth="1.6"
                        strokeDasharray="4 3"
                      />

                      {[
                        { u: -3.35, v: -2.65, leaked: true, delay: 0 },
                        { u: -1.45, v: -2.65, leaked: true, delay: 30 },
                        { u: -3.35, v: 0.35, leaked: true, delay: 60 },
                        { u: -1.45, v: 0.35, leaked: true, delay: 90 },
                        { u: 1.3, v: -2.55, leaked: false, delay: 120 },
                        { u: 1.3, v: 0.45, leaked: false, delay: 150 },
                      ].map((box, bIdx) => {
                        const w = 1.5
                        const d = 2.15
                        const base = boxFaces(SLAB_CX, cy, box.u, box.u + w, box.v, box.v + d, 0.14, 0.88)
                        const lid = boxFaces(
                          SLAB_CX,
                          cy,
                          box.u - 0.06,
                          box.u + w + 0.06,
                          box.v - 0.06,
                          box.v + d + 0.06,
                          0.88,
                          1.14,
                        )
                        const sticker = pts([
                          sIso(SLAB_CX, cy, box.u + 0.28, box.v + 0.35, 1.15),
                          sIso(SLAB_CX, cy, box.u + 1.22, box.v + 0.35, 1.15),
                          sIso(SLAB_CX, cy, box.u + 1.22, box.v + 1.8, 1.15),
                          sIso(SLAB_CX, cy, box.u + 0.28, box.v + 1.8, 1.15),
                        ])
                        const sLineA = sIso(SLAB_CX, cy, box.u + 0.48, box.v + 0.85, 1.16)
                        const sLineB = sIso(SLAB_CX, cy, box.u + 1.02, box.v + 0.85, 1.16)
                        const sLine2A = sIso(SLAB_CX, cy, box.u + 0.48, box.v + 1.32, 1.16)
                        const sLine2B = sIso(SLAB_CX, cy, box.u + 0.92, box.v + 1.32, 1.16)
                        return (
                          <g
                            key={bIdx}
                            className="problem-bit"
                            style={{ transitionDelay: `${box.delay}ms` }}
                          >
                            <polygon points={base.left} fill={box.leaked ? '#b91c1c' : '#d6b896'} />
                            <polygon points={base.right} fill={box.leaked ? '#7f1d1d' : '#b89772'} />
                            <polygon points={lid.left} fill={box.leaked ? '#dc2626' : '#e5ccb0'} />
                            <polygon points={lid.right} fill={box.leaked ? '#991b1b' : '#c8a986'} />
                            <polygon
                              points={lid.top}
                              fill={box.leaked ? '#ef4444' : '#f5e7d6'}
                              stroke={box.leaked ? 'rgba(255,255,255,0.28)' : 'rgba(15,23,42,0.12)'}
                              strokeWidth="0.7"
                            />
                            <polygon points={sticker} fill={box.leaked ? '#fff5f5' : '#ffffff'} />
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
                  )}

                  {/* LAYER 03: Crisp Architectural Storage Rack + Blocked Real Buyer Box */}
                  {idx === 2 && (
                    <g>
                      <g className="problem-bit">
                        {(() => {
                          const deck = boxFaces(SLAB_CX, cy, -3.65, 2.15, -3.15, 2.45, 0, 0.24)
                          const backPanel = boxFaces(SLAB_CX, cy, -3.65, 2.15, -3.15, -2.85, 0.24, 1.85)
                          const leftPanel = boxFaces(SLAB_CX, cy, -3.65, -3.35, -3.15, 2.45, 0.24, 1.85)
                          const postBackR = boxFaces(SLAB_CX, cy, 1.88, 2.15, -3.15, -2.85, 0.24, 1.92)
                          const postFrontL = boxFaces(SLAB_CX, cy, -3.65, -3.35, 2.15, 2.45, 0.24, 1.92)
                          return (
                            <>
                              <polygon points={deck.left} fill="#1e293b" />
                              <polygon points={deck.right} fill="#0b1220" />
                              <polygon points={deck.top} fill="#334155" />
                              <polygon points={backPanel.left} fill="#1e293b" />
                              <polygon points={backPanel.right} fill="#0f172a" />
                              <polygon points={backPanel.top} fill="#475569" />
                              <polygon points={leftPanel.left} fill="#334155" />
                              <polygon points={leftPanel.right} fill="#1e293b" />
                              <polygon points={leftPanel.top} fill="#64748b" />
                              <polygon points={postBackR.left} fill="#475569" />
                              <polygon points={postBackR.right} fill="#1e293b" />
                              <polygon points={postBackR.top} fill="#94a3b8" />
                              <polygon points={postFrontL.left} fill="#475569" />
                              <polygon points={postFrontL.right} fill="#1e293b" />
                              <polygon points={postFrontL.top} fill="#94a3b8" />
                            </>
                          )
                        })()}

                        {[-3.05, -1.25, 0.55].map((uPos, cIdx) => {
                          const pkg = boxFaces(SLAB_CX, cy, uPos, uPos + 1.25, -2.5, -0.75, 0.24, 1.32)
                          const x1 = sIso(SLAB_CX, cy, uPos + 0.28, -2.18, 1.34)
                          const x2 = sIso(SLAB_CX, cy, uPos + 0.97, -1.07, 1.34)
                          const x3 = sIso(SLAB_CX, cy, uPos + 0.97, -2.18, 1.34)
                          const x4 = sIso(SLAB_CX, cy, uPos + 0.28, -1.07, 1.34)
                          return (
                            <g key={`rack-back-${cIdx}`}>
                              <polygon points={pkg.left} fill="#0f172a" />
                              <polygon points={pkg.right} fill="#020617" />
                              <polygon
                                points={pkg.top}
                                fill="#1e293b"
                                stroke="#ef4444"
                                strokeWidth="0.85"
                              />
                              <line x1={x1[0]} y1={x1[1]} x2={x2[0]} y2={x2[1]} stroke="#ef4444" strokeWidth="1.35" strokeLinecap="round" />
                              <line x1={x3[0]} y1={x3[1]} x2={x4[0]} y2={x4[1]} stroke="#ef4444" strokeWidth="1.35" strokeLinecap="round" />
                            </g>
                          )
                        })}

                        {(() => {
                          const div = boxFaces(SLAB_CX, cy, -3.35, 2.15, -0.5, -0.22, 0.24, 1.52)
                          return (
                            <>
                              <polygon points={div.left} fill="#475569" />
                              <polygon points={div.right} fill="#1e293b" />
                              <polygon points={div.top} fill="#94a3b8" />
                            </>
                          )
                        })()}

                        {[
                          { u: -3.05, fake: true },
                          { u: -1.25, fake: false },
                          { u: 0.55, fake: false },
                        ].map((slot, cIdx) => {
                          const pkg = boxFaces(
                            SLAB_CX,
                            cy,
                            slot.u,
                            slot.u + 1.25,
                            0.08,
                            1.88,
                            0.24,
                            slot.fake ? 1.32 : 1.18,
                          )
                          const x1 = sIso(SLAB_CX, cy, slot.u + 0.28, 0.38, 1.34)
                          const x2 = sIso(SLAB_CX, cy, slot.u + 0.97, 1.52, 1.34)
                          const x3 = sIso(SLAB_CX, cy, slot.u + 0.97, 0.38, 1.34)
                          const x4 = sIso(SLAB_CX, cy, slot.u + 0.28, 1.52, 1.34)
                          const ribbon = pts([
                            sIso(SLAB_CX, cy, slot.u + 0.44, 0.08, 1.2),
                            sIso(SLAB_CX, cy, slot.u + 0.8, 0.08, 1.2),
                            sIso(SLAB_CX, cy, slot.u + 0.8, 1.88, 1.2),
                            sIso(SLAB_CX, cy, slot.u + 0.44, 1.88, 1.2),
                          ])
                          return (
                            <g key={`rack-front-${cIdx}`}>
                              <polygon points={pkg.left} fill={slot.fake ? '#0f172a' : '#d6b896'} />
                              <polygon points={pkg.right} fill={slot.fake ? '#020617' : '#b89772'} />
                              <polygon
                                points={pkg.top}
                                fill={slot.fake ? '#1e293b' : '#f5e7d6'}
                                stroke={slot.fake ? '#ef4444' : 'rgba(15,23,42,0.14)'}
                                strokeWidth={slot.fake ? '0.85' : '0.7'}
                              />
                              {slot.fake ? (
                                <>
                                  <line x1={x1[0]} y1={x1[1]} x2={x2[0]} y2={x2[1]} stroke="#ef4444" strokeWidth="1.35" strokeLinecap="round" />
                                  <line x1={x3[0]} y1={x3[1]} x2={x4[0]} y2={x4[1]} stroke="#ef4444" strokeWidth="1.35" strokeLinecap="round" />
                                </>
                              ) : (
                                <polygon points={ribbon} fill="#15803d" fillOpacity="0.88" />
                              )}
                            </g>
                          )
                        })}

                        {(() => {
                          const frontLip = boxFaces(SLAB_CX, cy, -3.35, 2.15, 2.25, 2.45, 0.24, 0.5)
                          return (
                            <>
                              <polygon points={frontLip.left} fill="#475569" />
                              <polygon points={frontLip.right} fill="#1e293b" />
                              <polygon points={frontLip.top} fill="#94a3b8" />
                            </>
                          )
                        })()}
                      </g>

                      {(() => {
                        const outside = boxFaces(SLAB_CX, cy, 2.8, 4.05, 0.25, 1.85, 0, 1.05)
                        const outsideLid = boxFaces(SLAB_CX, cy, 2.75, 4.1, 0.2, 1.9, 1.05, 1.24)
                        const ribbon = pts([
                          sIso(SLAB_CX, cy, 3.24, 0.2, 1.26),
                          sIso(SLAB_CX, cy, 3.6, 0.2, 1.26),
                          sIso(SLAB_CX, cy, 3.6, 1.9, 1.26),
                          sIso(SLAB_CX, cy, 3.24, 1.9, 1.26),
                        ])
                        const barA = sIso(SLAB_CX, cy, 2.45, 0.05, 0.72)
                        const barB = sIso(SLAB_CX, cy, 2.45, 2.05, 0.72)
                        const postA = sIso(SLAB_CX, cy, 2.45, 0.05, 0)
                        const postB = sIso(SLAB_CX, cy, 2.45, 2.05, 0)
                        return (
                          <g className="problem-bit" style={{ transitionDelay: '95ms' }}>
                            <line x1={postA[0]} y1={postA[1]} x2={barA[0]} y2={barA[1]} stroke="#ffffff" strokeWidth="1.8" />
                            <line x1={postB[0]} y1={postB[1]} x2={barB[0]} y2={barB[1]} stroke="#ffffff" strokeWidth="1.8" />
                            <line x1={barA[0]} y1={barA[1]} x2={barB[0]} y2={barB[1]} stroke="#ffffff" strokeWidth="3.2" strokeLinecap="round" />
                            <line x1={barA[0]} y1={barA[1]} x2={barB[0]} y2={barB[1]} stroke="#b91c1c" strokeWidth="1.8" strokeDasharray="5 4" />
                            <polygon points={outside.left} fill="#22c55e" />
                            <polygon points={outside.right} fill="#15803d" />
                            <polygon points={outsideLid.left} fill="#4ade80" />
                            <polygon points={outsideLid.right} fill="#16a34a" />
                            <polygon
                              points={outsideLid.top}
                              fill="#dcfce7"
                              stroke="#15803d"
                              strokeWidth="0.85"
                            />
                            <polygon points={ribbon} fill="#15803d" />
                          </g>
                        )
                      })()}
                    </g>
                  )}
                </g>
              </g>
            </g>
          )
        })}
      </svg>
    </div>
  )
}
