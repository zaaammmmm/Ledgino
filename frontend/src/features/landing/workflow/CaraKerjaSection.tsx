import { useRef } from 'react'
import { SplitText } from '@/components/ui/text-animations/SplitText'
import { WORKFLOW_SCENARIOS } from '@/data/landingWorkflow'
import type { WorkflowScenario } from '@/data/landingWorkflow'
import { useSectionReveal } from '@/hooks/useSectionReveal'
import { SectionBadge } from '../shared/SectionBadge'
import { DefisitSemuVisual } from './DefisitSemuVisual'
import { KlaimGandaVisual } from './KlaimGandaVisual'
import { KuotaPenuhVisual } from './KuotaPenuhVisual'
import { useWorkflowScroll } from '@/hooks/useWorkflowScroll'

function renderVisual(id: WorkflowScenario['id']) {
  if (id === 'defisit-semu') return <DefisitSemuVisual />
  if (id === 'kuota-penuh') return <KuotaPenuhVisual />
  return <KlaimGandaVisual />
}

export function CaraKerjaSection() {
  const { sectionRef, trackRef, spineFillRef, rowRefs, nodeRefs } =
    useWorkflowScroll()
  const headerRef = useRef<HTMLElement | null>(null)
  useSectionReveal(headerRef, { start: 'top 78%', stagger: 0.13 })

  return (
    <section
      id="cara-kerja"
      ref={sectionRef}
      aria-labelledby="workbench-heading"
      className="bg-canvas py-12 lg:py-20"
    >
      <div className="mx-auto max-w-[1440px] space-y-12 px-4 sm:px-6 lg:space-y-16 lg:px-8">
        <header
          ref={headerRef}
          className="grid grid-cols-1 items-end gap-6 lg:grid-cols-12 lg:gap-8"
        >
          <div className="space-y-4 lg:col-span-7">
            <div data-reveal>
              <SectionBadge label="Cara Kerja" />
            </div>
            <h2
              id="workbench-heading"
              className="font-display text-[clamp(1.85rem,3.4vw,2.75rem)] font-bold leading-[1.1] tracking-[-0.03em] text-ink"
            >
              <SplitText text="Lihat cara Ledgino menyaring" />{' '}
              <span
                style={{
                  color:
                    'color-mix(in srgb, var(--ink-primary) 50%, transparent)',
                }}
              >
                <SplitText text="tiga skenario nyata." delay={0.28} />
              </span>
            </h2>
          </div>

          <div
            data-reveal
            className="lg:col-span-4 lg:col-start-9 lg:border-l lg:border-hairline lg:pl-5"
          >
            <p className="text-sm leading-relaxed text-ink-muted sm:text-base">
              Setiap bukti transfer dicocokkan ke mutasi bank dan sisa kuota
              sebelum pesanan masuk dapur.
            </p>
          </div>
        </header>

        {/* 3-Point Zig-Zag Visual Story + Center Scroll-Drawn Spine */}
        <div ref={trackRef} className="relative space-y-14 lg:space-y-24">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-4 bottom-4 left-1/2 hidden w-px -translate-x-1/2 bg-hairline lg:block"
          >
            <div
              ref={spineFillRef}
              className="h-full w-full origin-top bg-accent"
              style={{ transform: 'scaleY(0)' }}
            />
          </div>

          {WORKFLOW_SCENARIOS.map((scenario, idx) => {
            const visualFirstOnDesktop = idx % 2 === 1
            return (
              <div
                key={scenario.id}
                ref={(el) => {
                  rowRefs.current[idx] = el
                }}
                className="relative grid grid-cols-1 items-center gap-6 lg:grid-cols-12 lg:gap-12"
              >
                <span
                  aria-hidden="true"
                  ref={(el) => {
                    nodeRefs.current[idx] = el
                  }}
                  data-lit="false"
                  className="pointer-events-none absolute top-1/2 left-1/2 z-10 hidden size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-hairline bg-surface ring-4 ring-canvas transition-colors duration-300 data-[lit=true]:border-accent data-[lit=true]:bg-accent lg:block"
                />

                <div
                  data-wf-visual
                  data-side={visualFirstOnDesktop ? 'left' : 'right'}
                  className={`order-1 ${
                    visualFirstOnDesktop
                      ? 'lg:order-1 lg:col-span-6 lg:pr-6'
                      : 'lg:order-2 lg:col-span-6 lg:col-start-7 lg:pl-6'
                  }`}
                >
                  <div className="rounded-[22px] border border-hairline bg-surface p-4 sm:p-6">
                    {renderVisual(scenario.id)}
                  </div>
                </div>

                <div
                  className={`order-2 space-y-3.5 ${
                    visualFirstOnDesktop
                      ? 'lg:order-2 lg:col-span-5 lg:col-start-8 lg:pl-2'
                      : 'lg:order-1 lg:col-span-5 lg:pr-2'
                  }`}
                >
                  <p
                    data-wf-copy
                    className="text-xs font-semibold text-ink-muted tabular-nums"
                  >
                    <span className="text-accent">{scenario.num}</span> Â·{' '}
                    {scenario.kicker}
                  </p>

                  <h3
                    data-wf-copy
                    className="font-display text-2xl font-bold leading-[1.15] tracking-[-0.025em] text-ink sm:text-[2rem]"
                  >
                    {scenario.title}
                  </h3>

                  <p
                    data-wf-copy
                    className="max-w-[40ch] text-sm leading-relaxed text-ink-muted sm:text-base"
                  >
                    {scenario.summary}
                  </p>

                  <p
                    data-wf-copy
                    className="inline-flex rounded-full border border-hairline bg-surface px-3.5 py-1.5 text-xs font-semibold text-ink tabular-nums"
                  >
                    {scenario.outcome}
                  </p>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
