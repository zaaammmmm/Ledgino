import type { CSSProperties } from 'react'
import { ArrowDownLeft, CheckCircle2, Clock3, Search } from 'lucide-react'
import { OriginSelect } from '@/components/ui/OriginSelect'
import { ListPagination } from '@/components/ui/ListPagination'
import { usePagination } from '@/hooks/usePagination'
import { formatIdr, formatShortTime } from '@/lib/formatters'
import type { BankMutation } from '@/types/api'
import type { MutationFilter } from '@/lib/stockCalendarUtils'

interface MutationLedgerSectionProps {
  totalCount: number
  usedCount: number
  heldCount: number
  filteredMutations: BankMutation[]
  mutationFilter: MutationFilter
  searchQuery: string
  onFilterChange: (value: MutationFilter) => void
  onSearchChange: (value: string) => void
}

export function MutationLedgerSection({
  totalCount,
  usedCount,
  heldCount,
  filteredMutations,
  mutationFilter,
  searchQuery,
  onFilterChange,
  onSearchChange,
}: MutationLedgerSectionProps) {
  const pagination = usePagination(
    filteredMutations,
    5,
    `${mutationFilter}|${searchQuery}`,
  )

  return (
    <section
      data-tour="ewallet-ledger"
      aria-labelledby="mutations-heading"
      className="rounded-[20px] sm:rounded-[22px] border border-hairline bg-surface"
    >
      <div className="flex flex-col gap-3 border-b border-hairline p-4 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center justify-between gap-2">
          <h2 id="mutations-heading" className="text-base font-bold text-ink">
            Buku Mutasi E-Wallet
          </h2>
          <span className="rounded-full bg-canvas border border-hairline px-2.5 py-0.5 text-[11px] font-bold text-ink-muted tabular-nums">
            {filteredMutations.length} mutasi
          </span>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:flex sm:items-center">
          <OriginSelect<MutationFilter>
            ariaLabel="Filter status mutasi e-wallet"
            value={mutationFilter}
            onChange={onFilterChange}
            align="left"
            options={[
              {
                value: 'ALL',
                label: 'Semua Mutasi',
                count: totalCount,
              },
              {
                value: 'USED',
                label: 'Uang Terpakai',
                count: usedCount,
                dotClass: 'bg-safe',
              },
              {
                value: 'HELD',
                label: 'Uang Tertahan',
                count: heldCount,
                dotClass: 'bg-risk',
              },
            ]}
          />

          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-ink-muted"
              strokeWidth={1.8}
              aria-hidden="true"
            />
            <label htmlFor="mutation-search" className="sr-only">
              Cari e-wallet, pengirim, atau kode referensi mutasi
            </label>
            <input
              id="mutation-search"
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Cari GoPay / ShopeePay / ref..."
              className="min-h-12 sm:min-h-11 w-full rounded-full border border-hairline bg-canvas pl-10 pr-4 text-xs sm:text-sm font-medium text-ink placeholder:text-ink-muted focus:border-ink focus:outline-none"
            />
          </div>
        </div>
      </div>

      {filteredMutations.length === 0 ? (
        <p role="status" className="px-4 sm:px-6 py-8 text-sm text-ink-muted">
          Tidak ada catatan mutasi e-wallet yang cocok dengan filter ini.
        </p>
      ) : (
        <>
          <ul className="divide-y divide-hairline overflow-hidden">
            {pagination.pageItems.map((m, idx) => {
            const isUsed = m.claimed_by_chat_id !== null
            const cleanBank = m.sender_bank_name.replace(/\[.*?\]/g, '').trim()
            return (
              <li
                key={`${mutationFilter}-${m.id}`}
                style={{ '--stagger-i': Math.min(idx, 8) } as CSSProperties}
                className="t-stagger-item flex items-start justify-between gap-3 px-4 py-3.5 sm:px-6 sm:py-4 hover:bg-canvas/55 transition-colors"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <span
                    aria-hidden="true"
                    className={`mt-0.5 flex size-9 sm:size-10 shrink-0 items-center justify-center rounded-full border ${
                      isUsed
                        ? 'border-safe-border bg-safe-bg text-safe'
                        : 'border-risk-border bg-risk-bg text-risk'
                    }`}
                  >
                    <ArrowDownLeft className="size-4 sm:size-5" strokeWidth={2.2} />
                  </span>

                  <div className="min-w-0 space-y-0.5">
                    <p className="truncate text-sm font-bold text-ink leading-snug">
                      {m.raw_description || cleanBank}
                    </p>
                    <p className="truncate text-[11px] sm:text-xs font-medium text-ink-muted tabular-nums">
                      {formatShortTime(m.mutation_time)} · {cleanBank}
                    </p>
                    <p className="text-[11px] font-semibold text-ink-muted/85 tabular-nums">
                      Ref: {m.reference_code}
                    </p>
                  </div>
                </div>

                <div className="shrink-0 text-right tabular-nums">
                  <p
                    className={`font-sans text-sm sm:text-base font-bold leading-snug ${
                      isUsed ? 'text-safe' : 'text-risk'
                    }`}
                  >
                    +{formatIdr(m.amount_idr)}
                  </p>
                  <span
                    className={`mt-1 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                      isUsed
                        ? 'border-safe-border bg-safe-bg text-safe'
                        : 'border-risk-border bg-risk-bg text-risk'
                    }`}
                  >
                    {isUsed ? (
                      <CheckCircle2 className="size-3" strokeWidth={2} aria-hidden="true" />
                    ) : (
                      <Clock3 className="size-3" strokeWidth={2} aria-hidden="true" />
                    )}
                    <span>{isUsed ? 'Terpakai' : 'Tertahan'}</span>
                  </span>
                </div>
              </li>
            )
          })}
          </ul>
          <ListPagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            totalItems={pagination.totalItems}
            startIndex={pagination.startIndex}
            endIndex={pagination.endIndex}
            onPageChange={pagination.setPage}
            itemLabel="mutasi"
          />
        </>
      )}
    </section>
  )
}
