import { useLayoutEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SectionBadge } from './shared/SectionBadge'
import { useSectionReveal } from '../../hooks/useSectionReveal'

gsap.registerPlugin(ScrollTrigger)

const PRINCIPLE_SENTENCES = [
  'Setiap bukti transfer dicocokkan ke mutasi bank sebelum menyentuh kuota dapur.',
  'Tiap langkah agen tercatat di jejak audit untuk persetujuan pemilik.',
  'Tanpa mutasi masuk yang cocok, pesanan ditahan dan stok tidak terpotong.',
] as const

export function AgentPrinciplesSection() {
  const sectionRef = useRef<HTMLElement | null>(null)
  const sentenceRefs = useRef<Array<HTMLSpanElement | null>>([])

  useSectionReveal(sectionRef, { start: 'top 78%' })

  // GSAP ScrollTrigger scrub: illuminates sentences 1 -> 3 going down and unwinds 3 -> 1 scrolling back up.
  // Floor opacity 0.48 on #0f172a over #ffffff maintains readable WCAG AA contrast even before focus.
  useLayoutEffect(() => {
    const el = sectionRef.current
    if (!el) return

    const mm = gsap.matchMedia()
    mm.add(
      {
        all: '(min-width: 0px)',
        reduceMotion: '(prefers-reduced-motion: reduce)',
      },
      (context) => {
        const { reduceMotion } = context.conditions ?? {}
        const spans = sentenceRefs.current.filter(
          (node): node is HTMLSpanElement => node !== null,
        )
        if (!spans.length || reduceMotion) return

        const tween = gsap.fromTo(
          spans,
          { opacity: 0.48 },
          {
            opacity: 1,
            stagger: 0.28,
            ease: 'none',
            scrollTrigger: {
              id: 'principles-scrub',
              trigger: el,
              start: 'top 82%',
              end: 'bottom 48%',
              scrub: 0.4,
              invalidateOnRefresh: true,
            },
          },
        )

        return () => {
          tween.kill()
        }
      },
      sectionRef,
    )

    return () => {
      mm.revert()
    }
  }, [])

  return (
    <section
      ref={sectionRef}
      id="prinsip-agen"
      aria-labelledby="prinsip-agen-label"
      className="bg-surface py-10 lg:py-14"
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <div className="max-w-[44rem] lg:max-w-[64rem]">
          <div data-reveal>
            <SectionBadge
              id="prinsip-agen-label"
              label="Cara Agen Ledgino Bekerja"
            />
          </div>

          <p className="mt-4 font-display text-[clamp(1.45rem,2.6vw,2.25rem)] font-normal leading-[1.24] tracking-[-0.025em] text-ink">
            {PRINCIPLE_SENTENCES.map((sentence, idx) => (
              <span
                key={idx}
                ref={(el) => {
                  sentenceRefs.current[idx] = el
                }}
              >
                {sentence}
                {idx < PRINCIPLE_SENTENCES.length - 1 ? ' ' : ''}
              </span>
            ))}
          </p>
        </div>
      </div>
    </section>
  )
}
