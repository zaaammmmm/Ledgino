import { useRef } from 'react'
import { SectionBadge } from '../shared/SectionBadge'
import { useSectionReveal } from '../../../hooks/useSectionReveal'
import { EvidenceLedgerTable } from './EvidenceLedgerTable'
import { PROBLEM_LAYERS } from './problemData'
import { ProblemIsometricStack } from './ProblemIsometricStack'
import { ProblemLayerCard } from './ProblemLayerCard'
import { useProblemScroll } from './useProblemScroll'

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
      className="border-t border-hairline bg-surface py-16 lg:py-24"
    >
      <div className="mx-auto max-w-[1440px] space-y-12 px-4 sm:px-6 lg:px-8">
        <div ref={stageRef} className="space-y-8 bg-surface lg:space-y-10">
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
                className="font-display text-[clamp(1.85rem,3.6vw,2.75rem)] font-medium leading-[1.1] tracking-[-0.03em] text-ink"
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
              className="sticky top-0 z-20 -mx-4 space-y-2 border-b border-hairline bg-surface px-4 pt-2.5 pb-2.5 sm:-mx-6 sm:px-6 lg:static lg:mx-0 lg:space-y-4 lg:border-b-0 lg:bg-transparent lg:p-0"
            >
              {/* Interactive mobile step selector (below lg) */}
              <div
                role="tablist"
                aria-label="Pilih lapis masalah"
                className="grid grid-cols-3 border border-hairline lg:hidden"
              >
                {PROBLEM_LAYERS.map((layer, idx) => (
                  <button
                    key={layer.id}
                    type="button"
                    role="tab"
                    aria-selected={activeIdx === idx}
                    onClick={() => scrollToLayer(idx)}
                    className={`flex min-h-11 items-center justify-center px-2 py-1.5 text-[11px] font-semibold tracking-[0.04em] transition-colors ${
                      activeIdx === idx
                        ? 'bg-ink text-white'
                        : 'bg-canvas text-ink-muted hover:text-ink'
                    }`}
                  >
                    {layer.num} · {layer.shortLabel.split(' ')[0]}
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
