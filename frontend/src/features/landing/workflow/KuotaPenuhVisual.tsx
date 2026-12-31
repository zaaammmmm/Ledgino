// Visual #2: Tactile Paper & Stamp — Morning Order Ticket (PENUH) + Organic Transfer Curve + Evening Cardstock (GESER SORE)
export function KuotaPenuhVisual() {
  return (
    <figure
      aria-label="Ilustrasi tiket kloter pagi penuh 15 dari 15 box yang menggeser 5 box pesanan sah lewat kurva ke kartu kloter sore dengan stempel GESER SORE."
      className="border border-hairline bg-canvas p-3 sm:p-5"
    >
      <svg
        viewBox="0 0 460 280"
        className="block h-auto w-full select-none"
        role="img"
        aria-hidden="true"
      >
        <defs>
          <filter id="tp2-paper" x="-16%" y="-14%" width="136%" height="140%">
            <feDropShadow dx="0" dy="7" stdDeviation="7" floodColor="#0f172a" floodOpacity="0.1" />
          </filter>
          <filter id="tp2-tag" x="-20%" y="-20%" width="144%" height="150%">
            <feDropShadow dx="0" dy="5" stdDeviation="5" floodColor="#0369a1" floodOpacity="0.22" />
          </filter>
        </defs>

        {/* === LEFT: TACTILE MORNING ORDER TICKET (tilted -3deg) === */}
        <g transform="translate(24 58) rotate(-3)" filter="url(#tp2-paper)">
          <rect
            x="0"
            y="0"
            width="164"
            height="172"
            rx="6"
            fill="#ffffff"
            stroke="#cbd5e1"
            strokeWidth="1"
          />
          <line x1="14" y1="36" x2="150" y2="36" stroke="#e2e8f0" strokeWidth="1" strokeDasharray="3 3" />
          <text x="14" y="23" fill="#0f172a" fontFamily="var(--font-body)" fontSize="10" fontWeight="700">
            Kloter Pagi
          </text>
          <text x="150" y="23" textAnchor="end" fill="#0369a1" fontFamily="var(--font-body)" fontSize="9.5" fontWeight="700">
            15 / 15
          </text>

          {/* 3x5 tactile stamped order slots */}
          {Array.from({ length: 15 }).map((_, i) => {
            const col = i % 5
            const row = Math.floor(i / 5)
            return (
              <rect
                key={i}
                x={14 + col * 28}
                y={48 + row * 28}
                width="22"
                height="20"
                rx="3"
                fill="#0369a1"
                fillOpacity="0.88"
              />
            )
          })}

          {/* Solid Slate Stamp: PENUH */}
          <g transform="translate(114 148) rotate(-6)">
            <rect
              x="-34"
              y="-11"
              width="68"
              height="22"
              rx="3"
              fill="#0f172a"
            />
            <text
              x="0"
              y="3.5"
              textAnchor="middle"
              fill="#ffffff"
              fontFamily="var(--font-head)"
              fontSize="8.8"
              fontWeight="700"
              letterSpacing="0.1em"
            >
              PENUH
            </text>
          </g>
        </g>

        {/* === RIGHT: EVENING CARDSTOCK TICKET (tilted +3deg, deep slate night paper) === */}
        <g transform="translate(274 52) rotate(3)" filter="url(#tp2-paper)">
          <rect
            x="0"
            y="0"
            width="166"
            height="174"
            rx="6"
            fill="#0f172a"
          />
          <line x1="14" y1="36" x2="152" y2="36" stroke="#334155" strokeWidth="1" strokeDasharray="3 3" />
          <text x="14" y="23" fill="#ffffff" fontFamily="var(--font-body)" fontSize="10" fontWeight="700">
            Kloter Sore
          </text>
          <text x="152" y="23" textAnchor="end" fill="#7dd3fc" fontFamily="var(--font-body)" fontSize="9.5" fontWeight="700">
            5 / 12
          </text>

          {/* 3x4 slots: 12 recessed dark slots, first 5 illuminate sky blue when +5 box lands */}
          {Array.from({ length: 12 }).map((_, i) => {
            const col = i % 4
            const row = Math.floor(i / 4)
            const bx = 14 + col * 35.5
            const by = 48 + row * 28
            const isShifted = i < 5
            return (
              <g key={i}>
                <rect
                  x={bx}
                  y={by}
                  width="30"
                  height="20"
                  rx="3"
                  fill="#1e293b"
                  stroke="#334155"
                  strokeWidth="1"
                />
                {isShifted ? (
                  <rect
                    x={bx}
                    y={by}
                    width="30"
                    height="20"
                    rx="3"
                    fill="#38bdf8"
                    className="wf-v2-slot"
                    data-origin={`${bx + 15} ${by + 10}`}
                  />
                ) : null}
              </g>
            )
          })}

          {/* Solid Sky Stamp: GESER SORE */}
          <g className="wf-v2-stamp" transform="translate(84 148) rotate(-4)">
            <rect
              x="-52"
              y="-12"
              width="104"
              height="24"
              rx="3"
              fill="#38bdf8"
            />
            <text
              x="0"
              y="3.5"
              textAnchor="middle"
              fill="#0b1220"
              fontFamily="var(--font-head)"
              fontSize="8.8"
              fontWeight="700"
              letterSpacing="0.08em"
            >
              GESER SORE
            </text>
          </g>
        </g>

        {/* === ORGANIC CURVED INK TRANSFER PATH + FOLDED +5 BOX SLIP === */}
        <g>
          <path
            d="M 184 96 C 216 26, 252 26, 282 94"
            fill="none"
            stroke="#0369a1"
            strokeWidth="2"
            strokeDasharray="5 5"
            strokeLinecap="round"
            className="wf-v2-arc wf-v2-dash-flow"
          />
          <polygon points="276,91 286,90 283,100" fill="#0369a1" />

          {/* Tactile gliding order slip (+5 box) */}
          <g className="wf-v2-glider" filter="url(#tp2-tag)">
            <rect
              x="203"
              y="18"
              width="58"
              height="28"
              rx="5"
              fill="#0369a1"
            />
            <text
              x="232"
              y="35.5"
              textAnchor="middle"
              fill="#ffffff"
              fontFamily="var(--font-head)"
              fontSize="10"
              fontWeight="700"
            >
              +5 box
            </text>
          </g>
        </g>

        <text
          x="230"
          y="258"
          textAnchor="middle"
          fill="#475569"
          fontFamily="var(--font-body)"
          fontSize="9"
          fontWeight="500"
        >
          Draf pindah 5 box disiapkan untuk disetujui pemilik
        </text>
      </svg>
    </figure>
  )
}
