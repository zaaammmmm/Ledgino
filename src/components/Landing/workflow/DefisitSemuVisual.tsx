// Visual #1: Detailed Optical Receipt Scanner + Bank Filter + Living Mechanical Loops
export function DefisitSemuVisual() {
  return (
    <figure
      aria-label="Ilustrasi rinci 4 struk melewati pemindai mutasi bank: 3 struk sah masuk ke nampan kotak makan hijau dan 1 struk tanpa mutasi dikunci di kotak tahanan merah."
      className="border border-hairline bg-canvas p-3 sm:p-5"
    >
      <svg
        viewBox="0 0 460 290"
        className="block h-auto w-full select-none"
        role="img"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="wf1-bg" cx="50%" cy="48%" r="62%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#eef2f6" />
          </radialGradient>
          <linearGradient id="wf1-pillar" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#1e293b" />
            <stop offset="45%" stopColor="#0f172a" />
            <stop offset="100%" stopColor="#060a12" />
          </linearGradient>
          <linearGradient id="wf1-scan-fan" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0" />
            <stop offset="50%" stopColor="#38bdf8" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="wf1-box-lid" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#faecd6" />
            <stop offset="100%" stopColor="#e5c79e" />
          </linearGradient>
          <linearGradient id="wf1-box-body" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#deb98c" />
            <stop offset="100%" stopColor="#be9364" />
          </linearGradient>
          <filter id="wf1-shadow" x="-15%" y="-15%" width="135%" height="140%">
            <feDropShadow dx="0" dy="3" stdDeviation="3" floodColor="#0f172a" floodOpacity="0.1" />
          </filter>
        </defs>

        {/* Studio backdrop + fine blueprint grid */}
        <rect width="460" height="290" fill="url(#wf1-bg)" />
        <g stroke="rgba(15, 23, 42, 0.045)" strokeWidth="1">
          {[36, 72, 108, 144, 180, 216, 252].map((y) => (
            <line key={y} x1="0" y1={y} x2="460" y2={y} />
          ))}
          {[56, 112, 168, 224, 280, 336, 392].map((x) => (
            <line key={x} x1={x} y1="0" x2={x} y2="290" />
          ))}
        </g>

        {/* Incoming feed tracks (left slips -> optical scanner) */}
        <g stroke="rgba(15, 23, 42, 0.14)" strokeWidth="1.5" fill="none">
          <path d="M 106 58 L 190 58" />
          <path d="M 106 112 L 190 112" />
          <path d="M 106 166 L 190 166" />
          <path d="M 106 226 L 190 226" />
        </g>

        {/* Incoming data pulses gliding from slips into scanner */}
        {[58, 112, 166].map((y, i) => (
          <circle
            key={`in-p-${i}`}
            cx="112"
            cy={y}
            r="3"
            fill="#0284c7"
            opacity="0"
            className="wf-v1-in-pulse"
          />
        ))}
        <circle cx="112" cy="226" r="3" fill="#dc2626" opacity="0" className="wf-v1-in-red" />

        {/* Left: 4 Detailed Serrated Thermal Paper Receipts */}
        {[
          { y: 34, fake: false },
          { y: 88, fake: false },
          { y: 142, fake: false },
          { y: 202, fake: true },
        ].map((slip, i) => (
          <g key={i} className="wf-v1-slip" filter="url(#wf1-shadow)">
            {/* Serrated top & bottom thermal paper silhouette */}
            <path
              d={`M 20 ${slip.y + 3} L 26 ${slip.y} L 32 ${slip.y + 3} L 38 ${slip.y} L 44 ${slip.y + 3} L 50 ${slip.y} L 56 ${slip.y + 3} L 62 ${slip.y} L 68 ${slip.y + 3} L 74 ${slip.y} L 80 ${slip.y + 3} L 86 ${slip.y} L 92 ${slip.y + 3} L 98 ${slip.y} L 104 ${slip.y + 3} L 104 ${slip.y + 45} L 98 ${slip.y + 48} L 92 ${slip.y + 45} L 86 ${slip.y + 48} L 80 ${slip.y + 45} L 74 ${slip.y + 48} L 68 ${slip.y + 45} L 62 ${slip.y + 48} L 56 ${slip.y + 45} L 50 ${slip.y + 48} L 44 ${slip.y + 45} L 38 ${slip.y + 48} L 32 ${slip.y + 45} L 26 ${slip.y + 48} L 20 ${slip.y + 45} Z`}
              fill={slip.fake ? '#fff5f5' : '#ffffff'}
              stroke={slip.fake ? '#dc2626' : 'rgba(15, 23, 42, 0.2)'}
              strokeWidth={slip.fake ? '1.4' : '0.9'}
            />
            {/* Top bank tint strip */}
            <rect
              x="25"
              y={slip.y + 7}
              width="48"
              height="6"
              fill={slip.fake ? '#fecaca' : '#e0f2fe'}
            />
            {/* Amount highlight box on forged receipt vs normal printed lines */}
            {slip.fake ? (
              <rect
                x="25"
                y={slip.y + 16}
                width="54"
                height="11"
                fill="#fee2e2"
                stroke="#dc2626"
                strokeWidth="0.9"
                strokeDasharray="2.5 1.5"
              />
            ) : null}
            <rect
              x="28"
              y={slip.y + 19.5}
              width={slip.fake ? '42' : '46'}
              height="3.5"
              fill={slip.fake ? '#b91c1c' : '#334155'}
            />
            {/* Dotted tear perforation line */}
            <line
              x1="25"
              y1={slip.y + 31}
              x2="99"
              y2={slip.y + 31}
              stroke={slip.fake ? 'rgba(185, 28, 28, 0.3)' : 'rgba(15, 23, 42, 0.14)'}
              strokeWidth="0.9"
              strokeDasharray="2 2"
            />
            {/* Detailed mini barcode bars */}
            {[27, 31, 34, 38, 42, 45, 50, 54, 57, 62, 66].map((bx, bIdx) => (
              <rect
                key={bx}
                x={bx}
                y={slip.y + 34}
                width={bIdx % 3 === 0 ? '2' : '1.1'}
                height="7.5"
                fill={slip.fake ? '#991b1b' : '#475569'}
                opacity="0.7"
              />
            ))}
            {/* Corner badge */}
            <circle
              cx="90"
              cy={slip.y + 16}
              r="6"
              fill={slip.fake ? '#dc2626' : '#0369a1'}
            />
            {slip.fake ? (
              <text
                x="90"
                y={slip.y + 19.2}
                textAnchor="middle"
                fill="#ffffff"
                fontFamily="var(--font-code)"
                fontSize="9"
                fontWeight="700"
              >
                !
              </text>
            ) : (
              <path
                d={`M 87.3 ${slip.y + 16} l 1.9 1.9 l 3.5 -3.5`}
                fill="none"
                stroke="#ffffff"
                strokeWidth="1.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
          </g>
        ))}

        {/* Outgoing PCB Tracks (Scanner -> Safe Meal Tray & Quarantine Lock) */}
        {[
          'M 234 58 L 266 58 L 266 86 L 302 86',
          'M 234 112 L 302 112',
          'M 234 166 L 266 166 L 266 138 L 302 138',
        ].map((d, i) => (
          <g key={i}>
            <path d={d} fill="none" stroke="rgba(15, 23, 42, 0.1)" strokeWidth="2.5" />
            <path
              d={d}
              fill="none"
              stroke="#16a34a"
              strokeWidth="2.4"
              className="wf-v1-pass"
            />
          </g>
        ))}
        {/* Live green signal packets traveling out to safe kitchen tray */}
        <circle cx="240" cy="58" r="3.2" fill="#4ade80" stroke="#15803d" strokeWidth="1" opacity="0" className="wf-v1-out-p0" />
        <circle cx="240" cy="112" r="3.2" fill="#4ade80" stroke="#15803d" strokeWidth="1" opacity="0" className="wf-v1-out-p1" />
        <circle cx="240" cy="166" r="3.2" fill="#4ade80" stroke="#15803d" strokeWidth="1" opacity="0" className="wf-v1-out-p2" />

        {/* Crimson diverted track to quarantine lock */}
        <path
          d="M 234 226 L 302 226"
          fill="none"
          stroke="rgba(185, 28, 28, 0.16)"
          strokeWidth="2.5"
          strokeDasharray="4 4"
        />
        <path
          d="M 234 226 L 302 226"
          fill="none"
          stroke="#dc2626"
          strokeWidth="2.4"
          className="wf-v1-block"
        />
        <circle cx="240" cy="226" r="3.2" fill="#f87171" stroke="#b91c1c" strokeWidth="1" opacity="0" className="wf-v1-out-red" />

        {/* Center Optical Bank-Mutation Scanner Machine */}
        <g>
          {/* Outer brushed-steel chassis */}
          <rect
            x="190"
            y="22"
            width="44"
            height="244"
            fill="url(#wf1-pillar)"
            stroke="#475569"
            strokeWidth="1.2"
            filter="url(#wf1-shadow)"
          />
          {/* Top metallic bevel cap */}
          <line x1="191" y1="23.5" x2="233" y2="23.5" stroke="rgba(226, 232, 240, 0.45)" strokeWidth="1.2" />
          {/* Bank pediment crest */}
          <path d="M 212 31 L 225 38 L 199 38 Z" fill="#38bdf8" />
          <rect x="202" y="40" width="3" height="8" fill="#e2e8f0" />
          <rect x="210.5" y="40" width="3" height="8" fill="#e2e8f0" />
          <rect x="219" y="40" width="3" height="8" fill="#e2e8f0" />
          <rect x="199" y="49" width="26" height="2.5" fill="#94a3b8" />

          {/* Recessed vertical glass optical chamber */}
          <rect
            x="197"
            y="58"
            width="30"
            height="196"
            fill="#020617"
            stroke="#334155"
            strokeWidth="1"
          />
          {/* Internal glass calibration ticks */}
          {[76, 98, 120, 142, 164, 186, 208, 230].map((ty) => (
            <line
              key={ty}
              x1="199"
              y1={ty}
              x2="204"
              y2={ty}
              stroke="rgba(148, 163, 184, 0.25)"
              strokeWidth="1"
            />
          ))}

          {/* Living sweeping optical laser head + soft cyan glow fan */}
          <g className="wf-v1-beam">
            <rect x="191" y="54" width="42" height="18" fill="url(#wf1-scan-fan)" />
            <rect x="197" y="61" width="30" height="3.5" fill="#38bdf8" />
            <line x1="197" y1="62.7" x2="227" y2="62.7" stroke="#ffffff" strokeWidth="1" />
          </g>

          {/* 4 active scanner port LEDs */}
          {[
            { y: 58, color: '#4ade80', cls: 'wf-v1-led' },
            { y: 112, color: '#4ade80', cls: 'wf-v1-led' },
            { y: 166, color: '#4ade80', cls: 'wf-v1-led' },
            { y: 226, color: '#f87171', cls: 'wf-v1-led-red' },
          ].map((led, idx) => (
            <rect
              key={idx}
              x="228"
              y={led.y - 4.5}
              width="6"
              height="9"
              fill={led.color}
              className={led.cls}
            />
          ))}
        </g>

        {/* Right Top: Detailed Kitchen Meal-Box Tray (3 realistic kraft bento boxes + rising steam) */}
        <g className="wf-v1-safe-tray">
          <rect
            x="302"
            y="34"
            width="138"
            height="142"
            fill="#ffffff"
            stroke="#86efac"
            strokeWidth="1.5"
            filter="url(#wf1-shadow)"
          />
          <rect x="302" y="34" width="138" height="26" fill="#f0fdf4" />
          <line x1="302" y1="60" x2="440" y2="60" stroke="#bbf7d0" strokeWidth="1" />
          <circle cx="316" cy="47" r="5.5" fill="#16a34a" />
          <path
            d="M 313.6 47 l 1.7 1.7 l 3.3 -3.3"
            fill="none"
            stroke="#ffffff"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <text
            x="328"
            y="50.5"
            fill="#166534"
            fontFamily="var(--font-code)"
            fontSize="9.5"
            fontWeight="700"
            letterSpacing="0.06em"
          >
            KUOTA AMAN
          </text>

          {/* 3 Detailed Takeaway Kraft Meal Boxes with overhanging lid, tuck-flap, sticker & rising steam */}
          {[
            { x: 318, y: 78 },
            { x: 374, y: 78 },
            { x: 346, y: 118 },
          ].map((b, i) => (
            <g key={i} className="wf-v1-box">
              {/* Gentle rising steam wisps */}
              <g className="wf-v1-steam" opacity="0.65">
                <path
                  d={`M ${b.x + 15} ${b.y - 2} q -2.5 -4 0 -8`}
                  fill="none"
                  stroke="#94a3b8"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                />
                <path
                  d={`M ${b.x + 23} ${b.y - 3} q 2.5 -4 0 -8`}
                  fill="none"
                  stroke="#94a3b8"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                />
              </g>
              {/* Shaded kraft box body */}
              <rect
                x={b.x}
                y={b.y + 8}
                width="40"
                height="24"
                fill="url(#wf1-box-body)"
                stroke="#9a7248"
                strokeWidth="0.9"
              />
              {/* Overhanging folded lid */}
              <rect
                x={b.x - 2}
                y={b.y}
                width="44"
                height="10"
                fill="url(#wf1-box-lid)"
                stroke="#9a7248"
                strokeWidth="0.9"
              />
              {/* Front cardboard tuck clasp */}
              <polygon
                points={`${b.x + 15},${b.y + 10} ${b.x + 25},${b.y + 10} ${b.x + 23},${b.y + 16} ${b.x + 17},${b.y + 16}`}
                fill="#a67c52"
              />
              {/* Printed green-sealed food sticker */}
              <rect x={b.x + 13} y={b.y + 1} width="14" height="8" fill="#ffffff" />
              <rect x={b.x + 15} y={b.y + 3.5} width="10" height="3" fill="#16a34a" />
            </g>
          ))}

          {/* 18-slot live quota bar */}
          <g>
            {Array.from({ length: 18 }).map((_, idx) => (
              <rect
                key={idx}
                x={312 + idx * 6.6}
                y="162"
                width="5"
                height="6.5"
                fill={idx < 17 ? '#16a34a' : '#e2e8f0'}
                className={idx < 17 ? 'wf-v1-qbar' : undefined}
              />
            ))}
          </g>
        </g>

        {/* Right Bottom: Quarantine Lock Box with Animated Padlock Shackle */}
        <g className="wf-v1-quarantine">
          <rect
            x="302"
            y="192"
            width="138"
            height="72"
            fill="#fff5f5"
            stroke="#dc2626"
            strokeWidth="1.5"
            strokeDasharray="5 3"
            filter="url(#wf1-shadow)"
          />
          {/* Subtle animated alert pulse halo behind padlock */}
          <circle
            cx="330"
            cy="228"
            r="15"
            fill="none"
            stroke="#dc2626"
            strokeWidth="1.2"
            opacity="0.35"
            className="wf-v1-alert-ring"
          />
          {/* Detailed padlock: shackle animates open -> locked shut */}
          <path
            d="M 323 224 V 216 A 7 7 0 0 1 337 216 V 224"
            fill="none"
            stroke="#991b1b"
            strokeWidth="2.8"
            strokeLinecap="round"
            className="wf-v1-shackle"
          />
          <rect x="318" y="222" width="24" height="20" fill="#b91c1c" stroke="#7f1d1d" strokeWidth="0.9" />
          <circle cx="330" cy="230" r="2.4" fill="#ffffff" />
          <rect x="329" y="232" width="2" height="5" fill="#ffffff" />

          <text
            x="352"
            y="224"
            fill="#b91c1c"
            fontFamily="var(--font-code)"
            fontSize="10"
            fontWeight="700"
            letterSpacing="0.06em"
          >
            DITAHAN
          </text>
          <text
            x="352"
            y="240"
            fill="#7f1d1d"
            fontFamily="var(--font-code)"
            fontSize="8.5"
            fontWeight="600"
          >
            MUTASI RP 0
          </text>
        </g>
      </svg>
    </figure>
  )
}
