import { useEffect } from 'react'
import Lenis from 'lenis'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

// Smooth scroll across landing page synced directly with GSAP ScrollTrigger
export function useLenisScroll() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return
    }

    const lenis = new Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.4,
    })

    lenis.on('scroll', ScrollTrigger.update)

    const onTick = (time: number) => {
      lenis.raf(time * 1000)
    }

    gsap.ticker.add(onTick)
    gsap.ticker.lagSmoothing(0)

    // Route same-page anchor clicks (#masalah, #cara-kerja, etc.) smoothly through Lenis
    const onAnchorClick = (e: MouseEvent) => {
      const target = (e.target as HTMLElement | null)?.closest('a[href^="#"]')
      if (!target) return
      const hash = target.getAttribute('href')
      if (!hash || hash === '#') return
      const dest = document.querySelector(hash)
      if (!dest) return
      e.preventDefault()
      lenis.scrollTo(dest as HTMLElement, { offset: -12, duration: 1.1 })
      window.history.replaceState(null, '', hash)
    }

    document.addEventListener('click', onAnchorClick)

    // Single centralized ScrollTrigger refresh once Inter Variable fonts finish loading
    let mounted = true
    document.fonts?.ready.then(() => {
      if (mounted) ScrollTrigger.refresh()
    })

    // Expose active instance on window for intra-section smooth jumps (e.g., #masalah tabs)
    ;(window as unknown as { __ledginoLenis?: Lenis }).__ledginoLenis = lenis

    return () => {
      mounted = false
      document.removeEventListener('click', onAnchorClick)
      delete (window as unknown as { __ledginoLenis?: Lenis }).__ledginoLenis
      gsap.ticker.remove(onTick)
      lenis.destroy()
    }
  }, [])
}
