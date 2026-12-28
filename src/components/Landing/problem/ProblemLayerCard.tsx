import type { RefObject } from 'react'
import { ArrowRight } from 'lucide-react'
import { PROBLEM_LAYERS } from './problemData'
import type { ProblemLayer } from './problemData'

interface ProblemLayerCardProps {
  layer: ProblemLayer
  idx: number
  activeIdx: number
  progressBarRef?: RefObject<HTMLDivElement | null>
  stacked?: boolean
}

export function ProblemLayerCard({
  layer,
  idx,
  activeIdx,
  progressBarRef,
  stacked = false,
}: ProblemLayerCardProps) {
  return (
    <article
      aria-live={stacked ? undefined : 'polite'}
      style={{
        backgroundColor: layer.panelBg,
        color: layer.panelFg,
      }}
      className="relative flex flex-col justify-between overflow-hidden border border-hairline transition-colors duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] lg:min-h-[430px]"
    >
      {/* Top 2px progress bar (scrubbed on desktop, full on stacked mobile card) */}
      <div
        aria-hidden="true"
        className="h-[2px] w-full"
        style={{ backgroundColor: layer.panelDivider }}
      >
        <div
          ref={progressBarRef}
          className="h-full w-full origin-left"
          style={{
            backgroundColor: layer.isDarkPanel ? '#f87171' : '#0b1220',
            transform: stacked ? 'scaleX(1)' : 'scaleX(0.05)',
          }}
        />
      </div>

      <div
        key={stacked ? undefined : `panel-${layer.id}`}
        className={`${stacked ? '' : 'animate-tab-swap '}flex flex-1 flex-col justify-between gap-4 p-4 sm:gap-5 sm:p-7`}
      >
        {/* Layer head + scroll step progress indicator */}
        <div className="space-y-1.5 sm:space-y-2">
          <div className="flex items-center justify-between gap-2">
            <p
              className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] tabular-nums"
              style={{ color: layer.panelMuted }}
            >
              TAHAP {layer.num} DARI 03
            </p>

            <div
              aria-hidden="true"
              className="inline-flex items-center gap-2 font-mono text-[10px] font-medium uppercase tracking-[0.1em]"
              style={{ color: layer.panelMuted }}
            >
              <span>GULIR LAPIS</span>
              <span className="inline-flex items-center gap-1">
                {PROBLEM_LAYERS.map((step, i) => {
                  const isCurrent = (stacked ? idx : activeIdx) === i
                  return (
                    <span
                      key={step.id}
                      className="h-1.5 transition-all duration-300"
                      style={{
                        width: isCurrent ? '16px' : '6px',
                        backgroundColor: isCurrent
                          ? layer.isDarkPanel
                            ? '#f87171'
                            : '#0b1220'
                          : layer.panelDivider,
                      }}
                    />
                  )
                })}
              </span>
            </div>
          </div>

          <h3 className="font-display text-xl font-medium tracking-[-0.025em] sm:text-[2rem]">
            {layer.title}
          </h3>

          <p
            className="max-w-[54ch] text-xs leading-relaxed sm:text-base"
            style={{ color: layer.panelMuted }}
          >
            {layer.summary}
          </p>
        </div>

        {/* Dark #0b1220 Telemetry Strip */}
        <figure className="border border-white/10 bg-[#0b1220] p-4 font-mono text-xs text-white sm:p-5">
          <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5 text-[10px] uppercase tracking-[0.1em] text-white/60 tabular-nums">
            <span>{layer.demoHeaderLeft}</span>
            <span style={{ color: layer.activeDot }}>
              {layer.demoHeaderRight}
            </span>
          </div>

          {idx === 0 && (
            <div className="space-y-2 text-[11px] tabular-nums">
              <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 bg-[#38bdf8] px-3 py-2 font-semibold text-[#0b1220]">
                <span>07:56 · Budi S. (8 box)</span>
                <span>Rp 350.000 · TANPA CEK BANK</span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 px-3 py-1.5 text-white/80">
                <span>07:59 · Ibu Ratna (6 box)</span>
                <span>Rp 270.000 · FOTO MASUK</span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 px-3 py-1.5 text-white/80">
                <span>08:02 · Pak Hendra (4 box)</span>
                <span>Rp 180.000 · FOTO MASUK</span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 px-3 py-1.5 text-white/60">
                <span>08:05 · Mbak Nadia (5 box)</span>
                <span>Rp 225.000 · ANTREAN</span>
              </div>
            </div>
          )}

          {idx === 1 && (
            <div className="space-y-3 text-[11px] tabular-nums">
              <div className="flex flex-wrap items-center justify-between gap-2 text-white/85">
                <span>TERPOTONG STRUK EDITAN</span>
                <span className="font-semibold text-[#fbbf24]">
                  8 BOX · MUTASI RP 0
                </span>
              </div>
              <div
                aria-hidden="true"
                className="grid grid-cols-9 gap-1 sm:grid-cols-18"
              >
                {Array.from({ length: 18 }).map((_, i) => (
                  <div
                    key={i}
                    className={`h-4 ${
                      i < 8
                        ? 'bg-[#ef4444]'
                        : i < 14
                          ? 'bg-[#38bdf8]'
                          : 'bg-white/15'
                    }`}
                  />
                ))}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-white/60">
                <span>8 BOCOR · 6 SAH TERCATAT</span>
                <span>SISA 4 BOX</span>
              </div>
            </div>
          )}

          {idx === 2 && (
            <div className="space-y-2.5 text-[11px] tabular-nums">
              <div className="flex flex-wrap items-center justify-between gap-2 border border-[#ef4444]/40 bg-[#ef4444]/15 px-3 py-2 text-[#fecaca]">
                <span>FIKTIF TERLANJUR MASAK</span>
                <span className="font-semibold">8 BOX · RUGI BAHAN</span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 text-white/80">
                <span>PEMBELI SAH TERPENUHI</span>
                <span>10 BOX</span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 border border-white/15 bg-white/5 px-3 py-2 text-white">
                <span>Mbak Nadia · Rp 225.000 LUNAS</span>
                <span className="font-semibold text-[#f87171]">
                  5 BOX DITOLAK
                </span>
              </div>
            </div>
          )}
        </figure>

        {/* White crisp summary chips */}
        <div className="flex flex-wrap gap-2">
          {layer.chips.map((chip) => (
            <span
              key={chip.label}
              className="inline-flex items-center gap-2 bg-surface px-3 py-1.5 text-xs font-medium text-ink"
            >
              <span>{chip.label}</span>
              <span className="font-mono text-[10px] font-semibold text-ink-muted tabular-nums">
                {chip.value}
              </span>
            </span>
          ))}
        </div>

        {/* Footer measure strip + jump to simulator */}
        <div
          className="flex flex-wrap items-center justify-between gap-3 pt-3.5"
          style={{ borderTop: `1px solid ${layer.panelDivider}` }}
        >
          <div className="space-y-1">
            <p
              className="font-mono text-[10px] font-semibold uppercase tracking-[0.1em]"
              style={{ color: layer.panelMuted }}
            >
              {layer.measureLabel}
            </p>
            <p className="text-xs font-medium sm:text-sm">
              {layer.measureText}
            </p>
          </div>

          <a
            href="#cara-kerja"
            className="inline-flex min-h-9 shrink-0 items-center gap-2 bg-surface px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-subtle"
          >
            <span>Lihat cara Ledgino</span>
            <ArrowRight
              className="size-3.5"
              strokeWidth={2}
              aria-hidden="true"
            />
          </a>
        </div>
      </div>
    </article>
  )
}
