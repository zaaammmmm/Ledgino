import { useLayoutEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { CountUpNumber } from '@/components/ui/CountUpNumber'
import { SplitText } from '@/components/ui/text-animations/SplitText'
import { useSectionReveal } from '@/hooks/useSectionReveal'
import { SectionBadge } from '../shared/SectionBadge'
import { VerificationDeskVisual } from './VerificationDeskVisual'

gsap.registerPlugin(ScrollTrigger)

const TOTAL_QUOTA = 18

export function VerificationGateSection() {
  const [agentEnabled, setAgentEnabled] = useState(true)
  const sectionRef = useRef<HTMLElement | null>(null)
  const meterRef = useRef<HTMLDivElement | null>(null)

  useSectionReveal(sectionRef, { start: 'top 76%', stagger: 0.12 })

  useLayoutEffect(() => {
    const meter = meterRef.current
    if (!meter) return

    const mm = gsap.matchMedia()
    mm.add(
      {
        all: '(min-width: 0px)',
        reduceMotion: '(prefers-reduced-motion: reduce)',
      },
      (context) => {
        const { reduceMotion } = context.conditions ?? {}
        if (reduceMotion) return

        const cells = meter.querySelectorAll('.vg-meter-cell')
        if (!cells.length) return

        const tween = gsap.from(cells, {
          scaleY: 0.12,
          autoAlpha: 0,
          transformOrigin: 'bottom center',
          duration: 0.72,
          stagger: 0.038,
          ease: 'expo.out',
          clearProps: 'transform,opacity,visibility',
          scrollTrigger: {
            trigger: meter,
            start: 'top 82%',
            once: true,
            invalidateOnRefresh: true,
          },
        })

        return () => {
          tween.kill()
        }
      },
      meterRef,
    )

    return () => {
      mm.revert()
    }
  }, [])

  const validAllocated = agentEnabled ? 17 : 10
  const wastedQuota = agentEnabled ? 0 : 8
  const remainingQuota = TOTAL_QUOTA - validAllocated - wastedQuota

  return (
    <section
      id="alur-verifikasi"
      ref={sectionRef}
      aria-labelledby="gate-heading"
      className="bg-canvas py-12 lg:py-20"
    >
      <div className="mx-auto max-w-[1440px] space-y-6 px-4 sm:px-6 lg:space-y-8 lg:px-8">
        {/* Header split: concise thesis + dashboard segmented pill toggle */}
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl space-y-3">
            <div data-reveal>
              <SectionBadge label="Alur Verifikasi" />
            </div>
            <h2
              id="gate-heading"
              className="font-display text-[clamp(1.75rem,3.2vw,2.65rem)] font-bold leading-[1.1] tracking-[-0.03em] text-ink"
            >
              <SplitText text="Agen AI bekerja di belakang." />{' '}
              <span
                style={{
                  color:
                    'color-mix(in srgb, var(--ink-primary) 50%, transparent)',
                }}
              >
                <SplitText
                  text="Keputusan akhir tetap di tangan pemilik."
                  delay={0.28}
                />
              </span>
            </h2>
            <p
              data-reveal
              className="max-w-[56ch] text-base leading-relaxed text-ink-muted"
            >
              Agen menyortir foto struk ke mutasi bank dan menyiapkan usulan
              tindakan tanpa pernah memotong kuota sendiri.
            </p>
          </div>

          <div
            data-reveal
            role="group"
            aria-label="Bandingkan alur dengan Agen AI Ledgino versus pencatatan manual"
            className="inline-grid grid-cols-2 gap-1 rounded-full border border-hairline bg-surface p-1"
          >
            <button
              type="button"
              aria-pressed={agentEnabled}
              onClick={() => setAgentEnabled(true)}
              className={`t-press min-h-11 rounded-full px-5 py-2 text-xs font-semibold tracking-[0.01em] ${
                agentEnabled
                  ? 'bg-ink text-white'
                  : 'text-ink-muted hover:bg-canvas hover:text-ink'
              }`}
            >
              Pakai Agen AI Ledgino
            </button>
            <button
              type="button"
              aria-pressed={!agentEnabled}
              onClick={() => setAgentEnabled(false)}
              className={`t-press min-h-11 rounded-full px-5 py-2 text-xs font-semibold tracking-[0.01em] ${
                !agentEnabled
                  ? 'bg-risk text-white'
                  : 'text-ink-muted hover:bg-canvas hover:text-ink'
              }`}
            >
              Tanpa Agen AI
            </button>
          </div>
        </div>

        {/* Unified bento frame: Tactile Sorting Desk + Integrated 18-Box Quota Strip */}
        <div className="overflow-hidden rounded-[22px] border border-hairline bg-surface lg:rounded-[26px]">
          <VerificationDeskVisual agentEnabled={agentEnabled} />

          <div
            ref={meterRef}
            className="space-y-3 border-t border-hairline px-5 py-4 tabular-nums sm:px-6"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-sm font-medium text-ink">
                Kuota Kloter Pagi ({TOTAL_QUOTA} box):{' '}
                <strong className="font-semibold text-safe">
                  <CountUpNumber value={validAllocated} duration={350} /> sah
                </strong>
                {' · '}
                <strong className="font-semibold text-risk">
                  <CountUpNumber value={wastedQuota} duration={350} /> terbuang
                </strong>
                {' · '}
                <span className="text-ink-muted">
                  <CountUpNumber value={remainingQuota} duration={350} /> sisa
                </span>
              </p>

              <div className="flex items-center gap-4 text-xs text-ink-muted">
                <span className="inline-flex items-center gap-1.5">
                  <span aria-hidden="true" className="size-2 rounded-full bg-safe" />
                  Sah
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span aria-hidden="true" className="size-2 rounded-full bg-risk" />
                  Terbuang
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className="size-2 rounded-full border border-hairline bg-subtle"
                  />
                  Sisa
                </span>
              </div>
            </div>

            <div
              aria-hidden="true"
              className="grid grid-cols-9 gap-1.5 sm:grid-cols-18"
            >
              {Array.from({ length: TOTAL_QUOTA }).map((_, idx) => {
                const tone =
                  idx < validAllocated
                    ? 'bg-safe border-safe'
                    : idx < validAllocated + wastedQuota
                      ? 'bg-risk border-risk'
                      : 'bg-subtle border-hairline'
                return (
                  <div
                    key={idx}
                    className={`vg-meter-cell h-5 rounded-[6px] border transition-colors duration-300 ${tone}`}
                  />
                )
              })}
            </div>
          </div>
        </div>

        {/* Separated Dashboard Bento 2-column owner decision rules */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:gap-5">
          <article
            data-reveal
            data-surface="dark"
            className="space-y-2 rounded-[20px] border border-white/10 bg-night p-6 text-on-night shadow-[0_18px_40px_rgba(15,23,42,0.14)] sm:rounded-[22px] sm:p-7"
          >
            <p className="text-xs font-semibold text-rose-300">
              01 · Pesanan rawan
            </p>
            <h3 className="font-display text-lg font-bold tracking-[-0.02em] text-white">
              Tinjau 1-per-1, tanpa setuju massal
            </h3>
            <p className="max-w-[52ch] text-sm leading-relaxed text-white/75">
              Foto struk dan mutasi bank ditampilkan berdampingan bersama berkas
              bukti PDF agar klaim fiktif tidak pernah lolos ke dapur.
            </p>
          </article>

          <article
            data-reveal
            className="space-y-2 rounded-[20px] border border-hairline bg-surface p-6 text-ink sm:rounded-[22px] sm:p-7"
          >
            <p className="text-xs font-semibold text-safe">
              02 · Pesanan sah
            </p>
            <h3 className="font-display text-lg font-bold tracking-[-0.02em] text-ink">
              Setujui sekaligus dan kunci kuota
            </h3>
            <p className="max-w-[52ch] text-sm leading-relaxed text-ink-muted">
              Pesanan dengan mutasi cocok bisa dikoreksi jumlah box atau catatan
              dapurnya lalu dikunci aman ke antrean masak.
            </p>
          </article>
        </div>
      </div>
    </section>
  )
}
