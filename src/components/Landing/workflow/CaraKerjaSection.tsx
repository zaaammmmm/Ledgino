import { SectionBadge } from '../shared/SectionBadge'
import { DefisitSemuVisual } from './DefisitSemuVisual'
import { KlaimGandaVisual } from './KlaimGandaVisual'
import { KuotaPenuhVisual } from './KuotaPenuhVisual'
import { useWorkflowScroll } from './useWorkflowScroll'
import { WORKFLOW_SCENARIOS } from './workflowData'
import type { WorkflowScenario } from './workflowData'

function renderVisual(id: WorkflowScenario['id']) {
  if (id === 'defisit-semu') return <DefisitSemuVisual />
  if (id === 'kuota-penuh') return <KuotaPenuhVisual />
  return <KlaimGandaVisual />
}

const CHIP_TONE: Record<WorkflowScenario['chips'][number]['tone'], string> = {
  safe: 'border-safe-border bg-safe-bg text-safe',
  risk: 'border-risk-border bg-risk-bg text-risk',
  info: 'border-info-border bg-info-bg text-info',
}

const CHIP_DOT: Record<WorkflowScenario['chips'][number]['tone'], string> = {
  safe: 'bg-safe',
  risk: 'bg-risk',
  info: 'bg-info',
}

export function CaraKerjaSection() {
  const { sectionRef, trackRef, spineFillRef, rowRefs, nodeRefs } =
    useWorkflowScroll()

  return (
    <section
      id="cara-kerja"
      ref={sectionRef}
      aria-labelledby="workbench-heading"
      className="border-t border-hairline bg-surface py-16 lg:py-24"
    >
      <div className="mx-auto max-w-[1440px] space-y-12 px-4 sm:px-6 lg:space-y-16 lg:px-8">
        {/* Editorial 12-col Header */}
        <header className="grid grid-cols-1 items-end gap-6 lg:grid-cols-12 lg:gap-8">
          <div className="space-y-4 lg:col-span-7">
            <SectionBadge label="Cara Kerja" />
            <h2
              id="workbench-heading"
              className="font-display text-[clamp(1.85rem,3.4vw,2.75rem)] font-medium leading-[1.1] tracking-[-0.03em] text-ink"
            >
              <span>Lihat cara Ledgino menyaring </span>
              <span
                style={{
                  color:
                    'color-mix(in srgb, var(--ink-primary) 50%, transparent)',
                }}
              >
                tiga skenario nyata.
              </span>
            </h2>
          </div>

          <div className="lg:col-span-4 lg:col-start-9 lg:border-l lg:border-hairline lg:pl-5">
            <p className="text-sm leading-relaxed text-ink-muted sm:text-base">
              Setiap kondisi lapangan ditangani langsung lewat pencocokan mutasi
              dan pengaturan kuota agar pesanan pembeli sah tetap aman.
            </p>
          </div>
        </header>

        {/* 3-Point Zig-Zag Visual Story + Center Scroll-Drawn Spine */}
        <div ref={trackRef} className="relative space-y-14 lg:space-y-24">
          {/* Desktop center vertical hairline + scrubbed Trust Blue ink spine */}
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
                {/* Desktop center spine junction node */}
                <span
                  aria-hidden="true"
                  ref={(el) => {
                    nodeRefs.current[idx] = el
                  }}
                  data-lit="false"
                  className="pointer-events-none absolute top-1/2 left-1/2 z-10 hidden size-3 -translate-x-1/2 -translate-y-1/2 border border-hairline bg-surface transition-colors duration-300 data-[lit=true]:border-accent data-[lit=true]:bg-accent lg:block"
                />

                {/* Pure Visual Illustration Column */}
                <div
                  className={`order-1 ${
                    visualFirstOnDesktop
                      ? 'lg:order-1 lg:col-span-6 lg:pr-6'
                      : 'lg:order-2 lg:col-span-6 lg:col-start-7 lg:pl-6'
                  }`}
                >
                  {renderVisual(scenario.id)}
                </div>

                {/* Concise, Scannable Narrative Column */}
                <div
                  className={`order-2 space-y-4 ${
                    visualFirstOnDesktop
                      ? 'lg:order-2 lg:col-span-5 lg:col-start-8 lg:pl-2'
                      : 'lg:order-1 lg:col-span-5 lg:pr-2'
                  }`}
                >
                  <p className="inline-flex bg-ink px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-white">
                    {scenario.kicker}
                  </p>

                  <h3 className="font-display text-2xl font-medium leading-[1.15] tracking-[-0.025em] text-ink sm:text-[2rem]">
                    {scenario.title}
                  </h3>

                  <p className="max-w-[44ch] text-sm leading-relaxed text-ink-muted sm:text-base">
                    {scenario.summary}
                  </p>

                  <div className="flex flex-wrap gap-2 pt-1">
                    {scenario.chips.map((chip) => (
                      <span
                        key={chip.text}
                        className={`inline-flex items-center gap-2 border px-3 py-1.5 font-mono text-[11px] font-semibold tabular-nums ${CHIP_TONE[chip.tone]}`}
                      >
                        <span
                          aria-hidden="true"
                          className={`size-1.5 shrink-0 ${CHIP_DOT[chip.tone]}`}
                        />
                        <span>{chip.text}</span>
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
