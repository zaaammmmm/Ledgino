import type { RefObject } from 'react'
import { FIELD_EVIDENCE } from './problemData'

interface EvidenceLedgerTableProps {
  evidenceRef: RefObject<HTMLDivElement | null>
}

export function EvidenceLedgerTable({ evidenceRef }: EvidenceLedgerTableProps) {
  return (
    <div ref={evidenceRef} className="border border-hairline bg-surface">
      {/* Top ledger title bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline bg-canvas px-4 py-3 sm:px-6">
        <p className="inline-flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-ink">
          <span
            aria-hidden="true"
            className="inline-block size-1.5 shrink-0 bg-risk"
          />
          <span>DATA RUJUKAN LAPANGAN</span>
        </p>
        <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-muted tabular-nums">
          03 SUMBER TERVERIFIKASI · 2024-2025
        </p>
      </div>

      {/* Desktop column headers */}
      <div
        aria-hidden="true"
        className="hidden border-b border-hairline bg-canvas/45 px-6 py-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-ink-muted lg:grid lg:grid-cols-12 lg:gap-8"
      >
        <span className="lg:col-span-3">SUMBER &amp; PERIODE</span>
        <span className="lg:col-span-4">TEMUAN UTAMA</span>
        <span className="lg:col-span-5">CATATAN LAPANGAN</span>
      </div>

      {/* 3 structured audit rows */}
      <div className="divide-y divide-hairline">
        {FIELD_EVIDENCE.map((item) => (
          <article
            key={item.source}
            className="evidence-ledger-row px-4 py-5 transition-colors duration-200 hover:bg-canvas/55 sm:px-6 sm:py-6 lg:grid lg:grid-cols-12 lg:items-start lg:gap-8"
          >
            <div className="space-y-0.5 lg:col-span-3">
              <h3 className="font-display text-sm font-semibold tracking-[-0.01em] text-ink sm:text-[15px]">
                {item.source}
              </h3>
              <p className="font-mono text-[11px] text-ink-muted">
                {item.meta}
              </p>
            </div>

            <div className="mt-3.5 space-y-1 border-l-2 border-risk pl-3 lg:col-span-4 lg:mt-0 lg:border-l-0 lg:pl-0">
              <p className="font-display text-xl font-semibold leading-tight tracking-[-0.02em] text-risk tabular-nums sm:text-[22px]">
                {item.metric}
              </p>
              <p className="font-mono text-[11px] font-semibold text-ink tabular-nums">
                {item.subMetric}
              </p>
            </div>

            <p className="mt-2.5 text-sm leading-relaxed text-ink-muted lg:col-span-5 lg:mt-0">
              {item.detail}
            </p>
          </article>
        ))}
      </div>
    </div>
  )
}
