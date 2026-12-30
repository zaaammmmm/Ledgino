import { formatIdr } from '@/lib/formatters'
import { CountUpNumber } from '@/components/ui/CountUpNumber'
import type { MutationFilter } from '@/lib/stockCalendarUtils'
import type { BankStats } from '@/lib/stockBank/stockBankMetrics'

interface EwalletSummaryProps {
  bankStats: BankStats
  mutationsCount: number
  mutationFilter: MutationFilter
  onFilterChange: (filter: MutationFilter) => void
}

export function MobileEwalletPassbookCard({
  bankStats,
  mutationsCount,
  mutationFilter,
  onFilterChange,
}: EwalletSummaryProps) {
  return (
    <section
      aria-label="Ringkasan Cepat E-Wallet Ponsel"
      className="lg:hidden overflow-hidden rounded-[20px] border border-hairline bg-surface"
    >
      <div
        data-surface="dark"
        className="flex items-center justify-between gap-3 bg-night px-4 py-3.5 text-on-night tabular-nums"
      >
        <div className="min-w-0">
          <span className="block text-[10px] font-semibold uppercase tracking-[0.08em] text-focus-dark">
            Mutasi E-Wallet Hari Ini
          </span>
          <p className="mt-0.5 text-xl font-bold leading-none text-white">
            +<CountUpNumber value={bankStats.totalIdr} format={formatIdr} />
          </p>
        </div>
        <span className="shrink-0 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white">
          {mutationsCount} transaksi
        </span>
      </div>

      <div className="grid grid-cols-2 divide-x divide-hairline bg-surface tabular-nums">
        <button
          type="button"
          onClick={() =>
            onFilterChange(mutationFilter === 'USED' ? 'ALL' : 'USED')
          }
          className={`t-press relative min-h-12 px-4 py-3 text-left ${
            mutationFilter === 'USED' ? 'bg-safe-bg/60' : 'hover:bg-canvas/60'
          }`}
        >
          <span className="block text-[11px] font-semibold text-safe">
            Uang Terpakai ({bankStats.usedCount})
          </span>
          <span className="mt-0.5 block text-sm font-bold text-ink">
            +<CountUpNumber value={bankStats.usedIdr} format={formatIdr} />
          </span>
          {mutationFilter === 'USED' && (
            <span
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-[2.5px] bg-safe"
            />
          )}
        </button>

        <button
          type="button"
          onClick={() =>
            onFilterChange(mutationFilter === 'HELD' ? 'ALL' : 'HELD')
          }
          className={`t-press relative min-h-12 px-4 py-3 text-left ${
            mutationFilter === 'HELD' ? 'bg-risk-bg/65' : 'hover:bg-canvas/60'
          }`}
        >
          <span className="block text-[11px] font-semibold text-risk">
            Uang Tertahan ({bankStats.heldCount})
          </span>
          <span className="mt-0.5 block text-sm font-bold text-risk">
            <CountUpNumber value={bankStats.heldIdr} format={formatIdr} />
          </span>
          {mutationFilter === 'HELD' && (
            <span
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-[2.5px] bg-risk"
            />
          )}
        </button>
      </div>
    </section>
  )
}

export function DesktopEwalletSummaryAside({
  bankStats,
  mutationFilter,
  onFilterChange,
}: Omit<EwalletSummaryProps, 'mutationsCount'>) {
  return (
    <aside
      data-surface="dark"
      aria-label="Ringkasan Mutasi E-Wallet"
      className="hidden lg:block rounded-[22px] bg-night p-6 text-on-night space-y-5 lg:col-span-5"
    >
      <div className="space-y-1 border-b border-white/14 pb-4">
        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-focus-dark">
          E-Wallet Terhubung (Sintetis)
        </p>
        <p className="font-sans text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-white tabular-nums">
          <CountUpNumber value={bankStats.totalIdr} format={formatIdr} />
        </p>
        <p className="text-xs text-on-night-muted">
          Total transfer e-wallet (GoPay, ShopeePay, DANA, OVO) hari ini
        </p>
      </div>

      <div className="space-y-3">
        <button
          type="button"
          onClick={() =>
            onFilterChange(mutationFilter === 'USED' ? 'ALL' : 'USED')
          }
          className={`t-press flex w-full items-center justify-between gap-3 rounded-[16px] border p-4 text-left ${
            mutationFilter === 'USED'
              ? 'border-focus-dark bg-white/14'
              : 'border-white/14 bg-white/6 hover:bg-white/12'
          }`}
        >
          <div>
            <p className="text-sm font-bold text-white">Uang Terpakai</p>
            <p className="text-xs text-on-night-muted tabular-nums">
              {bankStats.usedCount} mutasi cocok pesanan
            </p>
          </div>
          <span className="text-base font-bold text-emerald-300 tabular-nums">
            +{formatIdr(bankStats.usedIdr)}
          </span>
        </button>

        <button
          type="button"
          onClick={() =>
            onFilterChange(mutationFilter === 'HELD' ? 'ALL' : 'HELD')
          }
          className={`t-press flex w-full items-center justify-between gap-3 rounded-[16px] border p-4 text-left ${
            mutationFilter === 'HELD'
              ? 'border-rose-300/70 bg-white/14'
              : 'border-white/14 bg-white/6 hover:bg-white/12'
          }`}
        >
          <div>
            <p className="text-sm font-bold text-white">Uang Tertahan</p>
            <p className="text-xs text-on-night-muted tabular-nums">
              {bankStats.heldCount} mutasi menunggu putusan
            </p>
          </div>
          <span className="text-base font-bold text-rose-200 tabular-nums">
            {formatIdr(bankStats.heldIdr)}
          </span>
        </button>
      </div>

      <p className="text-xs leading-relaxed text-on-night-muted">
        Mutasi hanya dicatat sebagai terpakai atau tertahan sampai diverifikasi
        oleh pemilik usaha.
      </p>
    </aside>
  )
}
