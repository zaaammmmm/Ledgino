import type { KitchenStock } from '../../types/api'

interface QuotaGaugeCardProps {
  stocks: KitchenStock[]
}

export function QuotaGaugeCard({ stocks }: QuotaGaugeCardProps) {
  const totalQuota = stocks.reduce((sum, s) => sum + s.quota_total, 0)
  const allocatedQuota = stocks.reduce((sum, s) => sum + s.quota_allocated, 0)
  const ratio = totalQuota > 0 ? Math.min(1, allocatedQuota / totalQuota) : 0
  const percent = Math.round(ratio * 100)

  const arcLength = Math.PI * 52
  const dashOffset = arcLength * (1 - ratio)

  return (
    <article className="flex flex-col justify-between rounded-[22px] border border-navy/14 bg-surface p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-navy">Integritas Kuota Dapur</h2>
        <span className="rounded bg-valid-tint px-2 py-0.5 text-xs font-semibold tabular-nums text-valid">
          {percent}% terisi
        </span>
      </div>

      <div className="mt-2 flex items-center justify-between gap-4">
        <svg
          viewBox="0 0 128 74"
          width="128"
          height="74"
          role="img"
          aria-label={`Kuota teralokasi ${allocatedQuota} dari ${totalQuota} box (${percent}%)`}
          className="shrink-0"
        >
          <path
            d="M 12 64 A 52 52 0 0 1 116 64"
            fill="none"
            stroke="var(--sky-soft)"
            strokeWidth="12"
            strokeLinecap="round"
          />
          <path
            d="M 12 64 A 52 52 0 0 1 116 64"
            fill="none"
            stroke="var(--ink)"
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={arcLength}
            strokeDashoffset={dashOffset}
          />
          <text
            x="64"
            y="58"
            textAnchor="middle"
            className="fill-navy font-display text-lg font-bold tabular-nums"
          >
            {allocatedQuota}/{totalQuota}
          </text>
        </svg>

        <div className="min-w-0 space-y-1 text-xs text-navy-muted">
          <p className="font-semibold text-navy tabular-nums">
            {totalQuota - allocatedQuota} box tersisa
          </p>
          <p className="leading-relaxed">
            Dijaga kueri <code className="font-mono text-[11px]">FOR UPDATE</code>{' '}
            agar alokasi tidak pernah melebihi stok.
          </p>
        </div>
      </div>
    </article>
  )
}
