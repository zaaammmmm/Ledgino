// Visual #3: Detailed Two Phones -> Single Bank Vault Lock + Living Packet & Shield Block Animation
export function KlaimGandaVisual() {
  return (
    <figure
      aria-label="Ilustrasi rinci 2 ponsel mengirim salinan struk identik ke 1 brankas mutasi bank tunggal: paket hijau dari ponsel pertama mengunci brankas dan paket merah dari ponsel kedua terpantul di perisai blokir."
      className="border border-hairline bg-canvas p-3 sm:p-5"
    >
      <svg
        viewBox="0 0 460 290"
        className="block h-auto w-full select-none"
        role="img"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="wf3-bg" cx="50%" cy="48%" r="62%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#eef2f6" />
          </radialGradient>
          <linearGradient id="wf3-vault" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#1e293b" />
            <stop offset="100%" stopColor="#080e1a" />
          </linearGradient>
          <filter id="wf3-shadow" x="-15%" y="-15%" width="135%" height="140%">
            <feDropShadow dx="0" dy="3" stdDeviation="3" floodColor="#0f172a" floodOpacity="0.11" />
          </filter>
        </defs>

        {/* Studio backdrop + fine blueprint grid */}
        <rect width="460" height="290" fill="url(#wf3-bg)" />
        <g stroke="rgba(15, 23, 42, 0.045)" strokeWidth="1">
          {[36, 72, 108, 144, 180, 216, 252].map((y) => (
            <line key={y} x1="0" y1={y} x2="460" y2={y} />
          ))}
          {[56, 112, 168, 224, 280, 336, 392].map((x) => (
            <line key={x} x1={x} y1="0" x2={x} y2="290" />
          ))}
        </g>

        {/* Top-Left: Detailed Phone #1 (Original Claim) */}
        <g filter="url(#wf3-shadow)">
          <rect
            x="64"
            y="18"
            width="82"
            height="110"
            fill="#0f172a"
            stroke="#334155"
            strokeWidth="1.2"
          />
          {/* Speaker + camera island */}
          <rect x="93" y="23" width="24" height="3" fill="#334155" />
          <circle cx="121" cy="24.5" r="1.5" fill="#38bdf8" />
          {/* Screen */}
          <rect x="70" y="31" width="70" height="78" fill="#f0fdf4" />
          {/* Serrated Receipt inside Phone #1 */}
          <path
            d="M 79 38 L 131 38 L 131 98 L 125 95 L 119 98 L 113 95 L 107 98 L 101 95 L 95 98 L 89 95 L 79 98 Z"
            fill="#ffffff"
            stroke="#86efac"
            strokeWidth="1"
          />
          <rect x="85" y="45" width="28" height="6" fill="#16a34a" />
          <rect x="85" y="56" width="38" height="3.5" fill="#64748b" />
          <rect x="85" y="63" width="28" height="3.5" fill="#cbd5e1" />
          <line x1="85" y1="71" x2="125" y2="71" stroke="#e2e8f0" strokeWidth="1" strokeDasharray="2 2" />
          {/* Identical barcode fingerprint */}
          {[86, 91, 95, 100, 105, 109, 114, 119, 123].map((bx, i) => (
            <rect
              key={bx}
              x={bx}
              y="75"
              width={i % 2 === 0 ? '2.4' : '1.3'}
              height="14"
              fill="#0f172a"
            />
          ))}
          {/* Green status footer */}
          <rect x="64" y="109" width="82" height="19" fill="#16a34a" />
          <text
            x="105"
            y="121.5"
            textAnchor="middle"
            fill="#ffffff"
            fontFamily="var(--font-code)"
            fontSize="8.8"
            fontWeight="700"
            letterSpacing="0.05em"
          >
            #1 · SAH
          </text>
        </g>

        {/* Top-Right: Detailed Phone #2 (Duplicate Replay) */}
        <g filter="url(#wf3-shadow)">
          <rect
            x="314"
            y="18"
            width="82"
            height="110"
            fill="#0f172a"
            stroke="#dc2626"
            strokeWidth="1.4"
          />
          <rect x="343" y="23" width="24" height="3" fill="#334155" />
          <circle cx="371" cy="24.5" r="1.5" fill="#f87171" />
          <rect x="320" y="31" width="70" height="78" fill="#fef2f2" />
          {/* Cloned identical receipt */}
          <path
            d="M 329 38 L 381 38 L 381 98 L 375 95 L 369 98 L 363 95 L 357 98 L 351 95 L 345 98 L 339 95 L 329 98 Z"
            fill="#ffffff"
            stroke="#fca5a5"
            strokeWidth="1"
          />
          <rect x="335" y="45" width="28" height="6" fill="#dc2626" />
          <rect x="335" y="56" width="38" height="3.5" fill="#64748b" />
          <rect x="335" y="63" width="28" height="3.5" fill="#cbd5e1" />
          <line x1="335" y1="71" x2="375" y2="71" stroke="#fecaca" strokeWidth="1" strokeDasharray="2 2" />
          {[336, 341, 345, 350, 355, 359, 364, 369, 373].map((bx, i) => (
            <rect
              key={bx}
              x={bx}
              y="75"
              width={i % 2 === 0 ? '2.4' : '1.3'}
              height="14"
              fill="#b91c1c"
            />
          ))}
          <rect x="314" y="109" width="82" height="19" fill="#b91c1c" />
          <text
            x="355"
            y="121"
            textAnchor="middle"
            fill="#ffffff"
            fontFamily="var(--font-code)"
            fontSize="7.8"
            fontWeight="700"
            letterSpacing="0.03em"
          >
            #2 · DUPLIKAT
          </text>
        </g>

        {/* Center Pulsing Twin-Fingerprint Comparison Badge (=) */}
        <g>
          <line
            x1="152"
            y1="72"
            x2="206"
            y2="72"
            stroke="rgba(15, 23, 42, 0.2)"
            strokeWidth="1.4"
            strokeDasharray="4 4"
            className="wf-v3-eq-dash"
          />
          <line
            x1="254"
            y1="72"
            x2="308"
            y2="72"
            stroke="rgba(185, 28, 28, 0.25)"
            strokeWidth="1.4"
            strokeDasharray="4 4"
            className="wf-v3-eq-dash"
          />
          <g className="wf-v3-eq-badge" filter="url(#wf3-shadow)">
            <rect
              x="206"
              y="58"
              width="48"
              height="28"
              fill="#ffffff"
              stroke="rgba(15, 23, 42, 0.25)"
              strokeWidth="1.1"
            />
            <line x1="221" y1="68.5" x2="239" y2="68.5" stroke="#0f172a" strokeWidth="2.4" />
            <line x1="221" y1="75.5" x2="239" y2="75.5" stroke="#0f172a" strokeWidth="2.4" />
          </g>
        </g>

        {/* Convergence Signal Cables -> Single Bank Vault */}
        <path
          d="M 105 128 L 105 176 L 230 176 L 230 202"
          fill="none"
          stroke="rgba(15, 23, 42, 0.12)"
          strokeWidth="4"
        />
        <path
          d="M 355 128 L 355 176 L 230 176"
          fill="none"
          stroke="rgba(185, 28, 28, 0.15)"
          strokeWidth="2.5"
          strokeDasharray="4 4"
        />

        {/* Green pass cable from #1 -> Vault */}
        <path
          d="M 105 128 L 105 176 L 230 176 L 230 202"
          fill="none"
          stroke="#16a34a"
          strokeWidth="2.8"
          className="wf-v3-pass"
        />
        <polygon points="224,197 236,197 230,206" fill="#16a34a" />

        {/* Living green verified token traveling down #1's cable */}
        <circle
          cx="105"
          cy="132"
          r="4"
          fill="#4ade80"
          stroke="#15803d"
          strokeWidth="1.2"
          opacity="0"
          className="wf-v3-green-pkt"
        />

        {/* Crimson blocked cable from #2 -> Shield */}
        <path
          d="M 355 128 L 355 160"
          fill="none"
          stroke="#dc2626"
          strokeWidth="2.8"
          className="wf-v3-block"
        />
        {/* Living red duplicate token shooting down & rebounding off Shield */}
        <circle
          cx="355"
          cy="132"
          r="4"
          fill="#f87171"
          stroke="#991b1b"
          strokeWidth="1.2"
          opacity="0"
          className="wf-v3-red-pkt"
        />

        {/* Impact ring + Crimson Stop Shield */}
        <circle
          cx="355"
          cy="160"
          r="12"
          fill="none"
          stroke="#dc2626"
          strokeWidth="1.6"
          opacity="0"
          className="wf-v3-impact"
        />
        <g className="wf-v3-shield" filter="url(#wf3-shadow)">
          <rect x="307" y="160" width="96" height="29" fill="#b91c1c" stroke="#7f1d1d" strokeWidth="1" />
          <path
            d="M 321 169.5 L 331 179.5 M 331 169.5 L 321 179.5"
            stroke="#ffffff"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          <text
            x="341"
            y="178"
            fill="#ffffff"
            fontFamily="var(--font-code)"
            fontSize="9.5"
            fontWeight="700"
            letterSpacing="0.06em"
          >
            TERPAKAI
          </text>
        </g>

        {/* Bottom Single Bank Vault (Brushed Steel Safe + Mechanical Dial + Locked LED) */}
        <g className="wf-v3-vault">
          <rect
            x="120"
            y="207"
            width="220"
            height="62"
            fill="url(#wf3-vault)"
            stroke="#475569"
            strokeWidth="1.3"
            filter="url(#wf3-shadow)"
          />
          {/* Corner steel rivets */}
          {[
            [127, 214],
            [333, 214],
            [127, 262],
            [333, 262],
          ].map(([rx, ry], idx) => (
            <circle key={idx} cx={rx} cy={ry} r="1.8" fill="#64748b" />
          ))}

          {/* Mechanical vault dial + padlock inside left bay (ticks strictly outside padlock) */}
          <circle
            cx="154"
            cy="238"
            r="18"
            fill="#020617"
            stroke="#334155"
            strokeWidth="1.5"
          />
          <g className="wf-v3-dial">
            <circle
              cx="154"
              cy="238"
              r="14"
              fill="none"
              stroke="#4ade80"
              strokeWidth="1.4"
              strokeDasharray="3.5 3.5"
            />
            <line x1="154" y1="221.5" x2="154" y2="224" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" />
            <line x1="154" y1="252" x2="154" y2="254.5" stroke="#4ade80" strokeWidth="1.5" strokeLinecap="round" />
            <line x1="137.5" y1="238" x2="140" y2="238" stroke="#4ade80" strokeWidth="1.5" strokeLinecap="round" />
            <line x1="168" y1="238" x2="170.5" y2="238" stroke="#4ade80" strokeWidth="1.5" strokeLinecap="round" />
          </g>
          {/* Green locked padlock cleanly centered inside inner clear zone */}
          <path
            d="M 150.5 237 V 233.5 A 3.5 3.5 0 0 1 157.5 233.5 V 237"
            fill="none"
            stroke="#86efac"
            strokeWidth="1.8"
            strokeLinecap="round"
            className="wf-v3-lock-shackle"
          />
          <rect x="147.5" y="236.5" width="13" height="10" fill="#16a34a" />
          <circle cx="154" cy="240.8" r="1.3" fill="#052e16" />
          <rect x="153.3" y="241.8" width="1.4" height="2.6" fill="#052e16" />

          {/* Vault status readout */}
          <text
            x="184"
            y="232"
            fill="#4ade80"
            fontFamily="var(--font-code)"
            fontSize="10"
            fontWeight="700"
            letterSpacing="0.08em"
          >
            1× MUTASI BANK
          </text>
          <text
            x="184"
            y="249"
            fill="#cbd5e1"
            fontFamily="var(--font-code)"
            fontSize="9"
          >
            TERKUNCI UNTUK #1
          </text>
          {/* Recessed progress track + smooth green lock fill bar */}
          <rect
            x="184"
            y="255"
            width="138"
            height="3.5"
            fill="rgba(74, 222, 128, 0.16)"
          />
          <rect
            x="184"
            y="255"
            width="138"
            height="3.5"
            fill="#16a34a"
            className="wf-v3-vault-bar"
          />
        </g>
      </svg>
    </figure>
  )
}
