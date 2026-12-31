import { useLayoutEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

const PRINCIPLE_TEXT =
  'Setiap bukti transfer dicocokkan ke mutasi bank sebelum menyentuh kuota pesanan. Tiap langkah agen tercatat di jejak audit untuk persetujuan pemilik. Tanpa mutasi masuk yang cocok, pesanan ditahan dan stok tidak terpotong.'

const PRINCIPLE_WORDS = PRINCIPLE_TEXT.split(' ')

export function AgentPrinciplesSection() {
  const sectionRef = useRef<HTMLElement | null>(null)
  const wordRefs = useRef<Array<HTMLSpanElement | null>>([])

  // Word-by-word scroll scrub matching #manTitle reference: sharp single-word illumination front
  // going down and smooth unwind scrolling back up; immediate full opacity under reduced motion.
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
        const words = wordRefs.current
          .slice(0, PRINCIPLE_WORDS.length)
          .filter((node): node is HTMLSpanElement => node !== null)
        if (!words.length || reduceMotion) return

        const tween = gsap.fromTo(
          words,
          { opacity: 0.18 },
          {
            opacity: 1,
            duration: 0.16,
            stagger: 0.11,
            ease: 'none',
            scrollTrigger: {
              id: 'principles-word-scrub',
              trigger: el,
              start: 'top 82%',
              end: 'bottom 44%',
              scrub: 0.35,
              invalidateOnRefresh: true,
            },
          },
        )

        const refreshId = window.requestAnimationFrame(() => {
          ScrollTrigger.refresh()
        })

        return () => {
          window.cancelAnimationFrame(refreshId)
          tween.kill()
        }
      },
      sectionRef,
    )

    return () => {
      mm.revert()
      window.requestAnimationFrame(() => {
        ScrollTrigger.refresh()
      })
    }
  }, [])

  return (
    <section
      ref={sectionRef}
      id="prinsip-agen"
      aria-labelledby="prinsip-agen-label"
      className="bg-canvas py-12 sm:py-16 lg:py-20"
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <div className="max-w-[66rem] text-left">
          <h2
            id="prinsip-agen-label"
            className="text-xs sm:text-sm font-semibold text-ink-muted"
          >
            Cara Agen Ledgino Bekerja
          </h2>

          <p className="mt-4 sm:mt-5 font-display text-[clamp(1.55rem,2.9vw,2.45rem)] font-semibold leading-[1.24] tracking-[-0.028em] text-ink">
            {PRINCIPLE_WORDS.map((word, idx) => (
              <span
                key={`${word}-${idx}`}
                ref={(el) => {
                  wordRefs.current[idx] = el
                }}
              >
                {word}
                {idx < PRINCIPLE_WORDS.length - 1 ? ' ' : ''}
              </span>
            ))}
          </p>
        </div>
      </div>
    </section>
  )
}
