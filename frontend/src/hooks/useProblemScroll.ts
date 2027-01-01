import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type Lenis from 'lenis'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { PROBLEM_LAYERS } from '@/data/landingProblem'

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
  const stickyVisualRef = useRef<HTMLDivElement | null>(null)
  const mobileCardRefs = useRef<Array<HTMLDivElement | null>>([])
  const evidenceRef = useRef<HTMLDivElement | null>(null)
  const activeIdxRef = useRef(0)
  const desktopTriggerRef = useRef<ScrollTrigger | null>(null)

  useEffect(() => {
    const mqCompact = window.matchMedia('(max-width: 1023px)')
    const onCompact = (e: MediaQueryListEvent) => setIsCompact(e.matches)
    mqCompact.addEventListener('change', onCompact)
    return () => {
      mqCompact.removeEventListener('change', onCompact)
    }
  }, [])

  // Smooth jump when user clicks 01 / 02 / 03 tabs (mobile or desktop)
  const scrollToLayer = useCallback((idx: number) => {
    const lenis = (window as unknown as { __ledginoLenis?: Lenis }).__ledginoLenis
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const scrollBehavior: ScrollBehavior = reduced ? 'auto' : 'smooth'

    if (window.matchMedia('(min-width: 1024px)').matches) {
      const st = desktopTriggerRef.current
      if (st) {
        const layerCount = PROBLEM_LAYERS.length
        const targetProgress = (idx + 0.15) / layerCount
        const targetY = st.start + (st.end - st.start) * targetProgress
        if (lenis && !reduced) {
          lenis.scrollTo(targetY, { duration: 0.75 })
        } else {
          window.scrollTo({ top: targetY, behavior: scrollBehavior })
        }
        return
      }
    }

    const card = mobileCardRefs.current[idx]
    if (card) {
      const stickyH = stickyVisualRef.current?.offsetHeight ?? 280
      const targetOffset = -(stickyH + 16)
      if (lenis && !reduced) {
        lenis.scrollTo(card, { offset: targetOffset, duration: 0.75 })
      } else {
        const y = card.getBoundingClientRect().top + window.scrollY + targetOffset
        window.scrollTo({ top: y, behavior: scrollBehavior })
      }
    }
  }, [])

  // GSAP ScrollTrigger: desktop pins cleanly with lighter distance; mobile uses contiguous thresholds
  useLayoutEffect(() => {
    const section = sectionRef.current
    const stage = stageRef.current
    const explorer = explorerRef.current
    if (!section || !stage || !explorer) return

    const mm = gsap.matchMedia()
    const layerCount = PROBLEM_LAYERS.length

    const setLayer = (nextIdx: number) => {
      if (nextIdx !== activeIdxRef.current) {
        activeIdxRef.current = nextIdx
        setActiveIdx(nextIdx)
      }
    }

    const syncDesktopProgress = (p: number) => {
      const clamped = Math.min(0.9999, Math.max(0, p))
      const nextIdx = Math.min(layerCount - 1, Math.floor(clamped * layerCount))
      setLayer(nextIdx)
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
            stage.offsetHeight <= window.innerHeight - 48 ? stage : explorer
          const shouldPin = !reduceMotion

          const st = ScrollTrigger.create({
            id: 'problem-layers-desktop',
            trigger: pinTarget,
            start: shouldPin ? 'center center' : 'top 55%',
            end: shouldPin
              ? () => `+=${Math.round(window.innerHeight * 1.25)}`
              : 'bottom 45%',
            pin: shouldPin,
            pinSpacing: shouldPin,
            anticipatePin: shouldPin ? 1 : 0,
            scrub: 0.35,
            invalidateOnRefresh: true,
            onUpdate: (self) => syncDesktopProgress(self.progress),
            onRefresh: (self) => syncDesktopProgress(self.progress),
          })

          desktopTriggerRef.current = st
          syncDesktopProgress(st.progress)
          cleanups.push(() => {
            desktopTriggerRef.current = null
            st.kill()
          })
        } else {
          // Mobile & tablet (<1024px): contiguous trigger band right beneath sticky visual (zero dead zone)
          mobileCardRefs.current.forEach((cardEl, idx) => {
            if (!cardEl) return
            const st = ScrollTrigger.create({
              id: `problem-layer-mobile-${idx}`,
              trigger: cardEl,
              start: 'top 56%',
              end: 'bottom 56%',
              invalidateOnRefresh: true,
              onEnter: () => setLayer(idx),
              onEnterBack: () => setLayer(idx),
            })
            cleanups.push(() => st.kill())
          })
        }

        if (!reduceMotion && evidenceRef.current) {
          const rows = evidenceRef.current.querySelectorAll('.evidence-ledger-row')
          if (rows.length) {
            const tween = gsap.from(rows, {
              y: 26,
              autoAlpha: 0,
              duration: 1.05,
              stagger: 0.13,
              ease: 'expo.out',
              clearProps: 'transform,opacity,visibility',
              scrollTrigger: {
                id: 'problem-evidence-reveal',
                trigger: evidenceRef.current,
                start: 'top 76%',
                once: true,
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

    return () => {
      mm.revert()
    }
  }, [])

  return {
    activeIdx,
    isCompact,
    sectionRef,
    stageRef,
    explorerRef,
    stickyVisualRef,
    mobileCardRefs,
    evidenceRef,
    scrollToLayer,
  }
}
