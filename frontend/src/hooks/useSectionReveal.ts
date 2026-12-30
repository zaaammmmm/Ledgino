import { useLayoutEffect } from 'react'
import type { RefObject } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

interface UseSectionRevealOptions {
  immediate?: boolean
  delay?: number
  start?: string
  stagger?: number
}

// Reusable smooth editorial reveal for [data-reveal-line] and [data-reveal] elements (GPU-only, unhurried expo.out)
export function useSectionReveal(
  scopeRef: RefObject<HTMLElement | null>,
  options: UseSectionRevealOptions = {},
) {
  const {
    immediate = false,
    delay = 0,
    start = 'top 76%',
    stagger = 0.12,
  } = options

  useLayoutEffect(() => {
    const scope = scopeRef.current
    if (!scope) return

    const mm = gsap.matchMedia()
    mm.add(
      {
        all: '(min-width: 0px)',
        reduceMotion: '(prefers-reduced-motion: reduce)',
      },
      (context) => {
        const { reduceMotion } = context.conditions ?? {}
        if (reduceMotion) return

        const lines = Array.from(
          scope.querySelectorAll<HTMLElement>('[data-reveal-line]'),
        )
        const items = Array.from(
          scope.querySelectorAll<HTMLElement>('[data-reveal]'),
        )
        if (!lines.length && !items.length) return

        const tl = gsap.timeline(
          immediate
            ? { delay, defaults: { ease: 'expo.out' } }
            : {
                defaults: { ease: 'expo.out' },
                scrollTrigger: {
                  trigger: scope,
                  start,
                  once: true,
                  invalidateOnRefresh: true,
                },
              },
        )

        if (lines.length) {
          tl.from(
            lines,
            {
              yPercent: 110,
              autoAlpha: 0,
              duration: 1.15,
              stagger: 0.16,
              clearProps: 'transform,opacity,visibility',
            },
            0,
          )
        }

        if (items.length) {
          tl.from(
            items,
            {
              y: 26,
              autoAlpha: 0,
              duration: 1.05,
              stagger,
              clearProps: 'transform,opacity,visibility',
            },
            lines.length ? 0.28 : 0,
          )
        }

        return () => {
          tl.kill()
        }
      },
      scopeRef,
    )

    return () => {
      mm.revert()
    }
  }, [scopeRef, immediate, delay, start, stagger])
}
