import { useRef } from 'react'
import { useVerificationDeskMotion } from '@/hooks/landing/useVerificationDeskMotion'
import {
  SERRATED_150,
  SERRATED_156,
  SERRATED_160,
} from '@/lib/landing/verificationPaths'
import { VerificationGateStage } from './VerificationGateStage'
import { VerificationOutcomeStage } from './VerificationOutcomeStage'

interface VerificationDeskVisualProps {
  agentEnabled: boolean
}

// Refined 3-stage Tactile Paper & Stamp verification flowchart synced with scroll entry and agentEnabled toggle
export function VerificationDeskVisual({
  agentEnabled,
}: VerificationDeskVisualProps) {
  const svgRef = useRef<SVGSVGElement | null>(null)
  useVerificationDeskMotion(svgRef, agentEnabled)

  return (
    <div className="bg-canvas px-3 py-5 sm:px-6 sm:py-7">
      <svg
        ref={svgRef}
        viewBox="0 0 720 306"
        className="mx-auto block h-auto w-full max-w-[1020px] select-none"
        role="img"
        aria-label={
          agentEnabled
            ? 'Diagram alur verifikasi Ledgino: 4 foto struk disaring melalui rekonsiliasi bank sehingga 17 box sah siap disetujui pemilik dan 1 struk editan Rp 350.000 ditahan 1-per-1.'
            : 'Diagram alur pencatatan manual tanpa Agen AI: 4 foto struk langsung masuk dapur tanpa cek bank sehingga 8 box bocor dan pembeli sah terpaksa ditolak.'
        }
      >
        <defs>
          <filter id="vd-paper" x="-14%" y="-14%" width="132%" height="136%">
            <feDropShadow
              dx="0"
              dy="4"
              stdDeviation="4"
              floodColor="#0f172a"
              floodOpacity="0.075"
            />
          </filter>
          <filter id="vd-paper-top" x="-16%" y="-16%" width="136%" height="140%">
            <feDropShadow
              dx="0"
              dy="7"
              stdDeviation="6"
              floodColor="#0f172a"
              floodOpacity="0.11"
            />
          </filter>
        </defs>

        {/* Aligned stage headers across all 3 columns */}
        <g
          fill="#64748b"
          fontFamily="var(--font-body)"
          fontSize="9.5"
          fontWeight="600"
          letterSpacing="0.04em"
        >
          <text x="34" y="24">
            01 · Struk masuk
          </text>
          <text x="266" y="24">
            {agentEnabled ? '02 · Rekonsiliasi bank' : '02 · Catat manual'}
          </text>
          <text x="494" y="24">
            {agentEnabled ? '03 · Usulan pemilik' : '03 · Dampak kuota'}
          </text>
        </g>

        {/* Stage 01 (left): fanned receipt stack + flagged slip */}
        <g transform="translate(34 44) rotate(-3.5)" filter="url(#vd-paper)">
          <path d={SERRATED_150} fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1" />
          <text x="14" y="21" fill="#64748b" fontFamily="var(--font-body)" fontSize="8.8" fontWeight="600">
            Mbak Nadia · 5 box
          </text>
        </g>

        <g transform="translate(42 66) rotate(-1)" filter="url(#vd-paper)">
          <path d={SERRATED_150} fill="#ffffff" stroke="#cbd5e1" strokeWidth="1" />
          <text x="14" y="21" fill="#475569" fontFamily="var(--font-body)" fontSize="8.8" fontWeight="600">
            Pak Hendra · 6 box
          </text>
        </g>

        <g transform="translate(46 92) rotate(1)" filter="url(#vd-paper-top)">
          <path d={SERRATED_156} fill="#ffffff" stroke="#cbd5e1" strokeWidth="1" />
          <text x="14" y="22" fill="#64748b" fontFamily="var(--font-body)" fontSize="8.2" fontWeight="600">
            07:59 · Kloter Pagi
          </text>
          <text x="14" y="42" fill="#0f172a" fontFamily="var(--font-body)" fontSize="11" fontWeight="600">
            Ibu Ratna · 6 box
          </text>
          <text x="14" y="64" fill="#0f172a" fontFamily="var(--font-head)" fontSize="16" fontWeight="700">
            Rp 270.000
          </text>
          <line x1="14" y1="77" x2="142" y2="77" stroke="#e2e8f0" strokeWidth="1" strokeDasharray="3 3" />
          <text x="14" y="92" fill="#64748b" fontFamily="var(--font-body)" fontSize="8.4">
            3 pesanan sah · 17 box
          </text>
        </g>

        <g transform="translate(38 214) rotate(-1.5)" filter="url(#vd-paper-top)">
          <path d={SERRATED_160} fill="#fff7f7" stroke="#fca5a5" strokeWidth="1.1" />
          <text x="14" y="22" fill="#991b1b" fontFamily="var(--font-body)" fontSize="9.5" fontWeight="600">
            Budi S. · 8 box
          </text>
          <text x="14" y="43" fill="#b91c1c" fontFamily="var(--font-head)" fontSize="14.5" fontWeight="700">
            Rp 350.000
          </text>
        </g>

        {/* Flow connectors (Stage 01 -> Stage 02) */}
        <path
          d="M 206 144 C 232 144, 238 144, 264 144"
          fill="none"
          stroke="#94a3b8"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <circle cx="206" cy="144" r="2.6" fill="#94a3b8" />
        <circle cx="264" cy="144" r="2.6" fill="#94a3b8" />

        <path
          d="M 200 242 C 232 242, 236 190, 264 190"
          fill="none"
          stroke="#dc2626"
          strokeWidth="1.35"
          strokeDasharray="4 4"
          strokeLinecap="round"
        />
        <circle cx="200" cy="242" r="2.6" fill="#dc2626" />
        <circle cx="264" cy="190" r="2.6" fill="#dc2626" />

        <VerificationGateStage agentEnabled={agentEnabled} />
        <VerificationOutcomeStage agentEnabled={agentEnabled} />
      </svg>
    </div>
  )
}
