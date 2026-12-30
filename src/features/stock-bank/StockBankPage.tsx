import { useRef } from 'react'
import { createPortal } from 'react-dom'
import { CheckCircle2, Plus, Wallet, X } from 'lucide-react'
import { formatIdr } from '@/lib/formatters'
import { CountUpNumber } from '@/components/ui/CountUpNumber'
import { StockBankSkeleton } from '@/components/ui/SectionSkeletons'
import { useStockBankState } from '@/hooks/stockBank/useStockBankState'
import { AddStockDrawer } from './AddStockDrawer'
import { MutationLedgerSection } from './MutationLedgerSection'
import { StockCategoryStrip } from './StockCategoryStrip'
import { StockCalendarWeekView } from './StockCalendarWeekView'
import { StockDayDrilldownView } from './StockDayDrilldownView'
import {
  DesktopEwalletSummaryAside,
  MobileEwalletPassbookCard,
} from './StockEwalletSummaryCards'

export function StockBankPage() {
  const scheduleContainerRef = useRef<HTMLDivElement>(null)
  const s = useStockBankState(scheduleContainerRef)

  return (
    <div className="space-y-4 lg:space-y-6 pb-16 lg:pb-0 text-left">
      <header className="flex flex-col gap-4 border-b border-hairline pb-4 lg:pb-6 md:flex-row md:items-end md:justify-between">
        <div className="space-y-1">
          <h1 className="font-sans text-[clamp(1.65rem,3.4vw,2.65rem)] font-bold leading-[1.08] tracking-[-0.03em] text-ink text-balance">
            Stok &amp; Mutasi E-Wallet.
          </h1>
          <p className="text-xs sm:text-base font-medium text-ink-muted">
            Tersisa{' '}
            <strong className="text-ink tabular-nums">
              <CountUpNumber value={s.stockStats.remainingQuota} /> stok
            </strong>{' '}
            dari {s.stockStats.totalQuota} kapasitas ·{' '}
            <strong className="text-ink tabular-nums">
              <CountUpNumber value={s.mutations.length} /> mutasi
            </strong>{' '}
            e-wallet.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex w-full sm:w-auto items-center gap-3 rounded-[16px] border border-hairline bg-surface px-4 py-3">
            <Wallet className="size-5 text-accent shrink-0" aria-hidden="true" />
            <div className="tabular-nums">
              <span className="block text-[11px] font-semibold text-ink-muted">
                Estimasi Omzet Terisi
              </span>
              <span className="text-base font-bold text-ink">
                <CountUpNumber
                  value={s.stockStats.soldRevenue}
                  format={formatIdr}
                />{' '}
                <span className="text-xs font-medium text-ink-muted">
                  / {formatIdr(s.stockStats.maxRevenue)}
                </span>
              </span>
            </div>
          </div>

          <button
            type="button"
            aria-expanded={s.showAddStock}
            onClick={() => {
              s.setStockFeedback(null)
              s.setShowAddStock((prev) => !prev)
            }}
            className="t-press hidden lg:inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-ink px-5 text-sm font-semibold text-white hover:bg-ink-hover whitespace-nowrap"
          >
            {s.showAddStock ? (
              <>
                <X className="size-4" strokeWidth={2} aria-hidden="true" />
                <span>Tutup Form</span>
              </>
            ) : (
              <>
                <Plus className="size-4" strokeWidth={2} aria-hidden="true" />
                <span>Tambah Stok</span>
              </>
            )}
          </button>
        </div>
      </header>

      {s.stockFeedback && (
        <div
          role="status"
          className="flex items-center justify-between gap-2 rounded-[16px] border border-safe-border bg-safe-bg px-4 py-3 text-xs sm:text-sm font-semibold text-safe"
        >
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
            <span>{s.stockFeedback}</span>
          </span>
          <button
            type="button"
            onClick={() => s.setStockFeedback(null)}
            aria-label="Tutup pemberitahuan"
            className="inline-flex size-8 items-center justify-center rounded-full hover:bg-safe/10"
          >
            <X className="size-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      <AddStockDrawer
        isOpen={s.showAddStock}
        categorySuggestions={s.categoryBreakdown.map((c) => c.category)}
        onClose={() => s.setShowAddStock(false)}
        onCreateStock={s.handleCreateStock}
      />

      {s.isLoading ? (
        <StockBankSkeleton />
      ) : (
        <>
          {s.errorMessage && (
            <div
              role="alert"
              className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-[18px] border border-risk-border bg-risk-bg px-5 py-4 text-sm text-risk"
            >
              <span>{s.errorMessage}</span>
              <button
                type="button"
                onClick={s.refreshWorkspace}
                className="min-h-11 w-full sm:w-auto rounded-full bg-ink px-5 py-2 text-xs font-semibold text-white shadow-[0_2px_0_rgba(2,6,23,0.3)] active:translate-y-[1px] active:shadow-none transition-all whitespace-nowrap"
              >
                Muat Ulang
              </button>
            </div>
          )}

          <MobileEwalletPassbookCard
            bankStats={s.bankStats}
            mutationsCount={s.mutations.length}
            mutationFilter={s.mutationFilter}
            onFilterChange={s.setMutationFilter}
          />

          <StockCategoryStrip
            categoryBreakdown={s.categoryBreakdown}
            totalRemaining={s.totalRemainingAll}
            selectedCategory={s.selectedCategory}
            onSelectCategory={s.setSelectedCategory}
          />

          <div className="grid grid-cols-1 gap-4 lg:gap-6 lg:grid-cols-12 lg:items-start">
            <section
              data-tour="stock-calendar"
              aria-labelledby="stocks-heading"
              className="rounded-[22px] border border-hairline bg-surface p-4 sm:p-6 lg:col-span-7"
            >
              <div
                key={s.selectedDayKey ?? `week-${s.activeDateInputValue}`}
                ref={scheduleContainerRef}
                className="t-panel-swap space-y-5"
              >
                {!s.selectedDay ? (
                  <StockCalendarWeekView
                    monthHeaderLabel={s.monthHeaderLabel}
                    scheduleDays={s.scheduleDays}
                    activeScheduleDays={s.activeScheduleDays}
                    activeDateInputValue={s.activeDateInputValue}
                    todayDateKey={s.todayDateKey}
                    onDateInputChange={s.handleDateInputChange}
                    onResetToday={s.handleResetToday}
                    onShiftWeek={s.shiftScheduleDays}
                    onSelectDayKey={s.setSelectedDayKey}
                  />
                ) : (
                  <StockDayDrilldownView
                    selectedDay={s.selectedDay}
                    activeScheduleDays={s.activeScheduleDays}
                    ticketsByStockId={s.ticketsByStockId}
                    pendingByStockId={s.pendingByStockId}
                    onBack={() => s.setSelectedDayKey(null)}
                    onSelectDayKey={s.setSelectedDayKey}
                  />
                )}
              </div>
            </section>

            <DesktopEwalletSummaryAside
              bankStats={s.bankStats}
              mutationFilter={s.mutationFilter}
              onFilterChange={s.setMutationFilter}
            />
          </div>

          <MutationLedgerSection
            totalCount={s.mutations.length}
            usedCount={s.bankStats.usedCount}
            heldCount={s.bankStats.heldCount}
            filteredMutations={s.filteredMutations}
            mutationFilter={s.mutationFilter}
            searchQuery={s.searchQuery}
            onFilterChange={s.setMutationFilter}
            onSearchChange={s.setSearchQuery}
          />
        </>
      )}

      {!s.showAddStock &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            aria-label="Tambah Stok Cepat"
            className="fixed right-4 bottom-[calc(5.25rem+env(safe-area-inset-bottom,0px))] z-40 lg:hidden"
          >
            <button
              type="button"
              aria-label="Tambah stok produk baru"
              onClick={() => {
                s.setStockFeedback(null)
                s.setShowAddStock(true)
              }}
              className="t-press inline-flex size-14 items-center justify-center rounded-full bg-ink text-white shadow-[0_14px_32px_rgba(15,23,42,0.34)] hover:bg-ink-hover"
            >
              <Plus className="size-6" strokeWidth={2.3} aria-hidden="true" />
            </button>
          </div>,
          document.body,
        )}
    </div>
  )
}
