import { useLayoutEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

export function useWorkflowScroll() {
  const sectionRef = useRef<HTMLElement | null>(null)
  const trackRef = useRef<HTMLDivElement | null>(null)
  const spineFillRef = useRef<HTMLDivElement | null>(null)
  const rowRefs = useRef<Array<HTMLDivElement | null>>([])
  const nodeRefs = useRef<Array<HTMLSpanElement | null>>([])

  useLayoutEffect(() => {
    const section = sectionRef.current
    const track = trackRef.current
    if (!section || !track) return

    let mounted = true
    const mm = gsap.matchMedia()

    mm.add(
      {
        isDesktop: '(min-width: 1024px)',
        isMobile: '(max-width: 1023px)',
        reduceMotion: '(prefers-reduced-motion: reduce)',
      },
      (context) => {
        const { isDesktop, reduceMotion } = context.conditions ?? {}
        if (reduceMotion) {
          if (spineFillRef.current) {
            gsap.set(spineFillRef.current, { scaleY: 1 })
          }
          return
        }

        const cleanups: Array<() => void> = []

        // Desktop center vertical spine scrubs down across the 3 zig-zag rows
        if (isDesktop && spineFillRef.current) {
          const spineFill = spineFillRef.current
          gsap.set(spineFill, { scaleY: 0 })
          const st = ScrollTrigger.create({
            id: 'workflow-spine-scrub',
            trigger: track,
            start: 'top 68%',
            end: 'bottom 68%',
            scrub: 0.25,
            onUpdate: (self) => {
              gsap.set(spineFill, { scaleY: self.progress })
              nodeRefs.current.forEach((node, idx) => {
                if (!node) return
                const threshold = idx === 0 ? 0.05 : idx === 1 ? 0.45 : 0.82
                node.dataset.lit = self.progress >= threshold ? 'true' : 'false'
              })
            },
          })
          cleanups.push(() => st.kill())
        }

        // Per-row entrance replay + living component-level GSAP loop (auto-pauses off-screen)
        rowRefs.current.forEach((rowEl, idx) => {
          if (!rowEl) return

          // 1. Living mechanical loop unique to each illustration
          const loop = gsap.timeline({ repeat: -1, paused: true })

          if (idx === 0) {
            const beam = rowEl.querySelector('.wf-v1-beam')
            const inPulses = rowEl.querySelectorAll('.wf-v1-in-pulse')
            const inRed = rowEl.querySelector('.wf-v1-in-red')
            const outP0 = rowEl.querySelector('.wf-v1-out-p0')
            const outP1 = rowEl.querySelector('.wf-v1-out-p1')
            const outP2 = rowEl.querySelector('.wf-v1-out-p2')
            const outRed = rowEl.querySelector('.wf-v1-out-red')
            const leds = rowEl.querySelectorAll('.wf-v1-led')
            const ledRed = rowEl.querySelector('.wf-v1-led-red')
            const shackle = rowEl.querySelector('.wf-v1-shackle')
            const alertRing = rowEl.querySelector('.wf-v1-alert-ring')
            const steams = rowEl.querySelectorAll('.wf-v1-steam')

            // Sweeping optical scan head across all 4 receipt ports
            if (beam) {
              loop
                .fromTo(beam, { y: 0 }, { y: 170, duration: 1.8, ease: 'power1.inOut' }, 0)
                .to(beam, { y: 0, duration: 1.4, ease: 'power1.inOut' }, 2.1)
            }
            // Port LEDs flash bright as scanner sweeps past each receipt
            if (leds.length) {
              loop
                .fromTo(leds, { opacity: 0.45 }, { opacity: 1, duration: 0.25, stagger: 0.32, ease: 'power2.out' }, 0.2)
                .to(leds, { opacity: 0.55, duration: 0.4, stagger: 0.32 }, 0.65)
            }
            if (ledRed) {
              loop
                .fromTo(ledRed, { opacity: 0.45 }, { opacity: 1, duration: 0.2, repeat: 2, yoyo: true }, 1.55)
            }
            // Incoming data pulses gliding from receipts into scanner
            if (inPulses.length) {
              loop.fromTo(
                inPulses,
                { x: 0, opacity: 0 },
                { x: 76, opacity: 1, duration: 0.7, stagger: 0.22, ease: 'power1.inOut' },
                0.05,
              )
              loop.to(inPulses, { opacity: 0, duration: 0.15, stagger: 0.22 }, 0.72)
            }
            if (inRed) {
              loop
                .fromTo(inRed, { x: 0, opacity: 0 }, { x: 76, opacity: 1, duration: 0.7, ease: 'power1.inOut' }, 1.05)
                .to(inRed, { opacity: 0, duration: 0.15 }, 1.72)
            }
            // Outgoing green verified packets into safe meal tray
            if (outP0) {
              loop
                .fromTo(outP0, { x: 0, y: 0, opacity: 0 }, { x: 26, opacity: 1, duration: 0.25 }, 0.45)
                .to(outP0, { y: 28, duration: 0.25 }, 0.7)
                .to(outP0, { x: 60, opacity: 0, duration: 0.3 }, 0.95)
            }
            if (outP1) {
              loop
                .fromTo(outP1, { x: 0, opacity: 0 }, { x: 60, opacity: 1, duration: 0.65, ease: 'power1.out' }, 0.75)
                .to(outP1, { opacity: 0, duration: 0.15 }, 1.35)
            }
            if (outP2) {
              loop
                .fromTo(outP2, { x: 0, y: 0, opacity: 0 }, { x: 26, opacity: 1, duration: 0.25 }, 1.0)
                .to(outP2, { y: -28, duration: 0.25 }, 1.25)
                .to(outP2, { x: 60, opacity: 0, duration: 0.3 }, 1.5)
            }
            // Outgoing red anomaly triggers padlock snap + alert ring
            if (outRed) {
              loop
                .fromTo(outRed, { x: 0, opacity: 0 }, { x: 60, opacity: 1, duration: 0.55, ease: 'power2.out' }, 1.65)
                .to(outRed, { opacity: 0, duration: 0.15 }, 2.15)
            }
            if (shackle) {
              loop
                .fromTo(shackle, { y: -5 }, { y: 0, duration: 0.22, ease: 'back.out(2.4)' }, 2.05)
                .to(shackle, { y: -5, duration: 0.25, ease: 'power1.in' }, 3.2)
            }
            if (alertRing) {
              loop.fromTo(
                alertRing,
                { scale: 0.85, opacity: 0.65, svgOrigin: '330 228' },
                { scale: 1.5, opacity: 0, svgOrigin: '330 228', duration: 0.85, ease: 'power2.out' },
                2.08,
              )
            }
            // Gentle rising cooking steam from safe meal boxes
            if (steams.length) {
              loop
                .fromTo(steams, { y: 2, opacity: 0.2 }, { y: -5, opacity: 0.8, duration: 1.5, stagger: 0.25, ease: 'sine.inOut' }, 0.2)
                .to(steams, { y: -9, opacity: 0, duration: 1.1, stagger: 0.25, ease: 'sine.out' }, 1.9)
            }
          }

          if (idx === 1) {
            const sun = rowEl.querySelector('.wf-v2-sun')
            const stars = rowEl.querySelectorAll('.wf-v2-star')
            const arcPath = rowEl.querySelector<SVGPathElement>('.wf-v2-arc')
            const dashFlow = rowEl.querySelector('.wf-v2-dash-flow')
            const glider = rowEl.querySelector('.wf-v2-glider')
            const slots = rowEl.querySelectorAll('.wf-v2-slot')
            const bar = rowEl.querySelector('.wf-v2-bar')
            const readyDot = rowEl.querySelector('.wf-v2-ready-dot')

            if (sun) {
              loop.fromTo(
                sun,
                { rotation: 0, svgOrigin: '38 74' },
                { rotation: 90, svgOrigin: '38 74', duration: 3.6, ease: 'none' },
                0,
              )
            }
            if (stars.length) {
              loop
                .to(stars, { opacity: 0.25, duration: 0.85, stagger: 0.3, ease: 'sine.inOut' }, 0)
                .to(stars, { opacity: 1, duration: 0.85, stagger: 0.3, ease: 'sine.inOut' }, 0.95)
                .to(stars, { opacity: 0.3, duration: 0.85, stagger: 0.3, ease: 'sine.inOut' }, 1.9)
                .to(stars, { opacity: 1, duration: 0.75, stagger: 0.3, ease: 'sine.inOut' }, 2.8)
            }
            if (dashFlow) {
              loop.fromTo(
                dashFlow,
                { attr: { 'stroke-dashoffset': 32 } },
                { attr: { 'stroke-dashoffset': 0 }, duration: 1.8, ease: 'none', repeat: 1 },
                0,
              )
            }
            // Exact SVG cubic-bezier path following: maps box center (230, 34) -> (pt.x, pt.y) with 0px offset
            if (glider && arcPath) {
              const totalLen = arcPath.getTotalLength()
              const carrier = { p: 0 }
              const syncGlider = () => {
                const p = carrier.p
                const dist = p * totalLen
                const pt = arcPath.getPointAtLength(dist)
                const pPrev = arcPath.getPointAtLength(Math.max(0, dist - 2))
                const pNext = arcPath.getPointAtLength(Math.min(totalLen, dist + 2))
                const tangentDeg =
                  (Math.atan2(pNext.y - pPrev.y, pNext.x - pPrev.x) * 180) /
                  Math.PI
                const deg = tangentDeg * 0.28
                const fadeIn = Math.min(1, p / 0.14)
                const fadeOut = Math.min(1, (1 - p) / 0.16)
                const opacity = Math.max(0, Math.min(fadeIn, fadeOut))
                const scale = 0.72 + 0.28 * Math.sin(p * Math.PI)
                glider.setAttribute(
                  'transform',
                  `translate(${pt.x.toFixed(2)} ${pt.y.toFixed(2)}) rotate(${deg.toFixed(2)}) scale(${scale.toFixed(3)}) translate(-230 -34)`,
                )
                glider.setAttribute('opacity', opacity.toFixed(3))
              }
              syncGlider()
              loop.fromTo(
                carrier,
                { p: 0 },
                {
                  p: 1,
                  duration: 1.38,
                  ease: 'sine.inOut',
                  onUpdate: syncGlider,
                },
                0.04,
              )
              cleanups.push(() => {
                glider.removeAttribute('transform')
                glider.removeAttribute('opacity')
              })
            }
            // Start all 12 SORE bays empty; the instant +5 enters (t=1.38s), pop in the 5 boxes 1-by-1 from bay center
            slots.forEach((slot, sIdx) => {
              const origin = slot.getAttribute('data-origin') ?? '303 114'
              loop
                .fromTo(
                  slot,
                  { scale: 0, opacity: 0, svgOrigin: origin },
                  { scale: 1, opacity: 1, svgOrigin: origin, duration: 0.34, ease: 'back.out(2)' },
                  1.38 + sIdx * 0.085,
                )
                .to(
                  slot,
                  { scale: 0.55, opacity: 0, svgOrigin: origin, duration: 0.28, ease: 'power2.in' },
                  3.12 + sIdx * 0.035,
                )
            })
            if (bar) {
              loop
                .fromTo(
                  bar,
                  { scaleX: 0, svgOrigin: '284 220.5' },
                  { scaleX: 1, svgOrigin: '284 220.5', duration: 0.72, ease: 'power2.out' },
                  1.38,
                )
                .to(bar, { scaleX: 0, svgOrigin: '284 220.5', duration: 0.36, ease: 'power2.in' }, 3.12)
            }
            if (readyDot) {
              loop
                .to(readyDot, { scale: 1.28, svgOrigin: '159 263', duration: 0.25, ease: 'power2.out' }, 2.08)
                .to(readyDot, { scale: 1, svgOrigin: '159 263', duration: 0.35, ease: 'power2.inOut' }, 2.33)
            }
          }

          if (idx === 2) {
            const eqBadge = rowEl.querySelector('.wf-v3-eq-badge')
            const greenPkt = rowEl.querySelector('.wf-v3-green-pkt')
            const redPkt = rowEl.querySelector('.wf-v3-red-pkt')
            const shield = rowEl.querySelector('.wf-v3-shield')
            const impact = rowEl.querySelector('.wf-v3-impact')
            const dial = rowEl.querySelector('.wf-v3-dial')
            const lockShackle = rowEl.querySelector('.wf-v3-lock-shackle')
            const vaultBar = rowEl.querySelector('.wf-v3-vault-bar')

            // Center comparison '=' pulse
            if (eqBadge) {
              loop
                .to(eqBadge, { scale: 1.09, svgOrigin: '230 72', duration: 0.3, ease: 'power2.out' }, 0.1)
                .to(eqBadge, { scale: 1, svgOrigin: '230 72', duration: 0.35, ease: 'power2.inOut' }, 0.45)
            }
            // Phone #1 green token flows down -> right -> into single Bank Vault
            if (greenPkt) {
              loop
                .fromTo(greenPkt, { x: 0, y: 0, opacity: 0 }, { y: 44, opacity: 1, duration: 0.4, ease: 'none' }, 0.25)
                .to(greenPkt, { x: 125, duration: 0.55, ease: 'none' }, 0.65)
                .to(greenPkt, { y: 70, opacity: 0, duration: 0.3, ease: 'power1.in' }, 1.2)
            }
            // Vault dial turns 0 -> 180 -> 360 cleanly in-place & padlock shackle snaps shut
            if (dial) {
              loop
                .fromTo(dial, { rotation: 0, svgOrigin: '154 238' }, { rotation: 180, svgOrigin: '154 238', duration: 0.75, ease: 'power2.inOut' }, 1.15)
                .to(dial, { rotation: 360, svgOrigin: '154 238', duration: 0.65, ease: 'power2.inOut' }, 2.55)
            }
            if (lockShackle) {
              loop
                .fromTo(lockShackle, { y: -2.5 }, { y: 0, duration: 0.22, ease: 'back.out(2.2)' }, 1.32)
                .to(lockShackle, { y: -2.5, duration: 0.25, ease: 'power1.in' }, 2.95)
            }
            if (vaultBar) {
              loop
                .fromTo(
                  vaultBar,
                  { scaleX: 0.15, opacity: 0.5, svgOrigin: '184 256.75' },
                  { scaleX: 1, opacity: 1, svgOrigin: '184 256.75', duration: 0.55, ease: 'power2.out' },
                  1.2,
                )
                .to(vaultBar, { opacity: 0.5, scaleX: 0.15, svgOrigin: '184 256.75', duration: 0.45, ease: 'power2.inOut' }, 2.75)
            }
            // Phone #2 red duplicate token shoots down, hits Shield, and bounces back blocked
            if (redPkt) {
              loop
                .fromTo(redPkt, { y: 0, opacity: 0 }, { y: 26, opacity: 1, duration: 0.35, ease: 'power2.in' }, 1.65)
                .to(redPkt, { y: 12, opacity: 0, duration: 0.32, ease: 'power2.out' }, 2.0)
            }
            if (shield) {
              loop
                .to(shield, { y: 3, scale: 1.05, svgOrigin: '355 174.5', duration: 0.12, ease: 'power2.out' }, 1.98)
                .to(shield, { y: 0, scale: 1, svgOrigin: '355 174.5', duration: 0.28, ease: 'elastic.out(1, 0.45)' }, 2.1)
            }
            if (impact) {
              loop.fromTo(
                impact,
                { scale: 0.5, opacity: 0.85, svgOrigin: '355 160' },
                { scale: 1.85, opacity: 0, svgOrigin: '355 160', duration: 0.55, ease: 'power2.out' },
                1.98,
              )
            }
          }

          // 2. Scroll-triggered row entrance replay + loop visibility gate (zero overlap with loop child tweens)
          const tl = gsap.timeline({
            scrollTrigger: {
              id: `workflow-row-${idx}`,
              trigger: rowEl,
              start: 'top 92%',
              end: 'bottom 8%',
              toggleActions: 'restart none restart reset',
              invalidateOnRefresh: true,
              onEnter: () => loop.restart(true),
              onEnterBack: () => loop.restart(true),
              onLeave: () => loop.pause(),
              onLeaveBack: () => loop.pause(),
            },
          })

          tl.from(rowEl, {
            y: 20,
            autoAlpha: 0,
            duration: 0.45,
            ease: 'power2.out',
          })

          cleanups.push(() => {
            loop.kill()
            tl.kill()
          })
        })

        return () => {
          cleanups.forEach((fn) => fn())
        }
      },
      sectionRef,
    )

    const rafId = window.requestAnimationFrame(() => {
      if (mounted) ScrollTrigger.refresh()
    })
    document.fonts?.ready.then(() => {
      if (mounted) ScrollTrigger.refresh()
    })

    return () => {
      mounted = false
      window.cancelAnimationFrame(rafId)
      mm.revert()
    }
  }, [])

  return { sectionRef, trackRef, spineFillRef, rowRefs, nodeRefs }
}
