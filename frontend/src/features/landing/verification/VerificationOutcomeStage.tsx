import { SERRATED_196 } from '@/lib/landing/verificationPaths'

interface VerificationOutcomeStageProps {
  agentEnabled: boolean
}

// STAGE 03 (RIGHT): Top Quota Ticket + Bottom Held/Rejected Slip with Solid Stamps
export function VerificationOutcomeStage({
  agentEnabled,
}: VerificationOutcomeStageProps) {
  return (
    <>
      <g className="vd-outcome-card">
        <g transform="translate(494 42) rotate(1)" filter="url(#vd-paper)">
          <path
            d="M 5 0 H 92 A 6 6 0 0 0 104 0 H 191 Q 196 0 196 5 V 115 Q 196 120 191 120 H 5 Q 0 120 0 115 V 5 Q 0 0 5 0 Z"
            fill="#ffffff"
            stroke={agentEnabled ? '#cbd5e1' : '#fca5a5'}
            strokeWidth="1"
          />
          {agentEnabled ? (
            <>
              <text x="16" y="25" fill="#15803d" fontFamily="var(--font-body)" fontSize="8.5" fontWeight="700" letterSpacing="0.05em">
                SIAP SETUJUI
              </text>
              <text x="16" y="54" fill="#0f172a" fontFamily="var(--font-head)" fontSize="24" fontWeight="700">
                17
                <tspan fill="#64748b" fontSize="12" fontWeight="500">
                  {' '}
                  / 18 box sah
                </tspan>
              </text>
              <text x="16" y="72" fill="#475569" fontFamily="var(--font-body)" fontSize="9.2">
                3 pesanan cocok mutasi
              </text>
              <g className="vd-stamp">
                <g transform="translate(132 98) rotate(-4)">
                  <rect x="-48" y="-11.5" width="96" height="23" rx="3" fill="#15803d" />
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
                    COCOK · SAH
                  </text>
                </g>
              </g>
            </>
          ) : (
            <>
              <text x="16" y="25" fill="#b91c1c" fontFamily="var(--font-body)" fontSize="8.5" fontWeight="700" letterSpacing="0.05em">
                TERLANJUR MASAK
              </text>
              <text x="16" y="54" fill="#b91c1c" fontFamily="var(--font-head)" fontSize="24" fontWeight="700">
                8
                <tspan fill="#7f1d1d" fontSize="12" fontWeight="500">
                  {' '}
                  box bocor
                </tspan>
              </text>
              <text x="16" y="72" fill="#991b1b" fontFamily="var(--font-body)" fontSize="9.2">
                Struk Rp 350rb tanpa mutasi
              </text>
              <g className="vd-stamp">
                <g transform="translate(130 98) rotate(-4)">
                  <rect x="-50" y="-11.5" width="100" height="23" rx="3" fill="#b91c1c" />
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
                    KUOTA BOCOR
                  </text>
                </g>
              </g>
            </>
          )}
        </g>
      </g>

      <g className="vd-outcome-card">
        <g transform="translate(494 176) rotate(-1)" filter="url(#vd-paper-top)">
          <path
            d={SERRATED_196}
            fill={agentEnabled ? '#fff7f7' : '#ffffff'}
            stroke={agentEnabled ? '#fca5a5' : '#cbd5e1'}
            strokeWidth="1.1"
          />
          {agentEnabled ? (
            <>
              <text x="16" y="26" fill="#991b1b" fontFamily="var(--font-body)" fontSize="10" fontWeight="700">
                Budi S. · Rp 350.000
              </text>
              <text x="16" y="45" fill="#7f1d1d" fontFamily="var(--font-body)" fontSize="9.2">
                Mutasi Rp 0 · Tinjau 1-per-1
              </text>
              <g className="vd-stamp">
                <g transform="translate(134 78) rotate(3)">
                  <rect x="-44" y="-11.5" width="88" height="23" rx="3" fill="#b91c1c" />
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
                    TAHAN 1×1
                  </text>
                </g>
              </g>
            </>
          ) : (
            <>
              <text x="16" y="26" fill="#0f172a" fontFamily="var(--font-body)" fontSize="10" fontWeight="700">
                Mbak Nadia · Rp 225.000
              </text>
              <text x="16" y="45" fill="#475569" fontFamily="var(--font-body)" fontSize="9.2">
                Pembeli sah terpaksa ditolak
              </text>
              <g className="vd-stamp">
                <g transform="translate(134 78) rotate(3)">
                  <rect x="-44" y="-11.5" width="88" height="23" rx="3" fill="#0f172a" />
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
                    SLOT HABIS
                  </text>
                </g>
              </g>
            </>
          )}
        </g>
      </g>
    </>
  )
}
