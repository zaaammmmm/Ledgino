// Visual #2: Detailed Two-Batch Kitchen Warming Racks + Living Gliding Package Transfer
export function KuotaPenuhVisual() {
  return (
    <figure
      aria-label="Ilustrasi rinci rak kloter pagi penuh 15 kotak makan dengan paket sah yang bergeser lewat jalur melengkung ke rak kloter sore yang masih longgar."
      className="border border-hairline bg-canvas p-3 sm:p-5"
    >
      <svg
        viewBox="0 0 460 290"
        className="block h-auto w-full select-none"
        role="img"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="wf2-bg" cx="50%" cy="48%" r="62%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#eef2f6" />
          </radialGradient>
          <linearGradient id="wf2-night" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#131e33" />
            <stop offset="100%" stopColor="#090f1c" />
          </linearGradient>
          <filter id="wf2-shadow" x="-15%" y="-15%" width="135%" height="140%">
            <feDropShadow dx="0" dy="3" stdDeviation="3" floodColor="#0f172a" floodOpacity="0.11" />
          </filter>
        </defs>

        {/* Studio backdrop + blueprint grid */}
        <rect width="460" height="290" fill="url(#wf2-bg)" />
        <g stroke="rgba(15, 23, 42, 0.045)" strokeWidth="1">
          {[36, 72, 108, 144, 180, 216, 252].map((y) => (
            <line key={y} x1="0" y1={y} x2="460" y2={y} />
          ))}
          {[56, 112, 168, 224, 280, 336, 392].map((x) => (
            <line key={x} x1={x} y1="0" x2={x} y2="290" />
          ))}
        </g>

        {/* Left Kitchen Shelf: KLOTER PAGI (Full 15/15) */}
        <g>
          <rect
            x="20"
            y="58"
            width="166"
            height="178"
            fill="#ffffff"
            stroke="rgba(15, 23, 42, 0.16)"
            strokeWidth="1.2"
            filter="url(#wf2-shadow)"
          />
          {/* Top steel header bar + slowly rotating sun */}
          <rect x="20" y="58" width="166" height="32" fill="#0f172a" />
          <g className="wf-v2-sun">
            <circle cx="38" cy="74" r="4.5" fill="#fbbf24" />
            <g stroke="#fbbf24" strokeWidth="1.4" strokeLinecap="round">
              <line x1="38" y1="65" x2="38" y2="67" />
              <line x1="38" y1="81" x2="38" y2="83" />
              <line x1="29" y1="74" x2="31" y2="74" />
              <line x1="45" y1="74" x2="47" y2="74" />
              <line x1="31.5" y1="67.5" x2="33" y2="69" />
              <line x1="43" y1="79" x2="44.5" y2="80.5" />
              <line x1="44.5" y1="67.5" x2="43" y2="69" />
              <line x1="33" y1="79" x2="31.5" y2="80.5" />
            </g>
          </g>
          <text
            x="53"
            y="77.5"
            fill="#ffffff"
            fontFamily="var(--font-code)"
            fontSize="9.5"
            fontWeight="700"
            letterSpacing="0.08em"
          >
            PAGI · 15/15
          </text>

          {/* 3 Metallic horizontal shelf rails */}
          {[128, 166, 204].map((sy) => (
            <rect key={sy} x="27" y={sy} width="152" height="3.5" fill="#cbd5e1" />
          ))}

          {/* 3x5 Grid of 15 detailed blue takeaway boxes */}
          {Array.from({ length: 15 }).map((_, i) => {
            const col = i % 5
            const row = Math.floor(i / 5)
            const bx = 32 + col * 29
            const by = 101 + row * 38
            return (
              <g key={i}>
                <rect x={bx} y={by + 7} width="22" height="20" fill="#0369a1" stroke="#075985" strokeWidth="0.6" />
                <rect x={bx - 1} y={by} width="24" height="8" fill="#38bdf8" stroke="#0284c7" strokeWidth="0.6" />
                <rect x={bx + 8} y={by + 1} width="6" height="25" fill="#e0f2fe" fillOpacity="0.5" />
                <rect x={bx + 7} y={by + 10} width="8" height="4" fill="#ffffff" fillOpacity="0.8" />
              </g>
            )
          })}

          {/* Full capacity gauge */}
          <rect x="30" y="216" width="146" height="9" fill="#e2e8f0" />
          <rect x="30" y="216" width="146" height="9" fill="#0369a1" />
        </g>

        {/* Overhead Transfer Conveyor Arc + Continuously Moving Dashed Flow + Gliding Box */}
        <g>
          {/* Outer guide rail */}
          <path
            d="M 186 116 C 216 26, 244 26, 274 116"
            fill="none"
            stroke="rgba(3, 105, 161, 0.14)"
            strokeWidth="8"
            strokeLinecap="round"
          />
          {/* Primary curved transfer rail */}
          <path
            d="M 186 116 C 216 26, 244 26, 274 116"
            fill="none"
            stroke="#0369a1"
            strokeWidth="2.4"
            className="wf-v2-arc"
          />
          {/* Continuously marching cyan conveyor dashes along the arc */}
          <path
            d="M 186 116 C 216 26, 244 26, 274 116"
            fill="none"
            stroke="#7dd3fc"
            strokeWidth="2"
            strokeDasharray="6 10"
            className="wf-v2-dash-flow"
          />
          <polygon
            points="268,110 280,109 276,120"
            fill="#0369a1"
            className="wf-v2-arrow"
          />

          {/* Living gliding takeaway box carrier oscillating across the overhead arc */}
          <g className="wf-v2-glider">
            <rect
              x="207"
              y="20"
              width="46"
              height="28"
              fill="#ffffff"
              stroke="#0369a1"
              strokeWidth="1.3"
              filter="url(#wf2-shadow)"
            />
            {/* Mini bento box icon inside carrier */}
            <rect x="213" y="30" width="14" height="12" fill="#0284c7" />
            <rect x="212" y="26" width="16" height="5" fill="#7dd3fc" />
            <text
              x="239"
              y="38"
              textAnchor="middle"
              fill="#0369a1"
              fontFamily="var(--font-code)"
              fontSize="10"
              fontWeight="700"
            >
              +5
            </text>
          </g>
        </g>

        {/* Right Kitchen Shelf: KLOTER SORE (Dark night rack + twinkling stars + 5 snapping boxes) */}
        <g>
          <rect
            x="274"
            y="58"
            width="166"
            height="178"
            fill="url(#wf2-night)"
            stroke="#334155"
            strokeWidth="1.2"
            filter="url(#wf2-shadow)"
          />
          {/* Night header bar with crescent moon & twinkling stars */}
          <rect x="274" y="58" width="166" height="32" fill="#1e293b" />
          <path
            d="M 296.5 68.2 A 6 6 0 1 0 300.2 77 A 4.8 4.8 0 1 1 296.5 68.2 Z"
            fill="#7dd3fc"
          />
          <circle cx="303" cy="68" r="1.4" fill="#e0f2fe" className="wf-v2-star" />
          <circle cx="284" cy="70" r="1.1" fill="#7dd3fc" className="wf-v2-star" />
          <text
            x="312"
            y="77.5"
            fill="#f8fafc"
            fontFamily="var(--font-code)"
            fontSize="9.5"
            fontWeight="700"
            letterSpacing="0.08em"
          >
            SORE · +5 BOX
          </text>

          {/* 3 dark steel shelf rails */}
          {[128, 166, 204].map((sy) => (
            <rect key={sy} x="281" y={sy} width="152" height="3.5" fill="#334155" />
          ))}

          {/* 3x4 Grid of 12 slots: all 12 start as open dashed bays; first 5 pop in as blue boxes when +5 enters */}
          {Array.from({ length: 12 }).map((_, i) => {
            const col = i % 4
            const row = Math.floor(i / 4)
            const bx = 290 + col * 35
            const by = 101 + row * 38
            const isShifted = i < 5
            return (
              <g key={i}>
                {/* Underlying open dashed bay (visible while empty before +5 lands) */}
                <rect
                  x={bx}
                  y={by + 3}
                  width="26"
                  height="24"
                  fill="rgba(56, 189, 248, 0.04)"
                  stroke="rgba(148, 163, 184, 0.35)"
                  strokeWidth="1"
                  strokeDasharray="3 2"
                />
                <line x1={bx + 9} y1={by + 15} x2={bx + 17} y2={by + 15} stroke="rgba(148, 163, 184, 0.25)" strokeWidth="1.2" />
                <line x1={bx + 13} y1={by + 11} x2={bx + 13} y2={by + 19} stroke="rgba(148, 163, 184, 0.25)" strokeWidth="1.2" />

                {/* Pop-in shifted box layered cleanly over bays 0..4 */}
                {isShifted ? (
                  <g
                    className="wf-v2-slot"
                    data-origin={`${bx + 13} ${by + 14}`}
                  >
                    <rect x={bx} y={by + 7} width="26" height="20" fill="#0284c7" stroke="#38bdf8" strokeWidth="0.7" />
                    <rect x={bx - 1} y={by} width="28" height="8" fill="#7dd3fc" />
                    <rect x={bx + 10} y={by + 1} width="6" height="25" fill="#ffffff" fillOpacity="0.4" />
                    <rect x={bx + 8} y={by + 10} width="10" height="4" fill="#e0f2fe" />
                  </g>
                ) : null}
              </g>
            )
          })}

          {/* Animated capacity bar */}
          <rect x="284" y="216" width="146" height="9" fill="rgba(255, 255, 255, 0.12)" />
          <rect x="284" y="216" width="61" height="9" fill="#38bdf8" className="wf-v2-bar" />
        </g>

        {/* Bottom Approval Pill with Living Ready Pulse */}
        <g className="wf-v2-bubble">
          <rect
            x="142"
            y="250"
            width="176"
            height="26"
            fill="#ffffff"
            stroke="rgba(3, 105, 161, 0.35)"
            strokeWidth="1.1"
            filter="url(#wf2-shadow)"
          />
          <circle cx="159" cy="263" r="6" fill="#16a34a" className="wf-v2-ready-dot" />
          <path
            d="M 156.4 263 l 1.8 1.8 l 3.5 -3.5"
            fill="none"
            stroke="#ffffff"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <text
            x="172"
            y="266.5"
            fill="#0f172a"
            fontFamily="var(--font-code)"
            fontSize="9"
            fontWeight="700"
            letterSpacing="0.06em"
          >
            TAWARAN SIAP DISETUJUI
          </text>
        </g>
      </svg>
    </figure>
  )
}
