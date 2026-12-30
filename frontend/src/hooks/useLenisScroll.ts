import { useEffect } from 'react'
import Lenis from 'lenis'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

type LenisWindow = Window & { __ledginoLenis?: Lenis }

// Smoothly scroll to a landing section without writing #hash into the URL
export function scrollToSection(sectionId: string) {
  const dest = document.getElementById(sectionId)
  if (!dest) return

  const lenis = (window as LenisWindow).__ledginoLenis
  if (lenis) {
    lenis.scrollTo(dest, { offset: -12, duration: 1.1 })
    return
  }

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  dest.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' })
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

// Smooth scroll across landing page synced directly with GSAP ScrollTrigger
export function useLenisScroll() {
  useEffect(() => {
    // Route same-page anchor clicks (#masalah, #cara-kerja, etc.) cleanly without #hash in URL
    const onAnchorClick = (e: MouseEvent) => {
      const target = (e.target as HTMLElement | null)?.closest('a[href^="#"]')
      if (!target) return
      const hash = target.getAttribute('href')
      if (!hash || hash === '#') return
      const id = hash.slice(1)
      if (!document.getElementById(id)) return
      e.preventDefault()
      scrollToSection(id)
    }

    document.addEventListener('click', onAnchorClick)

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return () => {
        document.removeEventListener('click', onAnchorClick)
      }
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

    // Single centralized ScrollTrigger refresh once Inter Variable fonts finish loading
    let mounted = true
    document.fonts?.ready.then(() => {
      if (mounted) ScrollTrigger.refresh()
    })

    // Expose active instance on window for programmatic section jumps
    ;(window as LenisWindow).__ledginoLenis = lenis

    return () => {
      mounted = false
      document.removeEventListener('click', onAnchorClick)
      delete (window as LenisWindow).__ledginoLenis
      gsap.ticker.remove(onTick)
      lenis.destroy()
    }
  }, [])
}
