interface VerificationGateStageProps {
  agentEnabled: boolean
}

// STAGE 02 (CENTER): Architectural Ledger Reconciliation Folio + Connectors to Stage 03
export function VerificationGateStage({
  agentEnabled,
}: VerificationGateStageProps) {
  return (
    <>
      <g className="vd-gate" filter="url(#vd-paper-top)">
        {agentEnabled ? (
          <>
            <rect
              x="266"
              y="84"
              width="168"
              height="156"
              rx="3"
              fill="#0b1220"
            />
            <text
              x="282"
              y="108"
              fill="#94a3b8"
              fontFamily="var(--font-body)"
              fontSize="8.5"
              fontWeight="600"
              letterSpacing="0.06em"
            >
              AGEN AI LEDGINO
            </text>
            <text
              x="282"
              y="129"
              fill="#ffffff"
              fontFamily="var(--font-head)"
              fontSize="14.5"
              fontWeight="600"
            >
              Cek Mutasi Bank
            </text>

            {/* Clean tabular ledger readout */}
            <line x1="282" y1="144" x2="418" y2="144" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />

            <circle cx="286" cy="162" r="3" fill="#4ade80" />
            <text x="296" y="165.5" fill="#f8fafc" fontFamily="var(--font-body)" fontSize="10" fontWeight="500">
              3 cocok
            </text>
            <text x="418" y="165.5" textAnchor="end" fill="#94a3b8" fontFamily="var(--font-body)" fontSize="9.5" fontWeight="500">
              17 box
            </text>

            <line x1="282" y1="178" x2="418" y2="178" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />

            <circle cx="286" cy="195" r="3" fill="#f87171" />
            <text x="296" y="198.5" fill="#f8fafc" fontFamily="var(--font-body)" fontSize="10" fontWeight="500">
              1 selisih
            </text>
            <text x="418" y="198.5" textAnchor="end" fill="#fca5a5" fontFamily="var(--font-body)" fontSize="9.5" fontWeight="600">
              Rp 0
            </text>

            <line x1="282" y1="212" x2="418" y2="212" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
            <text
              x="282"
              y="228"
              fill="#cbd5e1"
              fontFamily="var(--font-body)"
              fontSize="8.8"
              fontWeight="500"
            >
              Kuota tetap dikunci pemilik
            </text>
          </>
        ) : (
          <>
            <rect
              x="266"
              y="84"
              width="168"
              height="156"
              rx="3"
              fill="#ffffff"
              stroke="#fca5a5"
              strokeWidth="1.25"
              strokeDasharray="5 4"
            />
            <text
              x="282"
              y="108"
              fill="#b91c1c"
              fontFamily="var(--font-body)"
              fontSize="8.5"
              fontWeight="600"
              letterSpacing="0.06em"
            >
              TANPA AGEN AI
            </text>
            <text
              x="282"
              y="129"
              fill="#0f172a"
              fontFamily="var(--font-head)"
              fontSize="14.5"
              fontWeight="600"
            >
              Catat dari Chat
            </text>

            <line x1="282" y1="144" x2="418" y2="144" stroke="#fee2e2" strokeWidth="1" />

            <text x="282" y="165" fill="#475569" fontFamily="var(--font-body)" fontSize="9.8">
              Cek mutasi bank
            </text>
            <text x="418" y="165" textAnchor="end" fill="#b91c1c" fontFamily="var(--font-body)" fontSize="9.8" fontWeight="600">
              Tidak ada
            </text>

            <line x1="282" y1="178" x2="418" y2="178" stroke="#fee2e2" strokeWidth="1" />

            <text x="282" y="198" fill="#475569" fontFamily="var(--font-body)" fontSize="9.8">
              Potong kuota
            </text>
            <text x="418" y="198" textAnchor="end" fill="#b91c1c" fontFamily="var(--font-body)" fontSize="9.8" fontWeight="600">
              Langsung
            </text>

            <line x1="282" y1="212" x2="418" y2="212" stroke="#fee2e2" strokeWidth="1" />
            <text
              x="282"
              y="228"
              fill="#991b1b"
              fontFamily="var(--font-body)"
              fontSize="8.8"
              fontWeight="500"
            >
              Struk editan lolos ke dapur
            </text>
          </>
        )}
      </g>

      {/* Clean symmetrical connectors (Stage 02 -> Stage 03) */}
      <path
        d="M 434 134 C 460 134, 464 102, 492 102"
        fill="none"
        stroke={agentEnabled ? '#15803d' : '#b91c1c'}
        strokeWidth="1.5"
        strokeDasharray={agentEnabled ? undefined : '4 4'}
        strokeLinecap="round"
        data-dashed={agentEnabled ? 'false' : 'true'}
        className="vd-curve"
      />
      <circle cx="434" cy="134" r="2.6" fill={agentEnabled ? '#15803d' : '#b91c1c'} />
      <circle cx="492" cy="102" r="2.6" fill={agentEnabled ? '#15803d' : '#b91c1c'} />

      <path
        d="M 434 196 C 460 196, 464 226, 492 226"
        fill="none"
        stroke={agentEnabled ? '#b91c1c' : '#64748b'}
        strokeWidth="1.4"
        strokeDasharray="4 4"
        strokeLinecap="round"
        data-dashed="true"
        className="vd-curve"
      />
      <circle cx="434" cy="196" r="2.6" fill={agentEnabled ? '#b91c1c' : '#64748b'} />
      <circle cx="492" cy="226" r="2.6" fill={agentEnabled ? '#b91c1c' : '#64748b'} />
    </>
  )
}
