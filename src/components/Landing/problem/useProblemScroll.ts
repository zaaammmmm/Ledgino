import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { PROBLEM_LAYERS } from './problemData'

gsap.registerPlugin(ScrollTrigger)

export function useProblemScroll() {
  const [activeIdx, setActiveIdx] = useState(0)
  const [isCompact, setIsCompact] = useState(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(max-width: 1023px)').matches,
  )

  const sectionRef = useRef<HTMLElement | null>(null)
  const stageRef = useRef<HTMLDivElement | null>(null)
  const explorerRef = useRef<HTMLDivElement | null>(null)
  const progressBarRef = useRef<HTMLDivElement | null>(null)
  const mobileCardRefs = useRef<Array<HTMLDivElement | null>>([])
  const evidenceRef = useRef<HTMLDivElement | null>(null)
  const activeIdxRef = useRef(0)

  useEffect(() => {
    const mqCompact = window.matchMedia('(max-width: 1023px)')
    const onCompact = (e: MediaQueryListEvent) => setIsCompact(e.matches)
    mqCompact.addEventListener('change', onCompact)
    return () => {
      mqCompact.removeEventListener('change', onCompact)
    }
  }, [])

  // GSAP ScrollTrigger: desktop pins stage & scrubs 01->02->03; mobile sticks visual above 3 full scrollable cards
  useLayoutEffect(() => {
    const section = sectionRef.current
    const stage = stageRef.current
    const explorer = explorerRef.current
    if (!section || !stage || !explorer) return

    let mounted = true
    const mm = gsap.matchMedia()
    const layerCount = PROBLEM_LAYERS.length

    const setLayer = (nextIdx: number) => {
      if (nextIdx !== activeIdxRef.current) {
        activeIdxRef.current = nextIdx
        setActiveIdx(nextIdx)
      }
    }

    const syncDesktopProgress = (p: number) => {
      const clamped = Math.min(1, Math.max(0, p))
      const nextIdx = Math.min(
        layerCount - 1,
        Math.floor(clamped * layerCount),
      )
      setLayer(nextIdx)

      const slice = 1 / layerCount
      const localP = Math.min(
        1,
        Math.max(0, (clamped - nextIdx * slice) / slice),
      )
      if (progressBarRef.current) {
        gsap.set(progressBarRef.current, { scaleX: Math.max(0.05, localP) })
      }
    }

    mm.add(
      {
        isDesktop: '(min-width: 1024px)',
        isMobile: '(max-width: 1023px)',
        reduceMotion: '(prefers-reduced-motion: reduce)',
      },
      (context) => {
        const { isDesktop, reduceMotion } = context.conditions ?? {}
        const cleanups: Array<() => void> = []

        if (isDesktop) {
          const pinTarget =
            stage.offsetHeight <= window.innerHeight - 72 ? stage : explorer
          const shouldPin = !reduceMotion

          const st = ScrollTrigger.create({
            id: 'problem-layers-desktop',
            trigger: pinTarget,
            start: shouldPin ? 'top 72px' : 'top 55%',
            end: shouldPin
              ? () => `+=${Math.round(window.innerHeight * 1.95)}`
              : 'bottom 45%',
            pin: shouldPin,
            pinSpacing: shouldPin,
            anticipatePin: shouldPin ? 1 : 0,
            scrub: true,
            invalidateOnRefresh: true,
            onUpdate: (self) => syncDesktopProgress(self.progress),
            onRefresh: (self) => syncDesktopProgress(self.progress),
          })

          syncDesktopProgress(st.progress)
          cleanups.push(() => st.kill())
        } else {
          // Mobile & tablet (<1024px): each full card scrolls cleanly below the sticky 3-layer visual
          mobileCardRefs.current.forEach((cardEl, idx) => {
            if (!cardEl) return
            const st = ScrollTrigger.create({
              id: `problem-layer-mobile-${idx}`,
              trigger: cardEl,
              start: 'top 54%',
              end: 'bottom 44%',
              onEnter: () => setLayer(idx),
              onEnterBack: () => setLayer(idx),
            })
            cleanups.push(() => st.kill())
          })
        }

        // Created AFTER pin spacer so start position accounts for desktop pinSpacing; replays on scroll-back
        if (!reduceMotion && evidenceRef.current) {
          const rows = evidenceRef.current.querySelectorAll('.evidence-ledger-row')
          if (rows.length) {
            const tween = gsap.from(rows, {
              y: 16,
              autoAlpha: 0,
              duration: 0.45,
              stagger: 0.08,
              ease: 'power2.out',
              scrollTrigger: {
                id: 'problem-evidence-replay',
                trigger: evidenceRef.current,
                start: 'top 86%',
                end: 'bottom 12%',
                toggleActions: 'restart none restart reset',
                invalidateOnRefresh: true,
              },
            })
            cleanups.push(() => tween.kill())
          }
        }

        return () => {
          cleanups.forEach((fn) => fn())
        }
      },
      sectionRef,
    )

    document.fonts?.ready.then(() => {
      if (mounted) ScrollTrigger.refresh()
    })

    return () => {
      mounted = false
      mm.revert()
    }
  }, [])

  return {
    activeIdx,
    isCompact,
    sectionRef,
    stageRef,
    explorerRef,
    progressBarRef,
    mobileCardRefs,
    evidenceRef,
  }
}
