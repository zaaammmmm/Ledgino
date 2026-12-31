// Visual #1: Tactile Paper & Stamp — Fanned Valid Receipts (COCOK · SAH) + Quota Ticket vs Held Forged Slip (DITAHAN)
export function DefisitSemuVisual() {
  return (
    <figure
      aria-label="Ilustrasi tumpukan struk kertas kasir: 3 struk sah berstempel COCOK SAH masuk ke tiket kuota 17 dari 18 box, sementara 1 struk editan Rp 350.000 dipisahkan dengan stempel DITAHAN."
      className="border border-hairline bg-canvas p-3 sm:p-5"
    >
      <svg
        viewBox="0 0 460 280"
        className="block h-auto w-full select-none"
        role="img"
        aria-hidden="true"
      >
        <defs>
          <filter id="tp1-paper" x="-16%" y="-14%" width="136%" height="140%">
            <feDropShadow dx="0" dy="6" stdDeviation="6" floodColor="#0f172a" floodOpacity="0.09" />
          </filter>
          <filter id="tp1-paper-top" x="-18%" y="-16%" width="140%" height="144%">
            <feDropShadow dx="1" dy="10" stdDeviation="8" floodColor="#0f172a" floodOpacity="0.13" />
          </filter>
        </defs>

        {/* Subtle organic curved ink connectors from valid stack -> quota ticket & held slip */}
        <path
          d="M 196 106 C 232 96, 244 74, 276 74"
          fill="none"
          stroke="#15803d"
          strokeWidth="1.6"
          strokeLinecap="round"
          className="wf-v1-curve-ok"
        />
        <path
          d="M 210 198 C 236 204, 250 208, 276 204"
          fill="none"
          stroke="#b91c1c"
          strokeWidth="1.5"
          strokeDasharray="4 4"
          strokeLinecap="round"
          className="wf-v1-curve-risk"
        />

        {/* === LEFT: FANNED STACK OF 3 VALID THERMAL RECEIPTS === */}
        {/* Back receipt #3 (tilted -6deg) */}
        <g transform="translate(36 46) rotate(-6)" filter="url(#tp1-paper)">
          <path
            d="M 0 0 H 142 V 140 L 135 136 L 128 140 L 121 136 L 114 140 L 107 136 L 100 140 L 93 136 L 86 140 L 79 136 L 72 140 L 65 136 L 58 140 L 51 136 L 44 140 L 37 136 L 30 140 L 23 136 L 16 140 L 9 136 L 0 140 Z"
            fill="#f8fafc"
            stroke="#cbd5e1"
            strokeWidth="1"
          />
          <text x="14" y="24" fill="#64748b" fontFamily="var(--font-body)" fontSize="8.5" fontWeight="600">
            Mbak Nadia · 5 box
          </text>
          <text x="14" y="38" fill="#475569" fontFamily="var(--font-body)" fontSize="9" fontWeight="600">
            Rp 225.000
          </text>
        </g>

        {/* Middle receipt #2 (tilted -2deg) */}
        <g transform="translate(48 64) rotate(-2)" filter="url(#tp1-paper)">
          <path
            d="M 0 0 H 144 V 142 L 137 138 L 130 142 L 123 138 L 116 142 L 109 138 L 102 142 L 95 138 L 88 142 L 81 138 L 74 142 L 67 138 L 60 142 L 53 138 L 46 142 L 39 138 L 32 142 L 25 138 L 18 142 L 11 138 L 0 142 Z"
            fill="#ffffff"
            stroke="#cbd5e1"
            strokeWidth="1"
          />
          <text x="14" y="24" fill="#475569" fontFamily="var(--font-body)" fontSize="8.5" fontWeight="600">
            Pak Hendra · 6 box
          </text>
          <text x="14" y="38" fill="#0f172a" fontFamily="var(--font-body)" fontSize="9.5" fontWeight="600">
            Rp 270.000
          </text>
        </g>

        {/* Front valid receipt #1 (tilted +2deg, crisp white paper with serrated tear bottom) */}
        <g transform="translate(54 88) rotate(2)" filter="url(#tp1-paper-top)">
          <path
            d="M 0 0 H 146 V 144 L 139 140 L 132 144 L 125 140 L 118 144 L 111 140 L 104 144 L 97 140 L 90 144 L 83 140 L 76 144 L 69 140 L 62 144 L 55 140 L 48 144 L 41 140 L 34 144 L 27 140 L 20 144 L 13 140 L 6 144 L 0 140 Z"
            fill="#ffffff"
            stroke="#cbd5e1"
            strokeWidth="1"
          />
          <text x="14" y="22" fill="#475569" fontFamily="var(--font-body)" fontSize="8" fontWeight="600">
            STRUK TRANSFER · 07:59
          </text>
          <text x="14" y="42" fill="#0f172a" fontFamily="var(--font-body)" fontSize="11" fontWeight="600">
            Ibu Ratna · 6 box
          </text>
          <text x="14" y="62" fill="#0f172a" fontFamily="var(--font-head)" fontSize="16" fontWeight="700">
            Rp 270.000
          </text>
          <line x1="14" y1="74" x2="132" y2="74" stroke="#e2e8f0" strokeWidth="1" strokeDasharray="3 3" />
          <text x="14" y="90" fill="#475569" fontFamily="var(--font-body)" fontSize="8">
            Mutasi kredit cocok
          </text>

          {/* Solid Emerald Stamp: COCOK · SAH */}
          <g className="wf-v1-stamp-ok" transform="translate(76 112) rotate(-10)">
            <rect
              x="-48"
              y="-15"
              width="96"
              height="30"
              rx="4"
              fill="#15803d"
            />
            <rect
              x="-44"
              y="-11"
              width="88"
              height="22"
              rx="2"
              fill="none"
              stroke="#ffffff"
              strokeWidth="0.8"
              strokeOpacity="0.35"
            />
            <text
              x="0"
              y="3.5"
              textAnchor="middle"
              fill="#ffffff"
              fontFamily="var(--font-head)"
              fontSize="10"
              fontWeight="700"
              letterSpacing="0.08em"
            >
              COCOK · SAH
            </text>
          </g>
        </g>

        {/* === TOP-RIGHT: TACTILE KITCHEN QUOTA TICKET (17 / 18 BOX) === */}
        <g transform="translate(274 28) rotate(2)" filter="url(#tp1-paper)">
          <path
            d="M 6 0 H 72 A 6 6 0 0 0 84 0 H 150 Q 156 0 156 6 V 102 Q 156 108 150 108 H 6 Q 0 108 0 102 V 6 Q 0 0 6 0 Z"
            fill="#ffffff"
            stroke="#cbd5e1"
            strokeWidth="1"
          />
          <text x="16" y="26" fill="#15803d" fontFamily="var(--font-body)" fontSize="8.5" fontWeight="700" letterSpacing="0.05em">
            TIKET KUOTA PESANAN
          </text>
          <text x="16" y="58" fill="#0f172a" fontFamily="var(--font-head)" fontSize="26" fontWeight="700">
            17
            <tspan fill="#64748b" fontSize="13.5" fontWeight="500">
              {' '}
              / 18 box
            </tspan>
          </text>
          {/* 18-slot notched bar */}
          {Array.from({ length: 18 }).map((_, idx) => (
            <rect
              key={idx}
              x={16 + idx * 6.9}
              y="72"
              width="5"
              height="18"
              rx="1"
              fill={idx < 17 ? '#15803d' : '#e2e8f0'}
            />
          ))}
        </g>

        {/* === BOTTOM-RIGHT: PULLED-ASIDE SUSPICIOUS RECEIPT + CRIMSON RUBBER STAMP === */}
        <g transform="translate(268 146) rotate(-3)" filter="url(#tp1-paper-top)">
          <path
            d="M 0 0 H 158 V 116 L 151 112 L 144 116 L 137 112 L 130 116 L 123 112 L 116 116 L 109 112 L 102 116 L 95 112 L 88 116 L 81 112 L 74 116 L 67 112 L 60 116 L 53 112 L 46 116 L 39 112 L 32 116 L 25 112 L 18 116 L 11 112 L 0 116 Z"
            fill="#fff8f8"
            stroke="#fca5a5"
            strokeWidth="1.2"
          />
          <text x="14" y="21" fill="#991b1b" fontFamily="var(--font-body)" fontSize="8.5" fontWeight="600">
            Budi S. · 8 box
          </text>
          {/* Hand-circled edited nominal */}
          <rect
            x="11"
            y="28"
            width="86"
            height="22"
            rx="4"
            fill="#fee2e2"
            stroke="#dc2626"
            strokeWidth="1"
            strokeDasharray="3 2"
          />
          <text x="18" y="43" fill="#b91c1c" fontFamily="var(--font-head)" fontSize="13" fontWeight="700">
            Rp 350.000
          </text>
          <text x="14" y="65" fill="#7f1d1d" fontFamily="var(--font-body)" fontSize="8.5" fontWeight="500">
            Mutasi bank Rp 0 · Kuota utuh
          </text>

          {/* Solid Crimson Stamp: DITAHAN */}
          <g className="wf-v1-stamp-risk" transform="translate(106 89) rotate(-6)">
            <rect
              x="-36"
              y="-12"
              width="72"
              height="24"
              rx="4"
              fill="#b91c1c"
            />
            <rect
              x="-32"
              y="-8"
              width="64"
              height="16"
              rx="2"
              fill="none"
              stroke="#ffffff"
              strokeWidth="0.8"
              strokeOpacity="0.35"
            />
            <text
              x="0"
              y="3.5"
              textAnchor="middle"
              fill="#ffffff"
              fontFamily="var(--font-head)"
              fontSize="9.2"
              fontWeight="700"
              letterSpacing="0.08em"
            >
              DITAHAN
            </text>
          </g>
        </g>
      </svg>
    </figure>
  )
}
