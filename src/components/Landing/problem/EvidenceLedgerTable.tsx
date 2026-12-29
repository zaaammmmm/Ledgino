import type { RefObject } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { DecryptedText } from '../../ui/text-animations/DecryptedText'
import { FIELD_EVIDENCE } from './problemData'

interface EvidenceLedgerTableProps {
  evidenceRef: RefObject<HTMLDivElement | null>
}

export function EvidenceLedgerTable({ evidenceRef }: EvidenceLedgerTableProps) {
  const { iasc, biAspi, umkmCase } = FIELD_EVIDENCE

  return (
    <div ref={evidenceRef} className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
        <p className="inline-flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-ink">
          <span
            aria-hidden="true"
            className="inline-block size-1.5 shrink-0 bg-risk"
          />
          <span>DATA RUJUKAN LAPANGAN</span>
        </p>
        <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-muted tabular-nums">
          03 SUMBER · 2024-2026
        </p>
      </div>

      {/* Minimalist Asymmetric Bento Grid (7/5 then 5/7) */}
      <div className="grid grid-cols-1 gap-px border border-hairline bg-hairline md:grid-cols-12">
        {/* Tile 1 (7 cols · Dark Night): OJK & IASC */}
        <article
          data-surface="dark"
          className="evidence-ledger-row flex flex-col justify-between gap-6 bg-night p-5 text-on-night sm:p-7 md:col-span-7"
        >
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="font-display text-sm font-semibold text-white">
              {iasc.source}
            </h3>
            <span className="text-xs text-on-night-muted tabular-nums">
              {iasc.period}
            </span>
          </div>

          <div className="flex flex-wrap items-end gap-x-10 gap-y-4">
            <div>
              <p className="font-display text-[clamp(2.25rem,4.2vw,3.25rem)] font-semibold leading-none tracking-[-0.03em] text-white tabular-nums">
                <DecryptedText text={iasc.metric} trigger="view" durationMs={1050} />
              </p>
              <p className="mt-1.5 text-xs text-on-night-muted">
                {iasc.metricUnit}
              </p>
            </div>

            <div className="sm:border-l sm:border-white/15 sm:pl-6">
              <p className="font-display text-2xl font-semibold leading-none tracking-[-0.025em] text-[#fca5a5] tabular-nums sm:text-3xl">
                <DecryptedText text={iasc.lossMetric} trigger="view" durationMs={1150} />
              </p>
              <p className="mt-1.5 text-xs text-on-night-muted">
                {iasc.lossLabel}
              </p>
            </div>
          </div>

          <p className="max-w-[50ch] text-sm leading-relaxed text-white/75">
            {iasc.detail}
          </p>

          <div className="flex flex-wrap gap-2">
            {iasc.links.map((link) => (
              <a
                key={link.href}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-1.5 border border-white/20 bg-white/5 px-3 py-1.5 text-xs font-medium text-focus-dark no-underline transition-colors hover:border-focus-dark hover:bg-white/10"
              >
                <span>{link.label}</span>
                <ArrowUpRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
              </a>
            ))}
          </div>
        </article>

        {/* Tile 2 (5 cols · Light Surface): BI & ASPI */}
        <article className="evidence-ledger-row flex flex-col justify-between gap-5 bg-surface p-5 text-ink sm:p-7 md:col-span-5">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="font-display text-sm font-semibold text-ink">
              {biAspi.source}
            </h3>
            <span className="text-xs text-ink-muted tabular-nums">
              {biAspi.period}
            </span>
          </div>

          <div className="space-y-1">
            <p className="font-display text-2xl font-semibold leading-tight tracking-[-0.025em] text-risk">
              {biAspi.metric}
            </p>
            <p className="text-sm text-ink-muted">{biAspi.detail}</p>
          </div>

          <div className="flex flex-wrap gap-2">
            {biAspi.links.map((link) => (
              <a
                key={link.href}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-1.5 border border-hairline bg-canvas px-3 py-1.5 text-xs font-medium text-ink no-underline transition-colors hover:border-ink hover:bg-ink hover:text-white"
              >
                <span>{link.label}</span>
                <ArrowUpRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
              </a>
            ))}
          </div>
        </article>

        {/* Tile 3 (5 cols · Canvas Stat): > 790 ribu Rekening Diblokir */}
        <article className="evidence-ledger-row flex flex-col justify-between gap-4 bg-canvas p-5 text-ink sm:p-7 md:col-span-5">
          <span className="text-xs font-semibold text-ink-muted">
            IASC · Pemblokiran
          </span>

          <div>
            <p className="font-display text-[clamp(2rem,3.4vw,2.75rem)] font-semibold leading-none tracking-[-0.03em] text-risk tabular-nums">
              <DecryptedText text={iasc.blockedMetric} trigger="view" durationMs={1050} />
            </p>
            <p className="mt-1.5 text-sm font-medium text-ink">
              {iasc.blockedLabel}
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
              {iasc.blockedDetail}
            </p>
          </div>
        </article>

        {/* Tile 4 (7 cols · Surface): PO Kuliner UMKM */}
        <article className="evidence-ledger-row flex flex-col justify-between gap-5 bg-surface p-5 text-ink sm:p-7 md:col-span-7">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="font-display text-sm font-semibold text-ink">
              {umkmCase.source}
            </h3>
            <span className="text-xs text-ink-muted tabular-nums">
              {umkmCase.period}
            </span>
          </div>

          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-1">
              <p className="font-display text-2xl font-semibold leading-tight tracking-[-0.025em] text-risk">
                {umkmCase.metric}
              </p>
              <p className="max-w-[44ch] text-sm text-ink-muted">
                {umkmCase.detail}
              </p>
            </div>

            <a
              href={umkmCase.actionHref}
              className="inline-flex min-h-11 shrink-0 items-center gap-1.5 border border-hairline bg-canvas px-3.5 py-1.5 text-xs font-semibold text-accent no-underline transition-colors hover:border-accent hover:bg-accent hover:text-white"
            >
              <span>{umkmCase.actionLabel}</span>
              <ArrowUpRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
            </a>
          </div>
        </article>
      </div>
    </div>
  )
}
