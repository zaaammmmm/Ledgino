import { Link } from 'react-router-dom'
import type { KitchenStock } from '@/types/api'
import { CountUpNumber } from '@/components/ui/CountUpNumber'
import { formatIdr, formatSlotLabel } from '@/lib/formatters'
import type {
  ActiveSlotMetrics,
  CashflowSummary,
} from '@/lib/dashboard/quotaChartGeometry'

interface QuotaMobileCardProps {
  visibleStocks: KitchenStock[]
  activeStock: KitchenStock | null
  onSelectSlot: (id: string) => void
  slotMetrics: ActiveSlotMetrics
  cashflow: CashflowSummary
}

export function QuotaMobileCard({
  visibleStocks,
  activeStock,
  onSelectSlot,
  slotMetrics,
  cashflow,
}: QuotaMobileCardProps) {
  const {
    allocatedPct,
    remainingPct,
    isLow,
    pendingBoxes,
    shortfall,
    orderedVsRemainingGap,
  } = slotMetrics
  const { verifiedRupiah, heldRupiah, allocatedChatsCount } = cashflow

  return (
    <div className="md:hidden rounded-[20px] border border-hairline bg-surface p-4 space-y-4 text-left">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-ink">Kapasitas Loyang</h2>
        <Link
          to="/stok"
          className="inline-flex min-h-11 items-center px-1 text-xs font-semibold text-accent underline no-underline hover:underline"
        >
          Semua jadwal
        </Link>
      </div>

      <div className="t-scroll-strip -mx-1 flex gap-2 overflow-x-auto px-1">
        {visibleStocks.map((stock) => {
          const isSelected = stock.id === activeStock?.id
          const isNearFull = stock.quota_remaining <= 2
          return (
            <button
              key={stock.id}
              type="button"
              onClick={() => onSelectSlot(stock.id)}
              className={`t-press flex min-h-12 shrink-0 items-center gap-2 rounded-full border px-4 text-xs font-semibold tabular-nums ${
                isSelected
                  ? isNearFull
                    ? 'border-ink bg-ink text-white'
                    : 'border-accent bg-accent text-white'
                  : 'border-hairline bg-canvas text-ink'
              }`}
            >
              <span>{formatSlotLabel(stock.po_slot)}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  isSelected
                    ? 'bg-white/20 text-white'
                    : 'bg-surface text-ink-muted'
                }`}
              >
                {stock.quota_remaining} sisa
              </span>
            </button>
          )
        })}
      </div>

      {activeStock && (
        <div className="rounded-[14px] border border-hairline bg-canvas p-4 space-y-2 tabular-nums">
          <div className="flex items-baseline justify-between gap-2">
            <div className="min-w-0">
              <span className="block truncate text-xs font-bold text-ink">
                {activeStock.menu_name}
              </span>
              {activeStock.category && (
                <span className="text-[10px] font-semibold text-accent">
                  {activeStock.category}
                </span>
              )}
            </div>
            <span className="shrink-0 text-xs font-bold text-accent">
              <CountUpNumber
                value={allocatedPct}
                format={(v) => `${v}% terisi`}
              />
            </span>
          </div>

          <div className="flex h-3 w-full gap-1 overflow-hidden rounded-full bg-surface p-[2px] border border-hairline">
            {allocatedPct > 0 && (
              <div
                style={{ width: `${allocatedPct}%` }}
                className={`h-full rounded-full transition-[width] duration-300 ${
                  isLow ? 'bg-ink' : 'bg-accent'
                }`}
              />
            )}
            {remainingPct > 0 && (
              <div
                style={{ width: `${remainingPct}%` }}
                className="h-full rounded-full border border-dashed border-accent/60 bg-accent-soft/50 transition-[width] duration-300"
              />
            )}
          </div>

          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="text-ink">
              Dipesan <CountUpNumber value={activeStock.quota_allocated} /> box
            </span>
            <span className="text-ink-muted">
              Sisa{' '}
              <strong className="text-ink">
                <CountUpNumber value={activeStock.quota_remaining} />
              </strong>{' '}
              / {activeStock.quota_total}
            </span>
          </div>

          <p
            className={`text-[11px] font-semibold ${
              shortfall > 0 ? 'text-risk' : 'text-ink-muted'
            }`}
          >
            {shortfall > 0
              ? `Antrean +${pendingBoxes} box · kurang ${shortfall} box`
              : `Selisih ${orderedVsRemainingGap} box antara dipesan & sisa`}
          </p>
        </div>
      )}

      <div className="border-t border-hairline pt-4 space-y-2">
        <div className="grid grid-cols-2 gap-2 tabular-nums">
          <div className="rounded-[14px] border border-hairline bg-canvas p-3">
            <span className="block text-[10px] font-semibold text-accent">
              Uang Cocok ({allocatedChatsCount})
            </span>
            <p className="mt-0.5 text-sm font-bold text-ink">
              <CountUpNumber value={verifiedRupiah} format={formatIdr} />
            </p>
          </div>
          <div
            className={`rounded-[14px] border p-3 ${
              heldRupiah > 0
                ? 'border-risk-border bg-risk-bg'
                : 'border-hairline bg-canvas'
            }`}
          >
            <span
              className={`block text-[10px] font-semibold ${
                heldRupiah > 0 ? 'text-risk' : 'text-ink-muted'
              }`}
            >
              Uang Ditahan
            </span>
            <p
              className={`mt-0.5 text-sm font-bold ${
                heldRupiah > 0 ? 'text-risk' : 'text-ink'
              }`}
            >
              <CountUpNumber value={heldRupiah} format={formatIdr} />
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
