import { useLayoutEffect, useRef } from 'react'
import type { RefObject } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

export function useVerificationDeskMotion(
  svgRef: RefObject<SVGSVGElement | null>,
  agentEnabled: boolean,
) {
  const hasPlayedRef = useRef(false)

  useLayoutEffect(() => {
    const svg = svgRef.current
    if (!svg) return

    const mm = gsap.matchMedia()
    mm.add(
      {
        all: '(min-width: 0px)',
        reduceMotion: '(prefers-reduced-motion: reduce)',
      },
      (context) => {
        const { reduceMotion } = context.conditions ?? {}
        if (reduceMotion) return

        const gate = svg.querySelector('.vd-gate')
        const cards = svg.querySelectorAll('.vd-outcome-card')
        const stamps = svg.querySelectorAll('.vd-stamp')
        const curves = svg.querySelectorAll<SVGPathElement>('.vd-curve')

        const buildTimeline = (isToggle: boolean) => {
          const tl = gsap.timeline({ defaults: { overwrite: 'auto' } })
          const s = isToggle ? 0.65 : 1

          curves.forEach((path) => {
            const len = path.getTotalLength()
            gsap.set(path, { strokeDasharray: len, strokeDashoffset: len })
          })

          if (gate) {
            tl.fromTo(
              gate,
              { y: 14, opacity: 0.6 },
              { y: 0, opacity: 1, duration: 0.72 * s, ease: 'expo.out' },
              0,
            )
          }

          if (curves.length) {
            tl.to(
              curves,
              {
                strokeDashoffset: 0,
                duration: 0.82 * s,
                stagger: 0.14 * s,
                ease: 'power2.out',
                onComplete: () => {
                  curves.forEach((path) => {
                    if (path.dataset.dashed === 'true') {
                      path.style.strokeDasharray = '4 4'
                    } else {
                      path.style.strokeDasharray = ''
                    }
                    path.style.strokeDashoffset = ''
                  })
                },
              },
              0.16 * s,
            )
          }

          if (cards.length) {
            tl.fromTo(
              cards,
              { x: -16, opacity: 0 },
              {
                x: 0,
                opacity: 1,
                duration: 0.76 * s,
                stagger: 0.16 * s,
                ease: 'expo.out',
              },
              0.3 * s,
            )
          }

          if (stamps.length) {
            tl.fromTo(
              stamps,
              { scale: 1.22, opacity: 0 },
              {
                scale: 1,
                opacity: 1,
                duration: 0.54 * s,
                stagger: 0.18 * s,
                ease: 'back.out(1.4)',
                transformOrigin: 'center center',
              },
              0.68 * s,
            )
          }

          return tl
        }

        if (hasPlayedRef.current) {
          const tl = buildTimeline(true)
          return () => {
            tl.kill()
          }
        }

        const tl = buildTimeline(false)
        tl.pause(0)
        const st = ScrollTrigger.create({
          trigger: svg,
          start: 'top 76%',
          once: true,
          onEnter: () => {
            hasPlayedRef.current = true
            tl.play(0)
          },
        })

        return () => {
          st.kill()
          tl.kill()
        }
      },
      svgRef,
    )

    return () => {
      mm.revert()
    }
  }, [svgRef, agentEnabled])
}
