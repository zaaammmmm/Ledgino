import { useLayoutEffect, useRef, useState } from 'react'
import { FileWarning, ShieldCheck, SlidersHorizontal } from 'lucide-react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { AnimatedCounter } from '../ui/AnimatedCounter'
import { SectionBadge } from './shared/SectionBadge'

gsap.registerPlugin(ScrollTrigger)

const TOTAL_QUOTA = 18

export function VerificationGateSection() {
  const [holdRiskEnabled, setHoldRiskEnabled] = useState(true)
  const sectionRef = useRef<HTMLElement | null>(null)
  const contentRef = useRef<HTMLDivElement | null>(null)

  useLayoutEffect(() => {
    const section = sectionRef.current
    const content = contentRef.current
    if (!section || !content) return

    let mounted = true
    const mm = gsap.matchMedia()
    mm.add(
      {
        all: '(min-width: 0px)',
        reduceMotion: '(prefers-reduced-motion: reduce)',
      },
      (context) => {
        const { reduceMotion } = context.conditions ?? {}
        if (reduceMotion) return

        const cells = content.querySelectorAll('.vg-meter-cell')
        const leftCard = content.querySelector('.vg-card-left')
        const rightCard = content.querySelector('.vg-card-right')

        const tl = gsap.timeline({
          scrollTrigger: {
            id: 'verification-gate-replay',
            trigger: content,
            start: 'top 84%',
            end: 'bottom 12%',
            toggleActions: 'restart none restart reset',
            invalidateOnRefresh: true,
          },
        })

        if (cells.length) {
          tl.from(cells, {
            scaleY: 0.15,
            autoAlpha: 0,
            transformOrigin: 'bottom center',
            duration: 0.3,
            stagger: 0.022,
            ease: 'power2.out',
          })
        }
        if (leftCard) {
          tl.from(
            leftCard,
            { x: -18, autoAlpha: 0, duration: 0.45, ease: 'power2.out' },
            '-=0.2',
          )
        }
        if (rightCard) {
          tl.from(
            rightCard,
            { x: 18, autoAlpha: 0, duration: 0.45, ease: 'power2.out' },
            '<0.08',
          )
        }

        return () => {
          tl.kill()
        }
      },
      sectionRef,
    )

    document.fonts?.ready.then(() => {
      if (mounted) ScrollTrigger.refresh()
    })

    return () => {
      mounted = false
      mm.revert()
    }
  }, [])

  const validAllocated = holdRiskEnabled ? 17 : 10
  const wastedQuota = holdRiskEnabled ? 0 : 8
  const remainingQuota = TOTAL_QUOTA - validAllocated - wastedQuota

  return (
    <section
      id="alur-verifikasi"
      ref={sectionRef}
      aria-labelledby="gate-heading"
      className="border-t border-hairline bg-canvas py-16 lg:py-24"
    >
      <div className="mx-auto max-w-[1440px] space-y-10 px-4 sm:px-6 lg:px-8">
        {/* Header split: thesis left + sharp impact toggle right */}
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl space-y-3">
            <SectionBadge label="Alur Verifikasi" />
            <h2
              id="gate-heading"
              className="font-display text-[clamp(1.75rem,3.2vw,2.65rem)] font-medium leading-[1.1] tracking-[-0.03em] text-ink"
            >
              Keputusan akhir selalu berada di tangan pemilik.
            </h2>
            <p className="text-base leading-relaxed text-ink-muted">
              Aksi berisiko dipisahkan secara jelas agar Anda dapat meninjau
              selisih satu per satu dan menyetujui pesanan valid secara cepat.
            </p>
          </div>

          <div
            role="group"
            aria-label="Simulasi dampak gerbang risiko terhadap sisa kuota"
            className="inline-grid grid-cols-2 border border-hairline bg-surface p-1"
          >
            <button
              type="button"
              aria-pressed={holdRiskEnabled}
              onClick={() => setHoldRiskEnabled(true)}
              className={`min-h-11 px-4 py-2 text-xs font-semibold tracking-[0.01em] transition-colors ${
                holdRiskEnabled
                  ? 'bg-ink text-white'
                  : 'text-ink-muted hover:bg-subtle hover:text-ink'
              }`}
            >
              Tahan 8 Box Bermasalah
            </button>
            <button
              type="button"
              aria-pressed={!holdRiskEnabled}
              onClick={() => setHoldRiskEnabled(false)}
              className={`min-h-11 px-4 py-2 text-xs font-semibold tracking-[0.01em] transition-colors ${
                !holdRiskEnabled
                  ? 'bg-risk text-white'
                  : 'text-ink-muted hover:bg-subtle hover:text-ink'
              }`}
            >
              Tanpa Gerbang Risiko
            </button>
          </div>
        </div>

        {/* Live 18-box segmented kitchen quota impact meter + 2-column decision gate */}
        <div ref={contentRef} className="space-y-10">
        <div className="border border-hairline bg-surface p-6 space-y-4 tabular-nums">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <div>
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-ink-muted">
                SIMULASI DAMPAK KUOTA KLOTER PAGI ({TOTAL_QUOTA} BOX)
              </p>
              <p className="mt-1 text-sm font-semibold text-ink">
                Pelanggan Sah:{' '}
                <AnimatedCounter value={validAllocated} className="text-safe" />{' '}
                box · Terbuang:{' '}
                <AnimatedCounter value={wastedQuota} className="text-risk" />{' '}
                box · Sisa:{' '}
                <AnimatedCounter value={remainingQuota} /> box
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4 font-mono text-[10px] uppercase tracking-[0.08em] text-ink-muted">
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className="size-2.5 bg-safe" />
                Sah ({validAllocated})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className="size-2.5 bg-risk" />
                Terbuang ({wastedQuota})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="size-2.5 border border-hairline bg-subtle"
                />
                Sisa ({remainingQuota})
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
                  className={`vg-meter-cell h-7 border transition-colors duration-300 ${tone}`}
                />
              )
            })}
          </div>
        </div>

        {/* High-contrast unified 2-column decision gate: Dark High-Risk vs Light Medium-Batch */}
        <div className="grid grid-cols-1 border border-hairline md:grid-cols-2 md:divide-x md:divide-hairline">
          <article
            data-surface="dark"
            className="vg-card-left flex flex-col justify-between gap-6 bg-night p-7 text-on-night sm:p-8"
          >
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 bg-risk px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-white">
                  <FileWarning
                    className="size-3.5"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                  Risiko Tinggi · Wajib 1-per-1
                </span>
                <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-on-night-muted">
                  TANPA SETUJU MASSAL
                </span>
              </div>

              <h3 className="font-display text-xl font-semibold tracking-[-0.02em] text-white">
                Penahanan Verifikasi &amp; Bundel PDF IASC
              </h3>

              <p className="text-sm leading-relaxed text-white/80">
                Menampilkan perbandingan berdampingan antara klaim struk dan
                catatan bank tanpa tombol setuju massal dan tanpa vonis
                otomatis.
              </p>
            </div>

            <div className="border-t border-white/15 pt-4 font-mono text-[11px] uppercase tracking-[0.08em] text-focus-dark">
              Setiap penahanan mencantumkan bukti selisih mutasi &amp; draf
              balasan
            </div>
          </article>

          <article className="vg-card-right flex flex-col justify-between gap-6 bg-surface p-7 text-ink sm:p-8">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 border border-safe-border bg-safe-bg px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-safe">
                  <ShieldCheck
                    className="size-3.5"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                  Risiko Sedang · Persetujuan Batch
                </span>
                <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-muted">
                  MUTASI COCOK
                </span>
              </div>

              <h3 className="font-display text-xl font-semibold tracking-[-0.02em] text-ink">
                Alokasi Valid &amp; Koreksi Porsi Dapur
              </h3>

              <p className="text-sm leading-relaxed text-ink-muted">
                Pemilik dapat mengubah jumlah box dengan kontrol tambah/kurang,
                menambah catatan dapur, dan menyetujui beberapa pesanan sah
                sekaligus.
              </p>
            </div>

            <p className="inline-flex items-center gap-2 border-t border-hairline pt-4 font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-accent">
              <SlidersHorizontal
                className="size-3.5 shrink-0"
                strokeWidth={2}
                aria-hidden="true"
              />
              <span>Kuota dikunci aman agar porsi tidak terpotong ganda</span>
            </p>
          </article>
        </div>
        </div>
      </div>
    </section>
  )
}
