import type { KitchenStock } from '@/types/api'
import { formatSlotLabel } from '@/lib/formatters'
import { ListPagination } from '@/components/ui/ListPagination'
import { usePagination } from '@/hooks/usePagination'

interface QuotaScheduleListProps {
  visibleStocks: KitchenStock[]
  activeStockId: string | null
  onSelectSlot: (id: string) => void
}

export function QuotaScheduleList({
  visibleStocks,
  activeStockId,
  onSelectSlot,
}: QuotaScheduleListProps) {
  const pagination = usePagination(visibleStocks, 4)

  return (
    <div className="space-y-2.5 sm:col-span-6">
      {pagination.pageItems.map((stock) => {
        const isSelected = stock.id === activeStockId
        const pct =
          stock.quota_total > 0
            ? Math.round((stock.quota_allocated / stock.quota_total) * 100)
            : 0
        const isNearFull = stock.quota_remaining <= 2
        const miniR = 16
        const miniCirc = 2 * Math.PI * miniR
        const miniOffset = miniCirc * (1 - pct / 100)

        return (
          <button
            key={stock.id}
            type="button"
            onClick={() => onSelectSlot(stock.id)}
            className={`flex w-full items-center justify-between gap-3 rounded-[16px] border p-3.5 text-left transition-all duration-200 ${
              isSelected
                ? 'border-ink bg-surface text-ink shadow-[0_6px_18px_rgba(15,23,42,0.06)]'
                : 'border-hairline bg-canvas/65 text-ink hover:border-ink/30 hover:bg-canvas'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <svg
                viewBox="0 0 40 40"
                className="size-10 shrink-0"
                aria-hidden="true"
              >
                <circle
                  cx="20"
                  cy="20"
                  r={miniR}
                  fill="none"
                  stroke="#e2e8f0"
                  strokeWidth="4"
                />
                <circle
                  cx="20"
                  cy="20"
                  r={miniR}
                  fill="none"
                  stroke={isNearFull ? '#0f172a' : '#0369a1'}
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeDasharray={miniCirc}
                  strokeDashoffset={miniOffset}
                  transform="rotate(-90 20 20)"
                />
                <text
                  x="20"
                  y="23"
                  textAnchor="middle"
                  className="fill-ink text-[9px] font-bold tabular-nums"
                >
                  {pct}%
                </text>
              </svg>

              <div className="min-w-0">
                <p className="truncate text-sm font-bold tracking-[-0.01em] text-ink">
                  {formatSlotLabel(stock.po_slot)}
                </p>
                <p className="truncate text-xs font-medium text-ink-muted">
                  {stock.menu_name}
                  {stock.category ? ` · ${stock.category}` : ''}
                </p>
              </div>
            </div>

            <div className="shrink-0 text-right">
              <span
                className={`inline-block rounded-full border px-2.5 py-1 text-[11px] font-semibold tabular-nums ${
                  isNearFull
                    ? 'border-ink/20 bg-canvas text-ink'
                    : 'border-accent/25 bg-accent-soft/50 text-accent'
                }`}
              >
                Sisa {stock.quota_remaining} box
              </span>
            </div>
          </button>
        )
      })}
      <ListPagination
        page={pagination.page}
        totalPages={pagination.totalPages}
        totalItems={pagination.totalItems}
        startIndex={pagination.startIndex}
        endIndex={pagination.endIndex}
        onPageChange={pagination.setPage}
        itemLabel="jadwal"
        compact
        className="px-0 sm:px-0 pb-0"
      />
    </div>
  )
}
