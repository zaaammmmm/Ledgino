import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import type {
  IncomingChatSummary,
  KitchenStock,
  PendingApproval,
} from '@/types/api'
import { formatIdr, formatSlotLabel } from '@/lib/formatters'
import {
  computeActiveSlotMetrics,
  computeCashflowSummary,
} from '@/lib/dashboard/quotaChartGeometry'
import { CashflowDonutCard } from './CashflowDonutCard'
import { QuotaMobileCard } from './QuotaMobileCard'
import { QuotaScheduleList } from './QuotaScheduleList'
import { QuotaSteppedPie } from './QuotaSteppedPie'

interface QuotaRadialBoardProps {
  stocks: KitchenStock[]
  selectedSlotId: string | null
  onSelectSlot: (id: string) => void
  chats: IncomingChatSummary[]
  pendingApprovals: PendingApproval[]
}

export function QuotaRadialBoard({
  stocks,
  selectedSlotId,
  onSelectSlot,
  chats,
  pendingApprovals,
}: QuotaRadialBoardProps) {
  const visibleStocks = useMemo(() => stocks.slice(0, 3), [stocks])
  const activeStock = useMemo(() => {
    if (visibleStocks.length === 0) return null
    return (
      visibleStocks.find((s) => s.id === selectedSlotId) ?? visibleStocks[0]
    )
  }, [visibleStocks, selectedSlotId])

  const pendingCount = pendingApprovals.filter(
    (p) => p.approval_status === 'PENDING',
  ).length
  const highRiskCount = pendingApprovals.filter(
    (p) => p.approval_status === 'PENDING' && p.risk_level === 'HIGH',
  ).length

  const cashflow = useMemo(() => computeCashflowSummary(chats), [chats])
  const slotMetrics = useMemo(
    () => computeActiveSlotMetrics(activeStock, pendingApprovals),
    [activeStock, pendingApprovals],
  )

  return (
    <section
      data-tour="quota-board"
      aria-label="Grafik Kuota Loyang dan Keamanan Dana"
    >
      <QuotaMobileCard
        visibleStocks={visibleStocks}
        activeStock={activeStock}
        onSelectSlot={onSelectSlot}
        slotMetrics={slotMetrics}
        cashflow={cashflow}
      />

      {/* Tablet & Desktop Full Visual Board (md+) */}
      <div className="hidden md:grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="flex flex-col justify-between rounded-[22px] border border-hairline bg-surface p-5 sm:p-6 space-y-5 lg:col-span-7 text-left">
          <header className="flex flex-col gap-3 border-b border-hairline pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-0.5">
              <h2 className="text-base font-bold tracking-[-0.015em] text-ink">
                Kapasitas Loyang Dapur
              </h2>
              <p className="text-xs font-medium text-ink-muted">
                Pilih jadwal masak untuk melihat sisa porsi yang tersedia
              </p>
            </div>
            <Link
              to="/stok"
              className="inline-flex min-h-10 w-full sm:w-auto shrink-0 items-center justify-center rounded-full border border-hairline bg-canvas px-4 text-xs font-semibold text-ink hover:border-ink no-underline whitespace-nowrap"
            >
              Kelola Stok
            </Link>
          </header>

          <div className="grid grid-cols-1 items-center gap-6 sm:grid-cols-12">
            {activeStock ? (
              <QuotaSteppedPie
                activeStock={activeStock}
                slotMetrics={slotMetrics}
              />
            ) : (
              <div className="sm:col-span-6" />
            )}

            <QuotaScheduleList
              visibleStocks={visibleStocks}
              activeStockId={activeStock?.id ?? null}
              onSelectSlot={onSelectSlot}
            />
          </div>

          {activeStock && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-hairline pt-4 text-xs font-medium text-ink-muted">
              <span>
                <strong className="text-ink">
                  {formatSlotLabel(activeStock.po_slot)}
                </strong>{' '}
                · {formatIdr(activeStock.unit_price_idr)} per box
              </span>
              {pendingCount > 0 && (
                <span className="font-semibold text-risk">
                  {pendingCount} pesanan bermasalah tidak memotong kuota loyang
                </span>
              )}
            </div>
          )}
        </div>

        <CashflowDonutCard
          cashflow={cashflow}
          pendingCount={pendingCount}
          highRiskCount={highRiskCount}
        />
      </div>
    </section>
  )
}
