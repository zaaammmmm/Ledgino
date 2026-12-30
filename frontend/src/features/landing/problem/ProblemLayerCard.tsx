import type { ProblemLayer } from '@/data/landingProblem'

interface ProblemLayerCardProps {
  layer: ProblemLayer
  stacked?: boolean
}

export function ProblemLayerCard({
  layer,
  stacked = false,
}: ProblemLayerCardProps) {
  return (
    <article
      aria-live={stacked ? undefined : 'polite'}
      style={{
        backgroundColor: layer.panelBg,
        color: layer.panelFg,
      }}
      className="relative flex flex-col justify-between overflow-hidden rounded-[20px] border border-hairline transition-colors duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] lg:min-h-[360px]"
    >
      <div
        key={stacked ? undefined : `panel-${layer.id}`}
        className={`${stacked ? '' : 'animate-tab-swap '}flex flex-1 flex-col justify-between gap-6 p-5 sm:p-8`}
      >
        {/* 1. Quiet index + title + concise summary */}
        <div className="space-y-2.5">
          <p
            className="text-xs font-semibold tabular-nums"
            style={{ color: layer.panelMuted }}
          >
            {layer.num} / 03
          </p>

          <h3 className="font-display text-2xl font-bold leading-[1.15] tracking-[-0.025em] sm:text-[2.1rem]">
            {layer.title}
          </h3>

          <p
            className="max-w-[46ch] text-sm leading-relaxed sm:text-base"
            style={{ color: layer.panelMuted }}
          >
            {layer.summary}
          </p>
        </div>

        {/* 2. Two crisp key figures (no heavy nested telemetry box) */}
        <dl
          className="grid grid-cols-2 gap-4 py-4"
          style={{
            borderTop: `1px solid ${layer.panelDivider}`,
            borderBottom: `1px solid ${layer.panelDivider}`,
          }}
        >
          {layer.chips.map((chip) => (
            <div key={chip.label} className="space-y-1">
              <dd className="font-display text-2xl font-semibold leading-none tracking-[-0.025em] tabular-nums sm:text-3xl">
                {chip.value}
              </dd>
              <dt
                className="text-xs font-medium"
                style={{ color: layer.panelMuted }}
              >
                {chip.label}
              </dt>
            </div>
          ))}
        </dl>

        {/* 3. Single concise takeaway line */}
        <p className="text-sm font-medium leading-relaxed">
          {layer.measureText}
        </p>
      </div>
    </article>
  )
}
