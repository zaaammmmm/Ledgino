import { useLayoutEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

interface SplitTextProps {
  text: string
  className?: string
  immediate?: boolean
  delay?: number
  stagger?: number
  duration?: number
  start?: string
}

// React Bits-inspired per-word masked SplitText powered by GSAP (smooth, unhurried expo.out)
export function SplitText({
  text,
  className = '',
  immediate = false,
  delay = 0,
  stagger = 0.085,
  duration = 1.15,
  start = 'top 78%',
}: SplitTextProps) {
  const rootRef = useRef<HTMLSpanElement | null>(null)
  const words = text.split(' ')

  useLayoutEffect(() => {
    const root = rootRef.current
    if (!root) return

    const mm = gsap.matchMedia()
    mm.add(
      {
        all: '(min-width: 0px)',
        reduceMotion: '(prefers-reduced-motion: reduce)',
      },
      (context) => {
        const { reduceMotion } = context.conditions ?? {}
        if (reduceMotion) return

        const targets = root.querySelectorAll('.st-word')
        if (!targets.length) return

        const tween = gsap.from(targets, {
          yPercent: 112,
          autoAlpha: 0,
          duration,
          delay,
          stagger,
          ease: 'expo.out',
          clearProps: 'transform,opacity,visibility',
          ...(immediate
            ? {}
            : {
                scrollTrigger: {
                  trigger: root,
                  start,
                  once: true,
                  invalidateOnRefresh: true,
                },
              }),
        })

        return () => {
          tween.kill()
        }
      },
      rootRef,
    )

    return () => {
      mm.revert()
    }
  }, [text, immediate, delay, stagger, duration, start])

  return (
    <span ref={rootRef} className={className}>
      <span className="sr-only">{text}</span>
      {words.map((word, idx) => (
        <span
          key={`${word}-${idx}`}
          aria-hidden="true"
          className="inline-block overflow-hidden pb-[0.08em] -mb-[0.08em] align-bottom"
        >
          <span className="st-word inline-block">
            {word}
            {idx < words.length - 1 ? '\u00A0' : ''}
          </span>
        </span>
      ))}
    </span>
  )
}
