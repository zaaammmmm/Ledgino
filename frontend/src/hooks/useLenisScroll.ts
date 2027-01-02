import { useEffect } from 'react'
import type Lenis from 'lenis'

type LenisWindow = Window & { __ledginoLenis?: Lenis }

export const ENSURE_LANDING_SECTIONS_EVENT = 'ledgino:ensure-landing-sections'

function scrollElementIntoView(dest: HTMLElement) {
  const lenis = (window as LenisWindow).__ledginoLenis
  if (lenis) {
    lenis.scrollTo(dest, { offset: -12, duration: 1.1 })
    return
  }

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  dest.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' })
}

// Smoothly scroll to a landing section without writing #hash into the URL
export function scrollToSection(sectionId: string) {
  window.dispatchEvent(new Event(ENSURE_LANDING_SECTIONS_EVENT))
  const dest = document.getElementById(sectionId)
  if (dest) {
    scrollElementIntoView(dest)
    return
  }

  // Wait briefly for deferred lazy section to mount when jumping from top nav
  let attempts = 0
  const retry = () => {
    const target = document.getElementById(sectionId)
    if (target) {
      scrollElementIntoView(target)
      return
    }
    if (attempts < 15) {
      attempts += 1
      window.setTimeout(retry, 60)
    }
  }
  window.setTimeout(retry, 40)
}

export function scrollToTop() {
  const lenis = (window as LenisWindow).__ledginoLenis
  if (lenis) {
    lenis.scrollTo(0, { duration: 1.0 })
    return
  }

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' })
}

// Smooth scroll across landing page synced directly with GSAP ScrollTrigger (loaded lazily on desktop)
export function useLenisScroll() {
  useEffect(() => {
    // Route same-page anchor clicks (#masalah, #cara-kerja, etc.) cleanly without #hash in URL
    const onAnchorClick = (e: MouseEvent) => {
      const target = (e.target as HTMLElement | null)?.closest('a[href^="#"]')
      if (!target) return
      const hash = target.getAttribute('href')
      if (!hash || hash === '#') return
      const id = hash.slice(1)
      if (!id) return
      e.preventDefault()
      scrollToSection(id)
    }

    document.addEventListener('click', onAnchorClick)

    // Keep native hardware-accelerated touch scroll on mobile/coarse pointers and reduced-motion devices
    if (
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      window.matchMedia('(pointer: coarse)').matches
    ) {
      return () => {
        document.removeEventListener('click', onAnchorClick)
      }
    }

    let cancelled = false
    let started = false
    let cleanupMotion: (() => void) | null = null

    const initSmoothScroll = async () => {
      if (started || cancelled) return
      started = true
      const [{ default: LenisCtor }, { gsap }, { ScrollTrigger }] =
        await Promise.all([
          import('lenis'),
          import('gsap'),
          import('gsap/ScrollTrigger'),
        ])
      if (cancelled) return

      gsap.registerPlugin(ScrollTrigger)
      const lenis = new LenisCtor({
        lerp: 0.1,
        smoothWheel: true,
        touchMultiplier: 1.4,
      })

      lenis.on('scroll', ScrollTrigger.update)

      const onTick = (time: number) => {
        lenis.raf(time * 1000)
      }

      gsap.ticker.add(onTick)
      gsap.ticker.lagSmoothing(0)

      document.fonts?.ready.then(() => {
        if (!cancelled) ScrollTrigger.refresh()
      })

      ;(window as LenisWindow).__ledginoLenis = lenis

      cleanupMotion = () => {
        delete (window as LenisWindow).__ledginoLenis
        gsap.ticker.remove(onTick)
        lenis.destroy()
      }
    }

    const triggerSmoothScroll = () => {
      window.removeEventListener('pointermove', triggerSmoothScroll)
      window.removeEventListener('wheel', triggerSmoothScroll)
      window.removeEventListener('scroll', triggerSmoothScroll)
      window.removeEventListener('keydown', triggerSmoothScroll)
      void initSmoothScroll()
    }

    if (window.scrollY > 0) {
      void initSmoothScroll()
    } else {
      window.addEventListener('pointermove', triggerSmoothScroll, { passive: true })
      window.addEventListener('wheel', triggerSmoothScroll, { passive: true })
      window.addEventListener('scroll', triggerSmoothScroll, { passive: true })
      window.addEventListener('keydown', triggerSmoothScroll, { passive: true })
    }

    return () => {
      cancelled = true
      window.removeEventListener('pointermove', triggerSmoothScroll)
      window.removeEventListener('wheel', triggerSmoothScroll)
      window.removeEventListener('scroll', triggerSmoothScroll)
      window.removeEventListener('keydown', triggerSmoothScroll)
      document.removeEventListener('click', onAnchorClick)
      cleanupMotion?.()
    }
  }, [])
}
