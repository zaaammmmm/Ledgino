import { useRef, useState } from 'react'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { DecryptedText } from '@/components/ui/text-animations/DecryptedText'
import { VariableProximity } from '@/components/ui/text-animations/VariableProximity'
import { CLOSING_DEMO_TILES } from '@/data/landingClosing'
import type { ClosingDemoTile } from '@/data/landingClosing'
import { scrollToSection } from '@/hooks/useLenisScroll'
import { useSectionReveal } from '@/hooks/useSectionReveal'
import { getViewerAuthState } from '@/lib/auth'
import { SectionBadge } from '../shared/SectionBadge'
import { ClosingIsometricGrid } from './ClosingIsometricGrid'

const TONE_TEXT: Record<ClosingDemoTile['tone'], string> = {
  safe: 'text-safe',
  risk: 'text-risk',
  wait: 'text-wait',
  info: 'text-info',
}

export function ClosingCtaSection() {
  // Default to left-edge focal tile (index 9: "SELISIH · RP 0") matching aifordevs.org highlight placement
  const [activeIndex, setActiveIndex] = useState(9)
  const sectionRef = useRef<HTMLElement | null>(null)
  const activeTile = CLOSING_DEMO_TILES[activeIndex]
  const viewerState = getViewerAuthState()
  const closingPrimaryCta =
    viewerState === 'authenticated'
      ? { to: '/dashboard', label: 'Kelola Kloter' }
      : viewerState === 'returning'
        ? { to: '/login', label: 'Kelola Kloter' }
        : { to: '/login?mode=daftar', label: 'Mulai Uji Kloter' }
  const previewDestination = viewerState === 'authenticated' ? '/dashboard' : '/login'

  useSectionReveal(sectionRef, { start: 'top 76%', stagger: 0.12 })

  return (
    <section
      id="coba-sekarang"
      ref={sectionRef}
      aria-labelledby="closing-cta-heading"
      className="bg-canvas pt-6 pb-14 text-ink lg:pt-8 lg:pb-20"
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <div className="rounded-[24px] bg-[#38bdf8] px-6 py-12 sm:px-10 sm:py-14 lg:rounded-[32px] lg:px-12 lg:py-16">
          {/* Main CTA + 4x4 Black-Tray Isometric Matrix (exact layout preserved) */}
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center lg:gap-8">
            {/* Left: Headline + pill CTAs + rounded white preview strip */}
            <div className="space-y-6 lg:col-span-5">
              <div className="space-y-4">
                <div data-reveal>
                  <SectionBadge label="Coba Sekarang" tone="dark" />
                </div>

                <h2
                  id="closing-cta-heading"
                  className="font-display text-[clamp(2rem,3.9vw,3.4rem)] font-bold leading-[1.12] tracking-[-0.032em] text-ink"
                >
                  <span className="block overflow-hidden">
                    <span data-reveal-line className="inline-block pb-0.5">
                      <VariableProximity
                        label="Uji setiap kloter PO"
                        containerRef={sectionRef}
                        fromWeight={520}
                        toWeight={820}
                        radius={140}
                      />
                    </span>
                  </span>
                  <span className="block overflow-hidden">
                    <span data-reveal-line className="inline-block pb-0.5">
                      <VariableProximity
                        label="di buku kas demo."
                        containerRef={sectionRef}
                        fromWeight={520}
                        toWeight={820}
                        radius={140}
                      />
                    </span>
                  </span>
                </h2>

                <p
                  data-reveal
                  className="max-w-[50ch] text-base leading-relaxed text-ink/85"
                >
                  Skenario struk editan, kuota penuh, dan klaim ganda siap diuji
                  langsung di buku kas dapur.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-nowrap sm:items-center sm:gap-2.5">
                <Link
                  to={closingPrimaryCta.to}
                  data-reveal
                  className="nav-btn-wipe t-press inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-ink px-3 text-xs font-semibold whitespace-nowrap text-white no-underline sm:min-h-12 sm:gap-2 sm:px-6 sm:text-sm"
                >
                  <span>{closingPrimaryCta.label}</span>
                  <ArrowRight
                    className="nav-btn-arrow size-3.5 shrink-0 sm:size-4"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                </Link>

                {viewerState === 'visitor' ? (
                  <Link
                    to="/login"
                    data-reveal
                    className="nav-btn-wipe nav-btn-wipe-soft t-press inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-surface px-3 text-xs font-semibold whitespace-nowrap text-ink no-underline sm:min-h-12 sm:gap-2 sm:px-5 sm:text-sm"
                  >
                    <span>Masuk Akun Demo</span>
                    <ArrowRight
                      className="nav-btn-arrow size-3.5 shrink-0 text-ink-muted sm:size-4"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                  </Link>
                ) : (
                  <button
                    type="button"
                    data-reveal
                    onClick={() => scrollToSection('alur-verifikasi')}
                    className="nav-btn-wipe nav-btn-wipe-soft t-press inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-surface px-3 text-xs font-semibold whitespace-nowrap text-ink sm:min-h-12 sm:gap-2 sm:px-5 sm:text-sm"
                  >
                    <span>Cek Verifikasi</span>
                    <ArrowRight
                      className="nav-btn-arrow size-3.5 shrink-0 text-ink-muted sm:size-4"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                  </button>
                )}
              </div>

              {/* White interactive preview strip synced to the 16 isometric tiles */}
              <Link
                to={previewDestination}
                data-reveal
                aria-live="polite"
                className="t-press group block rounded-[18px] border border-ink/10 bg-surface p-4 shadow-[0_10px_28px_rgba(15,23,42,0.10)] no-underline hover:bg-canvas sm:p-5"
              >
                <div className="flex items-center justify-between gap-3 text-xs tabular-nums">
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span
                      className={`font-semibold ${TONE_TEXT[activeTile.tone]}`}
                    >
                      {activeTile.category}
                    </span>
                    <span aria-hidden="true" className="text-ink/25">
                      ·
                    </span>
                    <span className="font-medium text-ink-muted">
                      <DecryptedText
                        text={activeTile.meta}
                        trigger="change"
                        durationMs={620}
                      />
                    </span>
                  </p>

                  <ArrowUpRight
                    className="size-4 shrink-0 text-ink-muted transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-ink"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                </div>

                <p className="mt-2 min-h-[2.75rem] line-clamp-2 text-sm font-medium leading-snug text-ink sm:text-[15px]">
                  {activeTile.summary}
                </p>
              </Link>
            </div>

            {/* Right / Bottom: 4x4 Black-Tray Isometric Matrix (untouched) */}
            <div className="lg:col-span-7">
              <ClosingIsometricGrid
                tiles={CLOSING_DEMO_TILES}
                activeIndex={activeIndex}
                onSelect={setActiveIndex}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
