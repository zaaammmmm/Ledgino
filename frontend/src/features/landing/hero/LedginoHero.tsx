import { useEffect, useRef, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { HERO_BRIEFS, STAGE_NODES } from '@/data/landingHero'
import type { StageNode } from '@/data/landingHero'
import { scrollToSection } from '@/hooks/useLenisScroll'
import { getViewerAuthState } from '@/lib/auth'
import { HeroIsometricScene } from './HeroIsometricScene'
import { HeroLedgerSlip } from './HeroLedgerSlip'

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

  // Defer GSAP ScrollTrigger scrub until user begins scrolling so initial paint/TBT stays zero-GSAP
  useEffect(() => {
    const el = sectionRef.current
    if (!el) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let cancelled = false
    let initialized = false
    let cleanupGsap: (() => void) | null = null

    const initHeroScrub = async () => {
      if (initialized || cancelled) return
      initialized = true
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([
        import('gsap'),
        import('gsap/ScrollTrigger'),
      ])
      if (cancelled) return

      gsap.registerPlugin(ScrollTrigger)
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

      cleanupGsap = () => mm.revert()
    }

    const onFirstScroll = () => {
      window.removeEventListener('scroll', onFirstScroll)
      void initHeroScrub()
    }

    if (window.scrollY > 0) {
      void initHeroScrub()
    } else {
      window.addEventListener('scroll', onFirstScroll, { passive: true })
    }

    return () => {
      cancelled = true
      window.removeEventListener('scroll', onFirstScroll)
      cleanupGsap?.()
    }
  }, [])

  const activeHighlight = hoveredStage ?? scrollStage
  const viewerState = getViewerAuthState()
  const heroPrimaryCta =
    viewerState === 'authenticated'
      ? { to: '/dashboard', label: 'Buka Dashboard' }
      : viewerState === 'returning'
        ? { to: '/login', label: 'Masuk Buku Kas' }
        : { to: '/login?mode=daftar', label: 'Buat Buku Kas' }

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
      className={`bg-canvas pt-5 pb-6 lg:pt-7 lg:pb-10 ${heroOffscreen ? 'ledgino-hero-offscreen' : ''}`}
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <div className="rounded-[22px] border border-hairline bg-surface p-5 sm:p-7 lg:rounded-[28px] lg:p-10">
          {/* 1. Full-width 2-line display headline (GPU-only SplitText per-word rise) */}
          <div className="pb-5 lg:pb-7">
            <h1
              id="hero-title"
              className="font-display text-[clamp(2.25rem,5.4vw,4.6rem)] font-bold leading-[1.06] tracking-[-0.035em] text-ink"
            >
              <span className="block">Cocokkan struk bank.</span>
              <span
                className="block"
                style={{
                  color:
                    'color-mix(in srgb, var(--ink-primary) 50%, transparent)',
                }}
              >
                Sebelum kuota pesanan terpotong.
              </span>
            </h1>
          </div>

          {/* 2. Layered Stage Grid (exact layout preserved, illustrations untouched) */}
          <div className="relative grid grid-cols-1 gap-4 lg:min-h-[540px] lg:grid-cols-12 lg:grid-rows-[auto_1fr_auto] lg:gap-0">
            <HeroIsometricScene
              sceneWrapRef={sceneWrapRef}
              traceRefs={traceRefs}
              activeHighlight={activeHighlight}
              onHoverStage={handleHoverStage}
              onSelectNode={handleNodeClick}
            />

            {/* Top-left White Editorial Cutout (rounded inner corner matching Hero bezel) */}
            <div className="order-2 bg-surface pt-2 lg:z-10 lg:order-none lg:col-[1/span_5] lg:row-[1/2] lg:rounded-br-[24px] lg:pt-0 lg:pr-6 lg:pb-6 xl:col-[1/span_4]">
              <p className="max-w-[44ch] text-base leading-relaxed text-ink-muted">
                Ledgino membaca foto bukti bayar, mencocokkan mutasi bank, dan
                menahan pesanan bermasalah agar pemilik usaha memutuskan alokasi
                kuota dengan tenang.
              </p>

              <div className="mt-5 grid grid-cols-2 gap-2 sm:flex sm:flex-nowrap sm:items-center sm:gap-2.5">
                <Link
                  to={heroPrimaryCta.to}
                  data-reveal
                  className="nav-btn-wipe t-press inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-ink px-3 text-xs font-semibold whitespace-nowrap text-white no-underline sm:min-h-12 sm:gap-2 sm:px-5 sm:text-sm"
                >
                  <span>{heroPrimaryCta.label}</span>
                  <ArrowRight
                    className="nav-btn-arrow size-3.5 shrink-0 sm:size-4"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                </Link>

                <button
                  type="button"
                  data-reveal
                  onClick={() => scrollToSection('cara-kerja')}
                  className="nav-btn-wipe nav-btn-wipe-soft t-press inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full border border-hairline bg-canvas px-3 text-xs font-semibold whitespace-nowrap text-ink hover:border-accent/40 sm:min-h-12 sm:gap-2 sm:px-5 sm:text-sm"
                >
                  <span>Lihat 3 Skenario</span>
                  <ArrowRight
                    className="nav-btn-arrow size-3.5 shrink-0 text-ink-muted sm:size-4"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                </button>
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
      </div>
    </section>
  )
}
