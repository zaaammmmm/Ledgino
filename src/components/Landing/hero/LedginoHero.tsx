import { useEffect, useRef, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { clamp, driveSection, easeOutCubic, range } from '../../../lib/scrollEngine'
import { HERO_BRIEFS, STAGE_NODES } from './heroData'
import type { StageNode } from './heroData'
import { HeroIsometricScene } from './HeroIsometricScene'
import { HeroLedgerSlip } from './HeroLedgerSlip'

export function LedginoHero() {
  const [briefIndex, setBriefIndex] = useState(0)
  const [isPaused, setIsPaused] = useState(false)
  const [isCardHovered, setIsCardHovered] = useState(false)
  const [hoveredStage, setHoveredStage] = useState<number | null>(null)
  const [scrollStage, setScrollStage] = useState<number | null>(null)

  const sectionRef = useRef<HTMLElement | null>(null)
  const sceneWrapRef = useRef<HTMLDivElement | null>(null)
  const traceRefs = useRef<Array<SVGPathElement | null>>([])

  const tickerPaused = isPaused || isCardHovered

  // Auto-advance ledger slip every 7s; pauses on hover, manual toggle, or reduced motion
  useEffect(() => {
    if (tickerPaused) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = window.setInterval(() => {
      setBriefIndex((prev) => (prev + 1) % HERO_BRIEFS.length)
    }, 7000)
    return () => window.clearInterval(timer)
  }, [briefIndex, tickerPaused])

  // Scrolltide single rAF scroll moment:
  // 0.00-0.88  audit trace inks across the 4 isometric conveyor legs
  // 0.00-1.00  subtle vertical parallax lift on the isometric scene
  useEffect(() => {
    const el = sectionRef.current
    if (!el) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let lastDiscrete: number | null = null

    return driveSection(el, (p) => {
      const legs = traceRefs.current
      const u = range(p, 0.02, 0.86) * legs.length
      for (let i = 0; i < legs.length; i++) {
        const path = legs[i]
        if (!path) continue
        const k = easeOutCubic(clamp(u - i))
        path.style.strokeDashoffset = String(1 - k)
      }

      if (sceneWrapRef.current && !reduced) {
        sceneWrapRef.current.style.transform = `translate3d(0, ${(-p * 18).toFixed(2)}px, 0)`
      }

      // Keep all 5 stations grounded at scrollY = 0; activate stage highlight only once scrolling starts
      const stageIdx =
        p > 0.04
          ? clamp(
              Math.floor(range(p, 0.04, 0.9) * STAGE_NODES.length),
              0,
              STAGE_NODES.length - 1,
            )
          : null

      if (stageIdx !== lastDiscrete) {
        lastDiscrete = stageIdx
        setScrollStage(stageIdx)
      }
    })
  }, [])

  const activeHighlight = hoveredStage ?? scrollStage

  function handleHoverStage(idx: number | null, briefIdx?: number) {
    setHoveredStage(idx)
    if (briefIdx !== undefined) setBriefIndex(briefIdx)
  }

  function handleNodeClick(node: StageNode) {
    setBriefIndex(node.briefIndex)
    const target = document.querySelector(node.targetHash)
    target?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <section
      ref={sectionRef}
      aria-labelledby="hero-title"
      className="bg-surface pt-6 lg:pt-8"
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        {/* 1. Full-width 2-line architectural display headline (aifordevs.org rhythm) */}
        <div className="pb-5 lg:pb-7">
          <h1
            id="hero-title"
            className="font-display text-[clamp(2.35rem,5.8vw,4.9rem)] font-medium leading-[1.0] tracking-[-0.035em] text-ink"
          >
            <span className="block">Cocokkan struk bank.</span>
            <span
              className="block"
              style={{
                color: 'color-mix(in srgb, var(--ink-primary) 50%, transparent)',
              }}
            >
              Sebelum kuota dapur terpotong.
            </span>
          </h1>
        </div>

        {/* 2. Layered Architectural Stage Grid */}
        <div className="relative grid grid-cols-1 gap-4 lg:min-h-[540px] lg:grid-cols-12 lg:grid-rows-[auto_1fr_auto] lg:gap-0">
          <HeroIsometricScene
            sceneWrapRef={sceneWrapRef}
            traceRefs={traceRefs}
            activeHighlight={activeHighlight}
            onHoverStage={handleHoverStage}
            onSelectNode={handleNodeClick}
          />

          {/* Top-left White Editorial Cutout (.heroIntro) */}
          <div className="order-2 bg-surface pt-2 lg:z-10 lg:order-none lg:col-[1/span_5] lg:row-[1/2] lg:pt-0 lg:pr-6 lg:pb-6 xl:col-[1/span_4]">
            <p className="max-w-[44ch] text-base leading-relaxed text-ink-muted">
              Ledgino membaca foto bukti bayar, mencocokkan mutasi bank, dan
              menahan pesanan bermasalah agar pemilik usaha memutuskan alokasi
              kuota dengan tenang.
            </p>

            <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <Link
                to="/login"
                className="hero-cta-primary group inline-flex min-h-11 items-center justify-between gap-2 bg-ink px-4 py-2.5 text-sm font-medium text-white transition-colors"
              >
                <span className="relative z-10">Coba Akun Demo</span>
                <ArrowRight
                  className="relative z-10 size-4 transition-transform duration-300 group-hover:translate-x-0.5"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </Link>

              <Link
                to="/preview"
                className="group inline-flex min-h-11 items-center justify-between gap-2 border border-hairline bg-surface px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-subtle"
              >
                <span>Lihat Tinjauan</span>
                <ArrowRight
                  className="size-4 text-ink-muted transition-transform duration-300 group-hover:translate-x-0.5 group-hover:text-ink"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </Link>
            </div>
          </div>

          <HeroLedgerSlip
            briefIndex={briefIndex}
            isPaused={isPaused}
            tickerPaused={tickerPaused}
            onSelectBrief={setBriefIndex}
            onTogglePause={() => setIsPaused((prev) => !prev)}
            onHoverChange={setIsCardHovered}
          />
        </div>
      </div>

      {/* Stippled architectural divider band (aifordevs.org --paper rhythm) */}
      <div
        aria-hidden="true"
        className="hero-stipple-band mt-6 h-12 border-y border-hairline lg:mt-8 lg:h-16"
      />
    </section>
  )
}
