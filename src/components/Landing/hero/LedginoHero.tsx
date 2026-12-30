import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { HERO_BRIEFS, STAGE_NODES } from './heroData'
import type { StageNode } from './heroData'
import { HeroIsometricScene } from './HeroIsometricScene'
import { HeroLedgerSlip } from './HeroLedgerSlip'
import { useSectionReveal } from '../../../hooks/useSectionReveal'
import { SplitText } from '../../ui/text-animations/SplitText'

gsap.registerPlugin(ScrollTrigger)

export function LedginoHero() {
  const [briefIndex, setBriefIndex] = useState(0)
  const [isPaused, setIsPaused] = useState(false)
  const [isCardHovered, setIsCardHovered] = useState(false)
  const [hoveredStage, setHoveredStage] = useState<number | null>(null)
  const [scrollStage, setScrollStage] = useState<number | null>(null)
  const [heroOffscreen, setHeroOffscreen] = useState(false)

  const sectionRef = useRef<HTMLElement | null>(null)
  const sceneWrapRef = useRef<HTMLDivElement | null>(null)
  const traceRefs = useRef<Array<SVGPathElement | null>>([])

  useSectionReveal(sectionRef, { immediate: true, delay: 0.46, stagger: 0.13 })

  // Pause all 40+ Hero SVG CSS animations automatically when scrolled past the Hero
  useEffect(() => {
    const el = sectionRef.current
    if (!el) return
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0]
        if (entry) setHeroOffscreen(!entry.isIntersecting)
      },
      { rootMargin: '120px 0px' },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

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

  // GSAP ScrollTrigger scrub: unwinds smoothly when scrolling back to top
  useLayoutEffect(() => {
    const el = sectionRef.current
    if (!el) return

    const mm = gsap.matchMedia()

    mm.add(
      {
        all: '(min-width: 0px)',
        reduceMotion: '(prefers-reduced-motion: reduce)',
      },
      (context) => {
        const { reduceMotion } = context.conditions ?? {}
        const legs = traceRefs.current.filter(
          (node): node is SVGPathElement => node !== null,
        )

        if (reduceMotion) {
          if (legs.length) gsap.set(legs, { strokeDashoffset: 1 })
          return
        }

        let lastDiscrete: number | null = null
        const tl = gsap.timeline({
          scrollTrigger: {
            id: 'hero-scroll-scrub',
            trigger: el,
            start: 'top top',
            end: 'bottom top',
            scrub: 0.35,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              const p = self.progress
              const stageIdx =
                p > 0.04
                  ? Math.min(
                      STAGE_NODES.length - 1,
                      Math.max(
                        0,
                        Math.floor(((p - 0.04) / 0.86) * STAGE_NODES.length),
                      ),
                    )
                  : null

              if (stageIdx !== lastDiscrete) {
                lastDiscrete = stageIdx
                setScrollStage(stageIdx)
              }
            },
          },
        })

        if (sceneWrapRef.current) {
          tl.to(sceneWrapRef.current, { y: -18, ease: 'none', duration: 1 }, 0)
        }
        if (legs.length) {
          tl.fromTo(
            legs,
            { strokeDashoffset: 1 },
            {
              strokeDashoffset: 0,
              duration: 0.22,
              stagger: 0.2,
              ease: 'power1.out',
            },
            0.02,
          )
        }

        return () => {
          tl.kill()
        }
      },
      sectionRef,
    )

    return () => {
      mm.revert()
    }
  }, [])

  const activeHighlight = hoveredStage ?? scrollStage

  function handleHoverStage(idx: number | null, briefIdx?: number) {
    setHoveredStage(idx)
    if (briefIdx !== undefined) setBriefIndex(briefIdx)
  }

  function handleNodeClick(node: StageNode) {
    setBriefIndex(node.briefIndex)
  }

  return (
    <section
      ref={sectionRef}
      aria-labelledby="hero-title"
      className={`bg-surface pt-6 lg:pt-8 ${heroOffscreen ? 'ledgino-hero-offscreen' : ''}`}
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        {/* 1. Full-width 2-line architectural display headline (GPU-only SplitText per-word rise) */}
        <div className="pb-5 lg:pb-7">
          <h1
            id="hero-title"
            className="font-display text-[clamp(2.35rem,5.8vw,4.9rem)] font-medium leading-[1.06] tracking-[-0.035em] text-ink"
          >
            <SplitText
              text="Cocokkan struk bank."
              immediate
              delay={0.12}
              stagger={0.095}
              duration={1.15}
              className="block"
            />
            <span
              className="block"
              style={{
                color:
                  'color-mix(in srgb, var(--ink-primary) 50%, transparent)',
              }}
            >
              <SplitText
                text="Sebelum kuota dapur terpotong."
                immediate
                delay={0.34}
                stagger={0.095}
                duration={1.15}
              />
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
            <p
              data-reveal
              className="max-w-[44ch] text-base leading-relaxed text-ink-muted"
            >
              Ledgino membaca foto bukti bayar, mencocokkan mutasi bank, dan
              menahan pesanan bermasalah agar pemilik usaha memutuskan alokasi
              kuota dengan tenang.
            </p>

            <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <Link
                to="/login"
                data-reveal
                className="hero-cta-primary group inline-flex min-h-11 items-center justify-between gap-2 bg-ink px-4 py-2.5 text-sm font-medium text-white transition-colors"
              >
                <span className="relative z-10">Daftar Sekarang</span>
                <ArrowRight
                  className="relative z-10 size-4 transition-transform duration-300 group-hover:translate-x-0.5"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </Link>

              <a
                href="#cara-kerja"
                data-reveal
                className="group inline-flex min-h-11 items-center justify-between gap-2 border border-hairline bg-surface px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-subtle"
              >
                <span>Lihat Cara Kerja</span>
                <ArrowRight
                  className="size-4 text-ink-muted transition-transform duration-300 group-hover:translate-x-0.5 group-hover:text-ink"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </a>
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
