import { useLayoutEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

interface VerificationDeskVisualProps {
  agentEnabled: boolean
}

const SERRATED_150 =
  'M 0 0 H 150 V 104 L 143 100 L 136 104 L 129 100 L 122 104 L 115 100 L 108 104 L 101 100 L 94 104 L 87 100 L 80 104 L 73 100 L 66 104 L 59 100 L 52 104 L 45 100 L 38 104 L 31 100 L 24 104 L 17 100 L 10 104 L 0 100 Z'

const SERRATED_156 =
  'M 0 0 H 156 V 108 L 149 104 L 142 108 L 135 104 L 128 108 L 121 104 L 114 108 L 107 104 L 100 108 L 93 104 L 86 108 L 79 104 L 72 108 L 65 104 L 58 108 L 51 104 L 44 108 L 37 104 L 30 108 L 23 104 L 16 108 L 9 104 L 0 108 Z'

const SERRATED_160 =
  'M 0 0 H 160 V 64 L 153 60 L 146 64 L 139 60 L 132 64 L 125 60 L 118 64 L 111 60 L 104 64 L 97 60 L 90 64 L 83 60 L 76 64 L 69 60 L 62 64 L 55 60 L 48 64 L 41 60 L 34 64 L 27 60 L 20 64 L 13 60 L 6 64 L 0 60 Z'

const SERRATED_196 =
  'M 0 0 H 196 V 106 L 189 102 L 182 106 L 175 102 L 168 106 L 161 102 L 154 106 L 147 102 L 140 106 L 133 102 L 126 106 L 119 102 L 112 106 L 105 102 L 98 106 L 91 102 L 84 106 L 77 102 L 70 106 L 63 102 L 56 106 L 49 102 L 42 106 L 35 102 L 28 106 L 21 102 L 14 106 L 7 102 L 0 106 Z'

// Refined 3-stage Tactile Paper & Stamp verification flowchart synced with scroll entry and agentEnabled toggle
export function VerificationDeskVisual({
  agentEnabled,
}: VerificationDeskVisualProps) {
  const svgRef = useRef<SVGSVGElement | null>(null)
  const hasPlayedRef = useRef(false)

  useLayoutEffect(() => {
    const svg = svgRef.current
    if (!svg) return

    const mm = gsap.matchMedia()
    mm.add(
      {
        all: '(min-width: 0px)',
        reduceMotion: '(prefers-reduced-motion: reduce)',
      },
      (context) => {
        const { reduceMotion } = context.conditions ?? {}
        if (reduceMotion) return

        const gate = svg.querySelector('.vd-gate')
        const cards = svg.querySelectorAll('.vd-outcome-card')
        const stamps = svg.querySelectorAll('.vd-stamp')
        const curves = svg.querySelectorAll<SVGPathElement>('.vd-curve')

        const buildTimeline = (isToggle: boolean) => {
          const tl = gsap.timeline({ defaults: { overwrite: 'auto' } })
          const s = isToggle ? 0.65 : 1

          curves.forEach((path) => {
            const len = path.getTotalLength()
            gsap.set(path, { strokeDasharray: len, strokeDashoffset: len })
          })

          if (gate) {
            tl.fromTo(
              gate,
              { y: 14, opacity: 0.6 },
              { y: 0, opacity: 1, duration: 0.72 * s, ease: 'expo.out' },
              0,
            )
          }

          if (curves.length) {
            tl.to(
              curves,
              {
                strokeDashoffset: 0,
                duration: 0.82 * s,
                stagger: 0.14 * s,
                ease: 'power2.out',
                onComplete: () => {
                  curves.forEach((path) => {
                    if (path.dataset.dashed === 'true') {
                      path.style.strokeDasharray = '4 4'
                    } else {
                      path.style.strokeDasharray = ''
                    }
                    path.style.strokeDashoffset = ''
                  })
                },
              },
              0.16 * s,
            )
          }

          if (cards.length) {
            tl.fromTo(
              cards,
              { x: -16, opacity: 0 },
              {
                x: 0,
                opacity: 1,
                duration: 0.76 * s,
                stagger: 0.16 * s,
                ease: 'expo.out',
              },
              0.3 * s,
            )
          }

          if (stamps.length) {
            tl.fromTo(
              stamps,
              { scale: 1.22, opacity: 0 },
              {
                scale: 1,
                opacity: 1,
                duration: 0.54 * s,
                stagger: 0.18 * s,
                ease: 'back.out(1.4)',
                transformOrigin: 'center center',
              },
              0.68 * s,
            )
          }

          return tl
        }

        if (hasPlayedRef.current) {
          const tl = buildTimeline(true)
          return () => {
            tl.kill()
          }
        }

        const tl = buildTimeline(false)
        tl.pause(0)
        const st = ScrollTrigger.create({
          trigger: svg,
          start: 'top 76%',
          once: true,
          onEnter: () => {
            hasPlayedRef.current = true
            tl.play(0)
          },
        })

        return () => {
          st.kill()
          tl.kill()
        }
      },
      svgRef,
    )

    return () => {
      mm.revert()
    }
  }, [agentEnabled])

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

        {/* === ALIGNED STAGE HEADERS (clean baseline across all 3 columns) === */}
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

        {/* === STAGE 01 (LEFT): FANNED RECEIPT STACK + FLAGGED SLIP === */}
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

        {/* === CLEAN GEOMETRIC FLOW CONNECTORS (STAGE 01 -> STAGE 02) === */}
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

        {/* === STAGE 02 (CENTER): ARCHITECTURAL LEDGER RECONCILIATION FOLIO (zero neon slop) === */}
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

        {/* === CLEAN SYMMETRICAL CONNECTORS (STAGE 02 -> STAGE 03) === */}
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

        {/* === STAGE 03 TOP: CLEAN QUOTA TICKET + SOLID STAMP === */}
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

        {/* === STAGE 03 BOTTOM: CLEAN HELD / REJECTED SLIP + SOLID STAMP === */}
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
      </svg>
    </div>
  )
}
