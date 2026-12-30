import { CheckCircle2, Clock, ShieldAlert } from 'lucide-react'
import { formatIdr } from '@/lib/formatters'
import { CountUpNumber } from '@/components/ui/CountUpNumber'
import type {
  OrderFilterKey,
  OrdersMoneySummary,
} from '@/lib/orders/ordersAnalytics'

interface OrdersMoneySummaryCardProps {
  summary: OrdersMoneySummary
  totalChats: number
  activeFilter: OrderFilterKey
  onSelectFilter: (filter: OrderFilterKey) => void
}

export function OrdersMoneySummaryCard({
  summary,
  totalChats,
  activeFilter,
  onSelectFilter,
}: OrdersMoneySummaryCardProps) {
  return (
    <div className="flex flex-col justify-between gap-4 rounded-[22px] border border-hairline bg-surface p-4 sm:p-6 lg:col-span-5">
      <button
        type="button"
        onClick={() => onSelectFilter(activeFilter === 'DONE' ? 'ALL' : 'DONE')}
        className={`w-full rounded-[16px] border p-4 text-left transition-all active:translate-y-[1px] ${
          activeFilter === 'DONE'
            ? 'border-accent bg-accent-soft/55'
            : 'border-accent/25 bg-accent-soft/35 hover:border-accent/55'
        }`}
      >
        <div className="flex items-center gap-2 text-xs font-semibold text-accent">
          <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
          <span>Uang Sudah Masuk E-Wallet (Aman)</span>
        </div>
        <p className="mt-2 font-sans text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-ink tabular-nums">
          <CountUpNumber value={summary.doneAmount} format={formatIdr} />
        </p>
        <p className="mt-1 text-xs font-medium text-ink-muted">
          Dari{' '}
          <strong className="text-ink">
            <CountUpNumber value={summary.doneCount} /> pesanan
          </strong>{' '}
          yang bukti transfernya sudah cocok.
        </p>
      </button>

      <div className="space-y-2.5">
        <button
          type="button"
          onClick={() =>
            onSelectFilter(activeFilter === 'HOLD' ? 'ALL' : 'HOLD')
          }
          className={`flex w-full items-center justify-between gap-3 rounded-[16px] border p-4 text-left transition-all active:translate-y-[1px] ${
            summary.holdCount > 0
              ? activeFilter === 'HOLD'
                ? 'border-risk bg-risk-bg'
                : 'border-risk-border bg-risk-bg/70 hover:border-risk'
              : 'border-hairline bg-canvas/60 hover:border-ink/30'
          }`}
        >
          <div className="flex items-start gap-3 min-w-0">
            <ShieldAlert
              className={`mt-0.5 size-5 shrink-0 ${
                summary.holdCount > 0 ? 'text-risk' : 'text-ink-muted'
              }`}
              aria-hidden="true"
            />
            <div className="min-w-0">
              <p
                className={`text-sm font-bold ${
                  summary.holdCount > 0 ? 'text-risk' : 'text-ink'
                }`}
              >
                <CountUpNumber value={summary.holdCount} /> Struk Ditahan
              </p>
              <p className="text-xs font-medium text-ink-muted">
                Belum masuk e-wallet / perlu dicek
              </p>
            </div>
          </div>
          <span
            className={`shrink-0 text-sm sm:text-base font-bold tabular-nums ${
              summary.holdCount > 0 ? 'text-risk' : 'text-ink-muted'
            }`}
          >
            <CountUpNumber value={summary.holdAmount} format={formatIdr} />
          </span>
        </button>

        <button
          type="button"
          onClick={() =>
            onSelectFilter(activeFilter === 'PENDING' ? 'ALL' : 'PENDING')
          }
          className={`flex w-full items-center justify-between gap-3 rounded-[16px] border p-4 text-left transition-all active:translate-y-[1px] ${
            activeFilter === 'PENDING'
              ? 'border-ink bg-canvas'
              : 'border-hairline bg-canvas/60 hover:border-ink/30'
          }`}
        >
          <div className="flex items-start gap-3 min-w-0">
            <Clock
              className="mt-0.5 size-5 shrink-0 text-ink-muted"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <p className="text-sm font-bold text-ink">
                <CountUpNumber value={summary.pendingCount} /> Pesanan Menunggu
              </p>
              <p className="text-xs font-medium text-ink-muted">
                Belum selesai diperiksa asisten
              </p>
            </div>
          </div>
          <span className="shrink-0 text-sm sm:text-base font-bold text-ink tabular-nums">
            <CountUpNumber value={summary.pendingAmount} format={formatIdr} />
          </span>
        </button>
      </div>

      <p className="border-t border-hairline pt-3.5 text-xs font-medium text-ink-muted">
        <strong className="text-ink tabular-nums">
          <CountUpNumber value={summary.withReceipt} /> dari {totalChats}
        </strong>{' '}
        pelanggan sudah mengirim foto bukti transfer.
      </p>
    </div>
  )
}
