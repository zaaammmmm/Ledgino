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

        rowRefs.current.forEach((rowEl, idx) => {
          if (!rowEl) return

          const loop = gsap.timeline({ repeat: -1, repeatDelay: 1.4, paused: true })

          // Row 1: Rubber stamps slam onto valid receipt (COCOK · SAH) then forged receipt (DITAHAN)
          if (idx === 0) {
            const stampOk = rowEl.querySelector('.wf-v1-stamp-ok')
            const stampRisk = rowEl.querySelector('.wf-v1-stamp-risk')
            const curveOk = rowEl.querySelector<SVGPathElement>('.wf-v1-curve-ok')

            if (curveOk) {
              const len = curveOk.getTotalLength()
              loop.fromTo(
                curveOk,
                { strokeDasharray: len, strokeDashoffset: len },
                { strokeDashoffset: 0, duration: 0.55, ease: 'power2.out' },
                0.25,
              )
            }
            if (stampOk) {
              loop.fromTo(
                stampOk,
                { scale: 1.48, opacity: 0, transformOrigin: 'center center' },
                { scale: 1, opacity: 1, duration: 0.34, ease: 'back.out(1.8)' },
                0.15,
              )
            }
            if (stampRisk) {
              loop.fromTo(
                stampRisk,
                { scale: 1.52, opacity: 0, transformOrigin: 'center center' },
                { scale: 1, opacity: 1, duration: 0.36, ease: 'back.out(2)' },
                0.95,
              )
            }
            loop.to({}, { duration: 1.3 })
          }

          // Row 2: Folded +5 box slip glides across curved ink arc, fills 5 slots, stamps GESER SORE
          if (idx === 1) {
            const arcPath = rowEl.querySelector<SVGPathElement>('.wf-v2-arc')
            const dashFlow = rowEl.querySelector('.wf-v2-dash-flow')
            const glider = rowEl.querySelector('.wf-v2-glider')
            const slots = rowEl.querySelectorAll('.wf-v2-slot')
            const stamp = rowEl.querySelector('.wf-v2-stamp')

            if (dashFlow) {
              loop.fromTo(
                dashFlow,
                { attr: { 'stroke-dashoffset': 20 } },
                { attr: { 'stroke-dashoffset': 0 }, duration: 1.5, ease: 'none', repeat: 1 },
                0,
              )
            }
            if (glider && arcPath) {
              const totalLen = arcPath.getTotalLength()
              const carrier = { p: 0 }
              const syncGlider = () => {
                const p = carrier.p
                const pt = arcPath.getPointAtLength(p * totalLen)
                const fade = Math.min(1, p / 0.14, (1 - p) / 0.14)
                const rot = -8 + p * 16
                glider.setAttribute(
                  'transform',
                  `translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)}) rotate(${rot.toFixed(1)}) translate(-232 -32)`,
                )
                glider.setAttribute('opacity', Math.max(0, fade).toFixed(3))
              }
              syncGlider()
              loop.fromTo(
                carrier,
                { p: 0 },
                { p: 1, duration: 1.25, ease: 'sine.inOut', onUpdate: syncGlider },
                0.1,
              )
              cleanups.push(() => {
                glider.removeAttribute('transform')
                glider.removeAttribute('opacity')
              })
            }
            slots.forEach((slot, sIdx) => {
              const origin = slot.getAttribute('data-origin') ?? '29 58'
              loop.fromTo(
                slot,
                { scale: 0.45, opacity: 0, svgOrigin: origin },
                { scale: 1, opacity: 1, svgOrigin: origin, duration: 0.28, ease: 'power2.out' },
                1.25 + sIdx * 0.08,
              )
            })
            if (stamp) {
              loop.fromTo(
                stamp,
                { scale: 1.45, opacity: 0, transformOrigin: 'center center' },
                { scale: 1, opacity: 1, duration: 0.34, ease: 'back.out(1.8)' },
                1.72,
              )
            }
            loop.to({}, { duration: 1.2 })
          }

          // Row 3: Claim #1 stamps SAH #1 and locks voucher -> Claim #2 slams DUPLIKAT
          if (idx === 2) {
            const stampOk = rowEl.querySelector('.wf-v3-stamp-ok')
            const stampDup = rowEl.querySelector('.wf-v3-stamp-dup')
            const passPath = rowEl.querySelector<SVGPathElement>('.wf-v3-pass')
            const vaultBar = rowEl.querySelector('.wf-v3-vault-bar')

            if (stampOk) {
              loop.fromTo(
                stampOk,
                { scale: 1.45, opacity: 0, transformOrigin: 'center center' },
                { scale: 1, opacity: 1, duration: 0.32, ease: 'back.out(1.8)' },
                0.12,
              )
            }
            if (passPath) {
              const len = passPath.getTotalLength()
              loop.fromTo(
                passPath,
                { strokeDasharray: len, strokeDashoffset: len },
                { strokeDashoffset: 0, duration: 0.5, ease: 'power2.out' },
                0.35,
              )
            }
            if (vaultBar) {
              loop.fromTo(
                vaultBar,
                { scaleX: 0.08, svgOrigin: '20 55.75' },
                { scaleX: 1, svgOrigin: '20 55.75', duration: 0.55, ease: 'power2.out' },
                0.72,
              )
            }
            if (stampDup) {
              loop.fromTo(
                stampDup,
                { scale: 1.55, opacity: 0, transformOrigin: 'center center' },
                { scale: 1, opacity: 1, duration: 0.36, ease: 'back.out(2)' },
                1.22,
              )
            }
            loop.to({}, { duration: 1.25 })
          }

          // Play/pause illustration micro-loop while row is on screen
          const loopTrigger = ScrollTrigger.create({
            id: `workflow-loop-${idx}`,
            trigger: rowEl,
            start: 'top 92%',
            end: 'bottom 8%',
            invalidateOnRefresh: true,
            onEnter: () => loop.restart(true),
            onEnterBack: () => loop.restart(true),
            onLeave: () => loop.pause(),
            onLeaveBack: () => loop.pause(),
          })

          // One-time split editorial entrance: unhurried staggered copy + smooth visual slide
          const copyEls = rowEl.querySelectorAll('[data-wf-copy]')
          const visualEl = rowEl.querySelector<HTMLElement>('[data-wf-visual]')
          const fromX = visualEl?.dataset.side === 'left' ? -28 : 28

          const revealTl = gsap.timeline({
            defaults: { ease: 'expo.out' },
            scrollTrigger: {
              id: `workflow-row-${idx}`,
              trigger: rowEl,
              start: 'top 76%',
              once: true,
              invalidateOnRefresh: true,
            },
          })

          if (copyEls.length) {
            revealTl.from(
              copyEls,
              {
                y: 24,
                autoAlpha: 0,
                duration: 1.0,
                stagger: 0.11,
                clearProps: 'transform,opacity,visibility',
              },
              0,
            )
          }

          if (visualEl) {
            revealTl.from(
              visualEl,
              {
                x: isDesktop ? fromX : 0,
                y: isDesktop ? 0 : 24,
                autoAlpha: 0,
                duration: 1.15,
                clearProps: 'transform,opacity,visibility',
              },
              0.18,
            )
          }

          cleanups.push(() => {
            loopTrigger.kill()
            loop.kill()
            revealTl.kill()
          })
        })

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

  return { sectionRef, trackRef, spineFillRef, rowRefs, nodeRefs }
}
