// Visual #3: Tactile Paper & Stamp — Two Identical Slips (SAH #1 vs DUPLIKAT) over Single Bank Voucher
export function KlaimGandaVisual() {
  return (
    <figure
      aria-label="Ilustrasi dua lembar struk kertas dengan kode referensi identik REF-8841: lembar pertama berstempel SAH terkunci ke satu voucer mutasi bank, lembar kedua ditolak dengan stempel DUPLIKAT."
      className="border border-hairline bg-canvas p-3 sm:p-5"
    >
      <svg
        viewBox="0 0 460 280"
        className="block h-auto w-full select-none"
        role="img"
        aria-hidden="true"
      >
        <defs>
          <filter id="tp3-paper" x="-16%" y="-14%" width="136%" height="140%">
            <feDropShadow dx="0" dy="7" stdDeviation="7" floodColor="#0f172a" floodOpacity="0.1" />
          </filter>
          <filter id="tp3-paper-top" x="-18%" y="-16%" width="140%" height="144%">
            <feDropShadow dx="1" dy="10" stdDeviation="8" floodColor="#0f172a" floodOpacity="0.13" />
          </filter>
        </defs>

        {/* Organic dotted pen comparison arc between the two identical slips */}
        <path
          d="M 184 54 C 216 32, 244 32, 276 54"
          fill="none"
          stroke="#64748b"
          strokeWidth="1.3"
          strokeDasharray="3 3"
          strokeLinecap="round"
        />
        <rect x="206" y="25" width="48" height="18" rx="9" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1" />
        <text
          x="230"
          y="37"
          textAnchor="middle"
          fill="#475569"
          fontFamily="var(--font-body)"
          fontSize="7.8"
          fontWeight="600"
        >
          Ref sama
        </text>

        {/* Curved emerald ink line: Claim #1 -> Single Bank Voucher */}
        <path
          d="M 118 134 C 122 174, 152 184, 186 196"
          fill="none"
          stroke="#15803d"
          strokeWidth="1.8"
          strokeLinecap="round"
          className="wf-v3-pass"
        />
        <polygon points="180,190 190,197 179,200" fill="#15803d" />

        {/* Dashed crimson line from Claim #2 stopping short of the locked voucher */}
        <path
          d="M 342 138 C 338 158, 326 168, 310 176"
          fill="none"
          stroke="#b91c1c"
          strokeWidth="1.5"
          strokeDasharray="4 4"
          strokeLinecap="round"
        />

        {/* === LEFT SLIP: PENGIRIM #1 (tilted -3.5deg, white thermal paper) === */}
        <g transform="translate(28 38) rotate(-3.5)" filter="url(#tp3-paper)">
          <path
            d="M 0 0 H 158 V 104 L 151 100 L 144 104 L 137 100 L 130 104 L 123 100 L 116 104 L 109 100 L 102 104 L 95 100 L 88 104 L 81 100 L 74 104 L 67 100 L 60 104 L 53 100 L 46 104 L 39 100 L 32 104 L 25 100 L 18 104 L 11 100 L 0 104 Z"
            fill="#ffffff"
            stroke="#cbd5e1"
            strokeWidth="1"
          />
          <text x="14" y="22" fill="#475569" fontFamily="var(--font-body)" fontSize="8.5" fontWeight="600">
            Pengirim #1 · 08:01
          </text>
          <text x="14" y="44" fill="#0f172a" fontFamily="var(--font-head)" fontSize="13.5" fontWeight="700">
            REF-8841
          </text>
          <text x="14" y="61" fill="#475569" fontFamily="var(--font-body)" fontSize="9.5" fontWeight="600">
            Rp 210.000
          </text>

          {/* Solid Emerald Stamp: SAH · #1 */}
          <g className="wf-v3-stamp-ok" transform="translate(110 74) rotate(-9)">
            <rect
              x="-34"
              y="-12"
              width="68"
              height="24"
              rx="4"
              fill="#15803d"
            />
            <text
              x="0"
              y="3.5"
              textAnchor="middle"
              fill="#ffffff"
              fontFamily="var(--font-head)"
              fontSize="9"
              fontWeight="700"
              letterSpacing="0.07em"
            >
              SAH · #1
            </text>
          </g>
        </g>

        {/* === RIGHT SLIP: PENGIRIM #2 DUPLICATE COPY (tilted +4deg, tinted rose paper) === */}
        <g transform="translate(274 36) rotate(4)" filter="url(#tp3-paper-top)">
          <path
            d="M 0 0 H 158 V 104 L 151 100 L 144 104 L 137 100 L 130 104 L 123 100 L 116 104 L 109 100 L 102 104 L 95 100 L 88 104 L 81 100 L 74 104 L 67 100 L 60 104 L 53 100 L 46 104 L 39 100 L 32 104 L 25 100 L 18 104 L 11 100 L 0 104 Z"
            fill="#fff7f7"
            stroke="#fca5a5"
            strokeWidth="1.2"
          />
          <text x="14" y="21" fill="#991b1b" fontFamily="var(--font-body)" fontSize="8.5" fontWeight="600">
            Pengirim #2 · 08:04
          </text>
          <text x="14" y="42" fill="#b91c1c" fontFamily="var(--font-head)" fontSize="13.5" fontWeight="700">
            REF-8841
          </text>
          <text x="14" y="57" fill="#991b1b" fontFamily="var(--font-body)" fontSize="9.5" fontWeight="600">
            Rp 210.000
          </text>

          {/* Solid Crimson Stamp: DUPLIKAT */}
          <g className="wf-v3-stamp-dup" transform="translate(106 80) rotate(7)">
            <rect
              x="-39"
              y="-12"
              width="78"
              height="24"
              rx="4"
              fill="#b91c1c"
            />
            <rect
              x="-35"
              y="-8"
              width="70"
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
              fontSize="9"
              fontWeight="700"
              letterSpacing="0.08em"
            >
              DUPLIKAT
            </text>
          </g>
        </g>

        {/* === BOTTOM CENTER: SINGLE BANK MUTATION VOUCHER (tilted -1deg, dark cardstock) === */}
        <g transform="translate(92 184) rotate(-1)" filter="url(#tp3-paper)">
          <path
            d="M 6 0 H 270 Q 276 0 276 6 V 28 A 6 6 0 0 0 276 40 V 62 Q 276 68 270 68 H 6 Q 0 68 0 62 V 40 A 6 6 0 0 0 0 28 V 6 Q 0 0 6 0 Z"
            fill="#0f172a"
          />

          <text x="20" y="24" fill="#7dd3fc" fontFamily="var(--font-body)" fontSize="8.5" fontWeight="700" letterSpacing="0.06em">
            1× MUTASI BANK · REF-8841
          </text>
          <text x="20" y="44" fill="#ffffff" fontFamily="var(--font-body)" fontSize="10.5" fontWeight="600">
            Rp 210.000 · Terkunci untuk Pengirim #1
          </text>
          <rect x="20" y="54" width="236" height="3.5" rx="1.75" fill="#1e293b" />
          <rect
            x="20"
            y="54"
            width="236"
            height="3.5"
            rx="1.75"
            fill="#22c55e"
            className="wf-v3-vault-bar"
          />
        </g>
      </svg>
    </figure>
  )
}
