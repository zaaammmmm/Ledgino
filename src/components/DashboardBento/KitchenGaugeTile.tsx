import type { KitchenStock } from '../../types/api'
import { AnimatedCounter } from '../ui/AnimatedCounter'

interface KitchenGaugeTileProps {
  stocks: KitchenStock[]
}

export function KitchenGaugeTile({ stocks }: KitchenGaugeTileProps) {
  const totalQuota = stocks.reduce((sum, s) => sum + s.quota_total, 0)
  const allocatedQuota = stocks.reduce((sum, s) => sum + s.quota_allocated, 0)
  const remainingQuota = Math.max(0, totalQuota - allocatedQuota)
  const ratio = totalQuota > 0 ? Math.min(1, allocatedQuota / totalQuota) : 0
  const percent = Math.round(ratio * 100)

  const radius = 60
  const arcLength = Math.PI * radius
  const dashOffset = arcLength * (1 - ratio)
  const needleAngle = -90 + ratio * 180
  const isNearFull = totalQuota > 0 && remainingQuota <= 2

  return (
    <section
      aria-label="Kapasitas Kuota Dapur"
      className="flex min-w-0 flex-col justify-between rounded-[22px] border border-hairline bg-surface p-5"
    >
      <header className="flex items-center justify-between gap-2">
        <h2 className="text-base font-semibold text-ink">Kapasitas Dapur</h2>
        <span
          className={`rounded-[6px] border px-2 py-0.5 text-xs font-semibold tabular-nums ${
            isNearFull
              ? 'border-wait-border bg-wait-bg text-wait'
              : 'border-safe-border bg-safe-bg text-safe'
          }`}
        >
          {percent}%
        </span>
      </header>

      <div className="my-3 flex flex-col items-center justify-center text-center">
        <svg
          width="156"
          height="90"
          viewBox="0 0 156 90"
          role="img"
          aria-label={`Kuota dapur terisi ${allocatedQuota} dari ${totalQuota} box, tersisa ${remainingQuota} box`}
        >
          <path
            d="M 18 78 A 60 60 0 0 1 138 78"
            fill="none"
            stroke="var(--bg-subtle)"
            strokeWidth="12"
            strokeLinecap="round"
          />
          <path
            d="M 18 78 A 60 60 0 0 1 138 78"
            fill="none"
            stroke={isNearFull ? 'var(--status-wait-fg)' : 'var(--accent)'}
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={arcLength}
            strokeDashoffset={dashOffset}
            className="transition-[stroke-dashoffset] duration-[650ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
          />
          <g
            style={{
              transform: `rotate(${needleAngle}deg)`,
              transformOrigin: '78px 78px',
            }}
            className="transition-transform duration-[650ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
          >
            <line
              x1="78"
              y1="78"
              x2="78"
              y2="34"
              stroke="var(--ink-primary)"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </g>
          <circle cx="78" cy="78" r="5" fill="var(--ink-primary)" />
        </svg>

        <p className="mt-2 font-display text-2xl font-bold leading-none tabular-nums text-ink">
          <AnimatedCounter value={allocatedQuota} /> / {totalQuota}{' '}
          <span className="text-sm font-medium text-ink-muted">box</span>
        </p>
        <p className="mt-1.5 text-sm font-medium text-ink-muted tabular-nums">
          {totalQuota === 0
            ? 'Belum ada kuota aktif'
            : remainingQuota === 0
              ? 'Semua kuota sudah penuh'
              : `Sisa ${remainingQuota} box lagi`}
        </p>
      </div>
    </section>
  )
}
