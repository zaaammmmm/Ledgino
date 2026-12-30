import { useRef } from 'react'
import { PROBLEM_LAYERS } from '@/data/landingProblem'
import { useSectionReveal } from '@/hooks/useSectionReveal'
import { SectionBadge } from '../shared/SectionBadge'
import { EvidenceLedgerTable } from './EvidenceLedgerTable'
import { ProblemIsometricStack } from './ProblemIsometricStack'
import { ProblemLayerCard } from './ProblemLayerCard'
import { useProblemScroll } from '@/hooks/useProblemScroll'

export function ProblemSection() {
  const {
    activeIdx,
    isCompact,
    sectionRef,
    stageRef,
    explorerRef,
    stickyVisualRef,
    mobileCardRefs,
    evidenceRef,
    scrollToLayer,
  } = useProblemScroll()

  const headerRef = useRef<HTMLElement | null>(null)
  useSectionReveal(headerRef, { start: 'top 78%', stagger: 0.13 })

  const activeLayer = PROBLEM_LAYERS[activeIdx]

  return (
    <section
      id="masalah"
      ref={sectionRef}
      aria-labelledby="problem-heading"
      className="bg-canvas py-12 lg:py-20"
    >
      <div className="mx-auto max-w-[1440px] space-y-10 px-4 sm:px-6 lg:space-y-12 lg:px-8">
        <div
          ref={stageRef}
          className="space-y-8 rounded-[22px] border border-hairline bg-surface p-5 sm:p-7 lg:space-y-10 lg:rounded-[28px] lg:p-10"
        >
          {/* 1. Editorial 12-col Header */}
          <header
            ref={headerRef}
            className="grid grid-cols-1 items-end gap-6 lg:grid-cols-12 lg:gap-8"
          >
            <div className="space-y-4 lg:col-span-7">
              <div data-reveal>
                <SectionBadge label="Masalah Lapangan" />
              </div>

              <h2
                id="problem-heading"
                data-reveal
                className="font-display text-[clamp(1.85rem,3.6vw,2.75rem)] font-bold leading-[1.1] tracking-[-0.03em] text-ink"
              >
                <span>Kuota bocor di jam sibuk. </span>
                <span
                  style={{
                    color:
                      'color-mix(in srgb, var(--ink-primary) 50%, transparent)',
                  }}
                >
                  Tiga lapis penyebabnya.
                </span>
              </h2>
            </div>

            <div
              data-reveal
              className="lg:col-span-4 lg:col-start-9 lg:border-l lg:border-hairline lg:pl-5"
            >
              <p className="text-sm leading-relaxed text-ink-muted sm:text-base">
                Mencatat pesanan dari urutan chat tanpa mencocokkan mutasi bank
                membuat bukti transfer editan menghabiskan kapasitas dapur.
              </p>
            </div>
          </header>

          {/* 2. Scroll-Driven Stacked Isometric Layer Explorer (5fr stack | 7fr detail panel) */}
          <div
            ref={explorerRef}
            className="grid grid-cols-1 items-start gap-6 bg-surface lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-center lg:gap-10"
          >
            {/* Left 5fr: Sticky visual stage on mobile (<1024px), centered pinned column on desktop */}
            <div
              ref={stickyVisualRef}
              className="sticky top-0 z-20 -mx-5 space-y-2.5 border-b border-hairline bg-surface/95 px-5 pt-3 pb-3 backdrop-blur-md sm:-mx-7 sm:px-7 lg:static lg:mx-0 lg:space-y-4 lg:border-b-0 lg:bg-transparent lg:p-0 lg:backdrop-blur-none"
            >
              {/* Interactive mobile step selector (Dashboard segmented pill bar) */}
              <div
                role="tablist"
                aria-label="Pilih lapis masalah"
                className="grid grid-cols-3 gap-1 rounded-full border border-hairline bg-canvas p-1 lg:hidden"
              >
                {PROBLEM_LAYERS.map((layer, idx) => (
                  <button
                    key={layer.id}
                    type="button"
                    role="tab"
                    aria-selected={activeIdx === idx}
                    onClick={() => scrollToLayer(idx)}
                    className={`t-press flex min-h-10 items-center justify-center rounded-full px-2 py-1.5 text-[11px] font-semibold tracking-[0.02em] ${
                      activeIdx === idx
                        ? 'bg-ink text-white'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {layer.num} Â· {layer.shortLabel.split(' ')[0]}
                  </button>
                ))}
              </div>

              <ProblemIsometricStack
                activeIdx={activeIdx}
                isCompact={isCompact}
                onSelectLayer={scrollToLayer}
              />
            </div>

            {/* Right 7fr: Desktop pinned single detail card */}
            <div className="hidden lg:block">
              <ProblemLayerCard layer={activeLayer} />
            </div>

            {/* Mobile & tablet (<1024px): 3 spacious scrollable layer cards below sticky visual */}
            <div className="space-y-5 pb-4 lg:hidden">
              {PROBLEM_LAYERS.map((layer, idx) => (
                <div
                  key={layer.id}
                  ref={(el) => {
                    mobileCardRefs.current[idx] = el
                  }}
                >
                  <ProblemLayerCard layer={layer} stacked />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 3. Editorial Audit Evidence Ledger Table */}
        <EvidenceLedgerTable evidenceRef={evidenceRef} />
      </div>
    </section>
  )
}
