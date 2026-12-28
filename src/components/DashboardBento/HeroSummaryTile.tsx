import { AlertTriangle } from 'lucide-react'
import { Link } from 'react-router-dom'
import type {
  IncomingChatSummary,
  KitchenStock,
  PendingApproval,
} from '../../types/api'
import { AnimatedCounter } from '../ui/AnimatedCounter'

interface HeroSummaryTileProps {
  chats: IncomingChatSummary[]
  stocks: KitchenStock[]
  pendingApprovals: PendingApproval[]
}

export function HeroSummaryTile({
  chats,
  stocks,
  pendingApprovals,
}: HeroSummaryTileProps) {
  const pendingCount = pendingApprovals.filter(
    (p) => p.approval_status === 'PENDING',
  ).length
  const highRiskCount = pendingApprovals.filter(
    (p) => p.approval_status === 'PENDING' && p.risk_level === 'HIGH',
  ).length
  const remainingQuota = stocks.reduce((sum, s) => sum + s.quota_remaining, 0)
  const totalQuota = stocks.reduce((sum, s) => sum + s.quota_total, 0)

  return (
    <section
      aria-label="Ringkasan Dapur Hari Ini"
      className="flex min-w-0 flex-col gap-4 rounded-[22px] border border-hairline bg-surface p-5 sm:p-6"
    >
      <div className="space-y-1">
        <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-ink">
          <span className="wayfarer-star size-3 bg-accent" aria-hidden="true" />
          <span className="text-accent">01</span>
          <span>Buku Kas Dapur Harian</span>
        </p>
        <h1 className="text-[clamp(1.5rem,2.4vw,2rem)] font-bold leading-tight tracking-[-0.03em] text-ink">
          Halo, Dapur Ibu Sari.
        </h1>
      </div>

      {/* 3 scannable KPI tiles (all >= 44px touch targets, zero duplicate quota bar) */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
        <Link
          to="/pesanan"
          className="rounded-[14px] border border-hairline bg-canvas px-3 py-3 text-left transition-colors hover:border-ink no-underline"
        >
          <p className="text-xs font-medium text-ink-muted">Pesanan</p>
          <p className="mt-1 font-display text-2xl sm:text-3xl font-bold leading-none tabular-nums text-ink">
            <AnimatedCounter value={chats.length} />
          </p>
        </Link>

        <Link
          to="/persetujuan"
          className={`rounded-[14px] border px-3 py-3 text-left transition-colors no-underline ${
            highRiskCount > 0
              ? 'border-risk-border bg-risk-bg hover:border-risk'
              : 'border-hairline bg-canvas hover:border-ink'
          }`}
        >
          <p
            className={`text-xs font-medium ${
              highRiskCount > 0 ? 'text-risk' : 'text-ink-muted'
            }`}
          >
            Perlu Dicek
          </p>
          <p
            className={`mt-1 font-display text-2xl sm:text-3xl font-bold leading-none tabular-nums ${
              highRiskCount > 0 ? 'text-risk' : 'text-ink'
            }`}
          >
            <AnimatedCounter value={pendingCount} />
          </p>
        </Link>

        <Link
          to="/stok"
          className="rounded-[14px] border border-hairline bg-canvas px-3 py-3 text-left transition-colors hover:border-ink no-underline"
        >
          <p className="text-xs font-medium text-ink-muted">Sisa Box</p>
          <p className="mt-1 font-display text-2xl sm:text-3xl font-bold leading-none tabular-nums text-accent">
            <AnimatedCounter value={remainingQuota} />
            <span className="ml-0.5 text-xs font-medium text-ink-muted">
              /{totalQuota}
            </span>
          </p>
        </Link>
      </div>

      {/* Above-the-fold urgent action bar when items await human decision */}
      {pendingCount > 0 && (
        <div
          className={`flex flex-col gap-3 rounded-[14px] border p-4 sm:flex-row sm:items-center sm:justify-between ${
            highRiskCount > 0
              ? 'border-risk-border bg-risk-bg'
              : 'border-safe-border bg-safe-bg'
          }`}
        >
          <div className="flex items-start gap-2.5">
            {highRiskCount > 0 && (
              <AlertTriangle
                className="mt-0.5 size-4 shrink-0 text-risk"
                strokeWidth={2}
                aria-hidden="true"
              />
            )}
            <div className="space-y-0.5">
              <p
                className={`text-sm font-bold ${
                  highRiskCount > 0 ? 'text-risk' : 'text-safe'
                }`}
              >
                {highRiskCount > 0
                  ? `${highRiskCount} struk tidak cocok, ${pendingCount} menunggu putusan`
                  : `${pendingCount} pesanan siap Anda setujui`}
              </p>
              <p className="font-serif text-xs text-ink-muted">
                Stok belum terpotong sampai Anda menyetujuinya.
              </p>
            </div>
          </div>

          <Link
            to="/persetujuan"
            className={`inline-flex min-h-11 w-full sm:w-auto shrink-0 items-center justify-center rounded-full px-5 py-2.5 text-sm font-semibold text-white no-underline transition-all duration-200 hover:-translate-y-px ${
              highRiskCount > 0
                ? 'bg-risk hover:bg-risk-hover'
                : 'bg-ink hover:bg-ink-hover'
            }`}
          >
            Tinjau &amp; Putuskan ({pendingCount})
          </Link>
        </div>
      )}
    </section>
  )
}
