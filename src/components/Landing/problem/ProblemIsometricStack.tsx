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
}

export function ProblemIsometricStack({
  activeIdx,
  isCompact,
}: ProblemIsometricStackProps) {
  return (
    <div className="pointer-events-none relative mx-auto w-full max-w-[196px] select-none sm:max-w-[230px] lg:max-w-[560px]">
      <svg
        viewBox={isCompact ? '228 18 312 408' : '0 0 560 440'}
        role="img"
        aria-label="Diagram 3 lapis penyebab kebocoran kuota: Struk Masuk, Kuota Terpotong, dan Slot Hilang."
        className="block h-auto w-full select-none"
      >
        <defs>
          {/* Soft drop shadow for stacked diamond plates */}
          <filter
            id="ps-slab-shadow"
            x="-20%"
            y="-20%"
            width="145%"
            height="155%"
          >
            <feGaussianBlur in="SourceAlpha" stdDeviation="5" />
            <feOffset dx="2" dy="6" />
            <feComponentTransfer>
              <feFuncA type="linear" slope="0.14" />
            </feComponentTransfer>
            <feMerge>
              <feMergeNode />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          {/* Studio lighting gradients for each slab (active + idle) */}
          {PROBLEM_LAYERS.map((layer) => (
            <g key={`ps-grads-${layer.id}`}>
              <linearGradient
                id={`ps-top-on-${layer.id}`}
                x1="0%"
                y1="0%"
                x2="100%"
                y2="100%"
              >
                <stop offset="0%" stopColor={layer.slab.topActive[0]} />
                <stop offset="100%" stopColor={layer.slab.topActive[1]} />
              </linearGradient>
              <linearGradient
                id={`ps-top-off-${layer.id}`}
                x1="0%"
                y1="0%"
                x2="100%"
                y2="100%"
              >
                <stop offset="0%" stopColor={layer.slab.topIdle[0]} />
                <stop offset="100%" stopColor={layer.slab.topIdle[1]} />
              </linearGradient>
              <linearGradient
                id={`ps-left-on-${layer.id}`}
                x1="0%"
                y1="0%"
                x2="0%"
                y2="100%"
              >
                <stop offset="0%" stopColor={layer.slab.leftActive[0]} />
                <stop offset="100%" stopColor={layer.slab.leftActive[1]} />
              </linearGradient>
              <linearGradient
                id={`ps-right-on-${layer.id}`}
                x1="0%"
                y1="0%"
                x2="0%"
                y2="100%"
              >
                <stop offset="0%" stopColor={layer.slab.rightActive[0]} />
                <stop offset="100%" stopColor={layer.slab.rightActive[1]} />
              </linearGradient>
            </g>
          ))}
        </defs>

        {/* Desktop left label badges + fixed-length horizontal connector lines (aifordevs.org geometry) */}
        {!isCompact && (
          <g aria-hidden="true">
            {PROBLEM_LAYERS.map((layer, idx) => {
              const y = SLAB_YS[idx]
              const isActive = activeIdx === idx
              return (
                <g key={`leader-${layer.id}`}>
                  <rect
                    x="0"
                    y={y - 16}
                    width="144"
                    height="32"
                    fill={isActive ? '#0f172a' : 'transparent'}
                    className="transition-colors duration-300"
                  />
                  <rect
                    x="11"
                    y={y - 3}
                    width="6"
                    height="6"
                    fill={isActive ? layer.activeDot : 'rgba(15, 23, 42, 0.25)'}
                    className="transition-colors duration-300"
                  />
                  <text
                    x="25"
                    y={y}
                    dominantBaseline="central"
                    fontFamily="var(--font-head)"
                    fontSize="13.5"
                    fontWeight="500"
                    fill={isActive ? '#ffffff' : '#475569'}
                    className="transition-colors duration-300"
                  >
                    {layer.shortLabel}
                  </text>
                  <line
                    x1="144"
                    y1={y}
                    x2="264"
                    y2={y}
                    stroke={isActive ? '#0f172a' : 'rgba(15, 23, 42, 0.18)'}
                    strokeWidth={isActive ? '1.35' : '1'}
                    className="transition-colors duration-300"
                  />
                </g>
              )
            })}
          </g>
        )}

        {/* 3 Stacked Isometric Slabs — drawn bottom (03) to top (01) */}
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
            >
              <g className="problem-slab-move">
                {/* Cast shadow — pointerEvents none so it never steals clicks */}
                <polygon
                  pointerEvents="none"
                  points={diamondPts(
                    SLAB_CX,
                    cy + SLAB_THICK + 6,
                    SLAB_RX - 3,
                    SLAB_RY - 2,
                  )}
                  fill="rgba(15, 23, 42, 0.1)"
                  filter="url(#ps-slab-shadow)"
                />

                {/* Left extruded rim */}
                <polygon
                  points={`${SLAB_CX - SLAB_RX},${cy} ${SLAB_CX},${cy + SLAB_RY} ${SLAB_CX},${cy + SLAB_RY + SLAB_THICK} ${SLAB_CX - SLAB_RX},${cy + SLAB_THICK}`}
                  fill={
                    isActive
                      ? `url(#ps-left-on-${layer.id})`
                      : layer.slab.leftIdle
                  }
                />
                {/* Right extruded rim */}
                <polygon
                  points={`${SLAB_CX},${cy + SLAB_RY} ${SLAB_CX + SLAB_RX},${cy} ${SLAB_CX + SLAB_RX},${cy + SLAB_THICK} ${SLAB_CX},${cy + SLAB_RY + SLAB_THICK}`}
                  fill={
                    isActive
                      ? `url(#ps-right-on-${layer.id})`
                      : layer.slab.rightIdle
                  }
                />
                {/* Top diamond plate with specular rim highlight */}
                <polygon
                  points={diamondPts(SLAB_CX, cy, SLAB_RX, SLAB_RY)}
                  fill={
                    isActive
                      ? `url(#ps-top-on-${layer.id})`
                      : `url(#ps-top-off-${layer.id})`
                  }
                  stroke={
                    isActive
                      ? 'rgba(255, 255, 255, 0.78)'
                      : 'rgba(15, 23, 42, 0.08)'
                  }
                  strokeWidth={isActive ? '1.3' : '0.8'}
                />
                {/* Specular ridge along front-lower edges of diamond plate */}
                <polyline
                  pointerEvents="none"
                  points={`${SLAB_CX - SLAB_RX},${cy} ${SLAB_CX},${cy + SLAB_RY} ${SLAB_CX + SLAB_RX},${cy}`}
                  fill="none"
                  stroke="rgba(255, 255, 255, 0.55)"
                  strokeWidth="1"
                />

                {/* Detailed domain-authentic physical illustrations */}
                <g aria-hidden="true" pointerEvents="none">
                  {/* LAYER 01: Smartphone Chat + Detailed Serrated Thermal Paper Receipts */}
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
                            <polygon points={bubble1} fill="#38bdf8" fillOpacity="0.85" />
                            <polygon points={bubble2} fill="#f87171" fillOpacity="0.9" />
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
                          sIso(SLAB_CX, cy, u0 + 0.16, v0 + 0.16, 0),
                          sIso(SLAB_CX, cy, u1 + 0.16, v0 + 0.16, 0),
                          sIso(SLAB_CX, cy, u1 + 0.16, v1 + 0.16, 0),
                          sIso(SLAB_CX, cy, u0 + 0.16, v1 + 0.16, 0),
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
                          <g
                            className="problem-bit"
                            style={{ transitionDelay: '45ms' }}
                          >
                            <polygon points={sh} fill="rgba(11, 18, 32, 0.15)" />
                            <polygon
                              points={serratedReceiptPts(SLAB_CX, cy, u0, u1, v0, v1, z, 6)}
                              fill="#ffffff"
                              stroke="rgba(15, 23, 42, 0.2)"
                              strokeWidth="0.9"
                            />
                            <polygon points={hdr} fill="#e0f2fe" />
                            <g transform={`matrix(0.866, 0.48, -0.866, 0.48, ${textAnchor[0]}, ${textAnchor[1]})`}>
                              <text
                                x="0"
                                y="0"
                                textAnchor="middle"
                                dominantBaseline="central"
                                fill="#0f172a"
                                fontFamily="var(--font-code)"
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
                                  strokeWidth="1.3"
                                  strokeLinecap="round"
                                />
                              )
                            })}
                            <circle cx={checkBadge[0]} cy={checkBadge[1]} r="5" fill="#16a34a" />
                            <path
                              d={`M ${checkBadge[0] - 2.3} ${checkBadge[1]} l 1.6 1.6 l 3.1 -3.1`}
                              fill="none"
                              stroke="#ffffff"
                              strokeWidth="1.3"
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
                          sIso(SLAB_CX, cy, u0 + 0.24, v0 + 0.24, 0),
                          sIso(SLAB_CX, cy, u1 + 0.24, v0 + 0.24, 0),
                          sIso(SLAB_CX, cy, u1 + 0.24, v1 + 0.24, 0),
                          sIso(SLAB_CX, cy, u0 + 0.24, v1 + 0.24, 0),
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
                          <g
                            className="problem-bit"
                            style={{ transitionDelay: '95ms' }}
                          >
                            <polygon points={sh} fill="rgba(11, 18, 32, 0.2)" />
                            <polygon
                              points={serratedReceiptPts(SLAB_CX, cy, u0, u1, v0, v1, z, 7)}
                              fill="#fffafa"
                              stroke="#dc2626"
                              strokeWidth="1.25"
                            />
                            <polygon points={topBand} fill="#fee2e2" />
                            <polygon
                              points={editedBox}
                              fill="#fef2f2"
                              stroke="#dc2626"
                              strokeWidth="1"
                              strokeDasharray="3 2"
                            />
                            <g transform={`matrix(0.866, 0.48, -0.866, 0.48, ${nomAnchor[0]}, ${nomAnchor[1]})`}>
                              <text
                                x="0"
                                y="0"
                                textAnchor="middle"
                                dominantBaseline="central"
                                fill="#b91c1c"
                                fontFamily="var(--font-code)"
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
                                  strokeWidth="1.3"
                                  strokeLinecap="round"
                                />
                              )
                            })}
                            <line
                              x1={perfA[0]}
                              y1={perfA[1]}
                              x2={perfB[0]}
                              y2={perfB[1]}
                              stroke="rgba(185, 28, 28, 0.35)"
                              strokeWidth="1"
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
                                  strokeOpacity="0.65"
                                  strokeWidth={bu === 0.8 || bu === 1.55 ? '1.9' : '1.1'}
                                />
                              )
                            })}
                            <circle cx={alertDot[0]} cy={alertDot[1]} r="5.5" fill="#dc2626" />
                            <text
                              x={alertDot[0]}
                              y={alertDot[1] + 2.8}
                              textAnchor="middle"
                              fill="#ffffff"
                              fontFamily="var(--font-code)"
                              fontSize="8.5"
                              fontWeight="700"
                            >
                              !
                            </text>
                          </g>
                        )
                      })()}
                    </g>
                  )}

                  {/* LAYER 02: Kitchen Prep Tray + Detailed Kraft Bento/Meal Boxes + Quota Cut Band */}
                  {idx === 1 && (
                    <g>
                      {(() => {
                        const board = boxFaces(SLAB_CX, cy, -3.85, 3.65, -3.2, 3.3, 0, 0.14)
                        return (
                          <g className="problem-bit">
                            <polygon points={board.left} fill="#78350f" fillOpacity="0.35" />
                            <polygon points={board.right} fill="#451a03" fillOpacity="0.4" />
                            <polygon
                              points={board.top}
                              fill="rgba(255, 251, 235, 0.42)"
                              stroke="rgba(120, 53, 15, 0.25)"
                              strokeWidth="0.9"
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
                        strokeWidth="1.8"
                        strokeDasharray="4 3"
                      />

                      {[
                        { u: -3.35, v: -2.65, leaked: true, cooked: true, delay: 0 },
                        { u: -1.45, v: -2.65, leaked: true, cooked: false, delay: 35 },
                        { u: -3.35, v: 0.35, leaked: true, cooked: false, delay: 70 },
                        { u: -1.45, v: 0.35, leaked: true, cooked: true, delay: 105 },
                        { u: 1.3, v: -2.55, leaked: false, cooked: true, delay: 140 },
                        { u: 1.3, v: 0.45, leaked: false, cooked: false, delay: 175 },
                      ].map((box, bIdx) => {
                        const w = 1.5
                        const d = 2.15
                        const base = boxFaces(SLAB_CX, cy, box.u, box.u + w, box.v, box.v + d, 0.14, 0.88)
                        const lid = boxFaces(
                          SLAB_CX,
                          cy,
                          box.u - 0.08,
                          box.u + w + 0.08,
                          box.v - 0.08,
                          box.v + d + 0.08,
                          0.88,
                          1.16,
                        )
                        const tab = pts([
                          sIso(SLAB_CX, cy, box.u + 0.45, box.v + d + 0.08, 0.9),
                          sIso(SLAB_CX, cy, box.u + 1.05, box.v + d + 0.08, 0.9),
                          sIso(SLAB_CX, cy, box.u + 0.95, box.v + d + 0.08, 0.6),
                          sIso(SLAB_CX, cy, box.u + 0.55, box.v + d + 0.08, 0.6),
                        ])
                        const sticker = pts([
                          sIso(SLAB_CX, cy, box.u + 0.28, box.v + 0.35, 1.17),
                          sIso(SLAB_CX, cy, box.u + 1.22, box.v + 0.35, 1.17),
                          sIso(SLAB_CX, cy, box.u + 1.22, box.v + 1.8, 1.17),
                          sIso(SLAB_CX, cy, box.u + 0.28, box.v + 1.8, 1.17),
                        ])
                        const sLineA = sIso(SLAB_CX, cy, box.u + 0.48, box.v + 0.85, 1.18)
                        const sLineB = sIso(SLAB_CX, cy, box.u + 1.02, box.v + 0.85, 1.18)
                        const sLine2A = sIso(SLAB_CX, cy, box.u + 0.48, box.v + 1.32, 1.18)
                        const sLine2B = sIso(SLAB_CX, cy, box.u + 0.92, box.v + 1.32, 1.18)
                        const steamOrigin = sIso(SLAB_CX, cy, box.u + 0.75, box.v + 1.0, 1.35)
                        return (
                          <g
                            key={bIdx}
                            className="problem-bit"
                            style={{ transitionDelay: `${box.delay}ms` }}
                          >
                            <polygon points={base.left} fill={box.leaked ? '#b91c1c' : '#d6b48c'} />
                            <polygon points={base.right} fill={box.leaked ? '#7f1d1d' : '#b89268'} />
                            <polygon points={lid.left} fill={box.leaked ? '#dc2626' : '#e6caa5'} />
                            <polygon points={lid.right} fill={box.leaked ? '#991b1b' : '#c9a67d'} />
                            <polygon
                              points={lid.top}
                              fill={box.leaked ? '#ef4444' : '#f5e4cb'}
                              stroke={box.leaked ? 'rgba(254,226,226,0.45)' : 'rgba(120,53,15,0.22)'}
                              strokeWidth="0.75"
                            />
                            <polygon points={tab} fill={box.leaked ? '#991b1b' : '#b89268'} />
                            <polygon points={sticker} fill={box.leaked ? '#fff1f2' : '#ffffff'} />
                            <line
                              x1={sLineA[0]}
                              y1={sLineA[1]}
                              x2={sLineB[0]}
                              y2={sLineB[1]}
                              stroke={box.leaked ? '#dc2626' : '#15803d'}
                              strokeWidth="2"
                              strokeLinecap="round"
                            />
                            <line
                              x1={sLine2A[0]}
                              y1={sLine2A[1]}
                              x2={sLine2B[0]}
                              y2={sLine2B[1]}
                              stroke="#64748b"
                              strokeWidth="1.2"
                              strokeLinecap="round"
                            />
                            {box.cooked && (
                              <path
                                d={`M ${steamOrigin[0]} ${steamOrigin[1]} q -3 -5 0 -10 M ${steamOrigin[0] + 5} ${steamOrigin[1] + 2} q 3 -4 0 -8`}
                                fill="none"
                                stroke={box.leaked ? 'rgba(127, 29, 29, 0.45)' : 'rgba(255, 255, 255, 0.7)'}
                                strokeWidth="1.2"
                                strokeLinecap="round"
                              />
                            )}
                          </g>
                        )
                      })}
                    </g>
                  )}

                  {/* LAYER 03: Detailed 2-Tier Kitchen Storage Locker Rack + Red Stop Gate + Blocked Green Order */}
                  {idx === 2 && (
                    <g>
                      <g className="problem-bit">
                        {(() => {
                          const deck = boxFaces(SLAB_CX, cy, -3.65, 2.15, -3.15, 2.45, 0, 0.24)
                          const backPanel = boxFaces(SLAB_CX, cy, -3.65, 2.15, -3.15, -2.85, 0.24, 1.85)
                          const leftPanel = boxFaces(SLAB_CX, cy, -3.65, -3.35, -3.15, 2.45, 0.24, 1.85)
                          const postBackR = boxFaces(SLAB_CX, cy, 1.88, 2.15, -3.15, -2.85, 0.24, 1.95)
                          const postFrontL = boxFaces(SLAB_CX, cy, -3.65, -3.35, 2.15, 2.45, 0.24, 1.95)
                          return (
                            <>
                              <polygon points={deck.left} fill="#1e293b" />
                              <polygon points={deck.right} fill="#090f1a" />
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
                          const x1 = sIso(SLAB_CX, cy, uPos + 0.25, -2.2, 1.34)
                          const x2 = sIso(SLAB_CX, cy, uPos + 1.0, -1.05, 1.34)
                          const x3 = sIso(SLAB_CX, cy, uPos + 1.0, -2.2, 1.34)
                          const x4 = sIso(SLAB_CX, cy, uPos + 0.25, -1.05, 1.34)
                          return (
                            <g key={`rack-back-${cIdx}`}>
                              <polygon points={pkg.left} fill="#0f172a" />
                              <polygon points={pkg.right} fill="#020617" />
                              <polygon
                                points={pkg.top}
                                fill="#1e293b"
                                stroke="#ef4444"
                                strokeWidth="0.9"
                              />
                              <line x1={x1[0]} y1={x1[1]} x2={x2[0]} y2={x2[1]} stroke="#ef4444" strokeWidth="1.4" />
                              <line x1={x3[0]} y1={x3[1]} x2={x4[0]} y2={x4[1]} stroke="#ef4444" strokeWidth="1.4" />
                            </g>
                          )
                        })}

                        {(() => {
                          const div = boxFaces(SLAB_CX, cy, -3.35, 2.15, -0.5, -0.22, 0.24, 1.55)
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
                          const x1 = sIso(SLAB_CX, cy, slot.u + 0.25, 0.35, 1.34)
                          const x2 = sIso(SLAB_CX, cy, slot.u + 1.0, 1.55, 1.34)
                          const x3 = sIso(SLAB_CX, cy, slot.u + 1.0, 0.35, 1.34)
                          const x4 = sIso(SLAB_CX, cy, slot.u + 0.25, 1.55, 1.34)
                          const ribbon = pts([
                            sIso(SLAB_CX, cy, slot.u + 0.42, 0.08, 1.2),
                            sIso(SLAB_CX, cy, slot.u + 0.82, 0.08, 1.2),
                            sIso(SLAB_CX, cy, slot.u + 0.82, 1.88, 1.2),
                            sIso(SLAB_CX, cy, slot.u + 0.42, 1.88, 1.2),
                          ])
                          return (
                            <g key={`rack-front-${cIdx}`}>
                              <polygon points={pkg.left} fill={slot.fake ? '#0f172a' : '#d6b48c'} />
                              <polygon points={pkg.right} fill={slot.fake ? '#020617' : '#b89268'} />
                              <polygon
                                points={pkg.top}
                                fill={slot.fake ? '#1e293b' : '#f5e4cb'}
                                stroke={slot.fake ? '#ef4444' : 'rgba(15,23,42,0.18)'}
                                strokeWidth={slot.fake ? '0.9' : '0.7'}
                              />
                              {slot.fake ? (
                                <>
                                  <line x1={x1[0]} y1={x1[1]} x2={x2[0]} y2={x2[1]} stroke="#ef4444" strokeWidth="1.4" />
                                  <line x1={x3[0]} y1={x3[1]} x2={x4[0]} y2={x4[1]} stroke="#ef4444" strokeWidth="1.4" />
                                </>
                              ) : (
                                <polygon points={ribbon} fill="#16a34a" fillOpacity="0.85" />
                              )}
                            </g>
                          )
                        })}

                        {(() => {
                          const frontLip = boxFaces(SLAB_CX, cy, -3.35, 2.15, 2.25, 2.45, 0.24, 0.52)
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
                        const outsideLid = boxFaces(SLAB_CX, cy, 2.74, 4.11, 0.19, 1.91, 1.05, 1.26)
                        const ribbon = pts([
                          sIso(SLAB_CX, cy, 3.22, 0.19, 1.28),
                          sIso(SLAB_CX, cy, 3.62, 0.19, 1.28),
                          sIso(SLAB_CX, cy, 3.62, 1.91, 1.28),
                          sIso(SLAB_CX, cy, 3.22, 1.91, 1.28),
                        ])
                        const barA = sIso(SLAB_CX, cy, 2.45, 0.05, 0.72)
                        const barB = sIso(SLAB_CX, cy, 2.45, 2.05, 0.72)
                        const postA = sIso(SLAB_CX, cy, 2.45, 0.05, 0)
                        const postB = sIso(SLAB_CX, cy, 2.45, 2.05, 0)
                        return (
                          <g
                            className="problem-bit"
                            style={{ transitionDelay: '110ms' }}
                          >
                            <line x1={postA[0]} y1={postA[1]} x2={barA[0]} y2={barA[1]} stroke="#ffffff" strokeWidth="2" />
                            <line x1={postB[0]} y1={postB[1]} x2={barB[0]} y2={barB[1]} stroke="#ffffff" strokeWidth="2" />
                            <line x1={barA[0]} y1={barA[1]} x2={barB[0]} y2={barB[1]} stroke="#ffffff" strokeWidth="3.5" strokeLinecap="round" />
                            <line x1={barA[0]} y1={barA[1]} x2={barB[0]} y2={barB[1]} stroke="#dc2626" strokeWidth="2" strokeDasharray="5 4" />
                            <polygon points={outside.left} fill="#22c55e" />
                            <polygon points={outside.right} fill="#15803d" />
                            <polygon points={outsideLid.left} fill="#4ade80" />
                            <polygon points={outsideLid.right} fill="#16a34a" />
                            <polygon
                              points={outsideLid.top}
                              fill="#dcfce7"
                              stroke="#15803d"
                              strokeWidth="0.9"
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
