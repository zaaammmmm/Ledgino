import type { CSSProperties } from 'react'
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpDown,
  Image as ImageIcon,
  Search,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  FRIENDLY_STATUS,
  formatIdr,
  formatShortTime,
} from '@/lib/formatters'
import { OriginSelect } from '@/components/ui/OriginSelect'
import { ListPagination } from '@/components/ui/ListPagination'
import { usePagination } from '@/hooks/usePagination'
import type { IncomingChatSummary } from '@/types/api'
import type { OrderFilterKey } from '@/lib/orders/ordersAnalytics'
import {
  getInitials,
  type OrderFilterCounts,
  type SortOption,
} from '@/lib/orders/orderFilters'

interface OrdersHistorySectionProps {
  totalChats: number
  filteredChats: IncomingChatSummary[]
  filter: OrderFilterKey
  sortBy: SortOption
  searchQuery: string
  filterCounts: OrderFilterCounts
  isLoading: boolean
  hasActiveFilters: boolean
  onFilterChange: (filter: OrderFilterKey) => void
  onSortChange: (sortBy: SortOption) => void
  onSearchChange: (query: string) => void
  onResetFilters: () => void
  onOpenReceipt: (chatId: string) => void
}

export function OrdersHistorySection({
  totalChats,
  filteredChats,
  filter,
  sortBy,
  searchQuery,
  filterCounts,
  isLoading,
  hasActiveFilters,
  onFilterChange,
  onSortChange,
  onSearchChange,
  onResetFilters,
  onOpenReceipt,
}: OrdersHistorySectionProps) {
  const pagination = usePagination(
    filteredChats,
    5,
    `${filter}|${sortBy}|${searchQuery}`,
  )

  return (
    <section
      data-tour="orders-inbox"
      aria-label="Riwayat Pesan dan Struk Masuk"
      className="rounded-[20px] sm:rounded-[22px] border border-hairline bg-surface"
    >
      <div className="border-b border-hairline px-4 pt-4 pb-4 sm:px-6 sm:pt-6 space-y-3">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <h2 className="text-base font-bold tracking-[-0.015em] text-ink">
            Riwayat Pesan &amp; Bukti Transfer
          </h2>

          <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:items-center">
            <div className="relative sm:w-56">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-ink-muted"
                strokeWidth={1.8}
                aria-hidden="true"
              />
              <label htmlFor="order-search-input" className="sr-only">
                Cari nama pelanggan atau isi pesan
              </label>
              <input
                id="order-search-input"
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Cari nama / pesanan..."
                className="min-h-12 sm:min-h-11 w-full rounded-full border border-hairline bg-canvas pl-10 pr-4 text-xs sm:text-sm font-medium text-ink placeholder:text-ink-muted focus:border-ink focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
              <OriginSelect<OrderFilterKey>
                ariaLabel="Filter status pesanan"
                value={filter}
                onChange={onFilterChange}
                align="left"
                options={[
                  { value: 'ALL', label: 'Semua', count: filterCounts.ALL },
                  {
                    value: 'HOLD',
                    label: 'Perlu Dicek',
                    count: filterCounts.HOLD,
                    dotClass: 'bg-risk',
                  },
                  {
                    value: 'PENDING',
                    label: 'Menunggu',
                    count: filterCounts.PENDING,
                    dotClass: 'bg-wait',
                  },
                  {
                    value: 'DONE',
                    label: 'Sudah Cocok',
                    count: filterCounts.DONE,
                    dotClass: 'bg-safe',
                  },
                ]}
              />

              <OriginSelect<SortOption>
                ariaLabel="Urutkan pesanan"
                value={sortBy}
                onChange={onSortChange}
                align="right"
                leadingIcon={
                  <ArrowUpDown
                    className="size-3.5 shrink-0 text-ink-muted"
                    aria-hidden="true"
                  />
                }
                options={[
                  { value: 'RISK_FIRST', label: 'Perlu Dicek Dulu' },
                  { value: 'NEWEST', label: 'Terbaru' },
                  { value: 'HIGHEST_AMOUNT', label: 'Nominal Tertinggi' },
                ]}
              />
            </div>
          </div>
        </div>

        {hasActiveFilters && (
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-medium text-ink-muted tabular-nums">
              Menampilkan {filteredChats.length} dari {totalChats} pesanan
            </span>
            <button
              type="button"
              onClick={onResetFilters}
              className="font-semibold text-accent hover:text-accent-hover underline"
            >
              Reset Filter
            </button>
          </div>
        )}
      </div>

      {!isLoading && filteredChats.length === 0 ? (
        <div role="status" className="px-6 py-10 text-left space-y-2">
          <p className="text-base font-bold text-ink">
            Tidak ada pesanan yang cocok dengan filter ini.
          </p>
          <p className="text-sm text-ink-muted">
            Coba ubah status filter atau hapus kata pencarian Anda.
          </p>
        </div>
      ) : (
        <>
          <ul className="divide-y divide-hairline overflow-hidden">
            {pagination.pageItems.map((chat, idx) => {
            const status = FRIENDLY_STATUS[chat.processing_status]
            const claimed = chat.extracted_receipt_cache?.claimed_amount_idr
            const anomalyNote =
              chat.extracted_receipt_cache?.visual_anomaly_notes
            const isHold = chat.processing_status === 'HOLD_VERIFICATION'
            const cleanName = chat.sender_display_name
              .replace(/\[.*?\]/g, '')
              .trim()

            return (
              <li
                key={`${filter}-${sortBy}-${chat.id}`}
                style={{ '--stagger-i': Math.min(idx, 8) } as CSSProperties}
                className={`t-stagger-item p-4 sm:p-5 transition-colors ${
                  isHold
                    ? 'bg-risk-bg/40 hover:bg-risk-bg/55'
                    : 'hover:bg-canvas/55'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        aria-hidden="true"
                        className={`flex size-10 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                          isHold
                            ? 'border border-risk-border bg-risk-bg text-risk'
                            : 'border border-hairline bg-canvas text-ink'
                        }`}
                      >
                        {getInitials(chat.sender_display_name)}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm sm:text-base font-bold text-ink leading-tight">
                          {cleanName}
                        </p>
                        <p className="mt-0.5 text-[11px] font-medium text-ink-muted tabular-nums">
                          {formatShortTime(chat.received_at)} ·{' '}
                          {chat.source_channel === 'META_WA'
                            ? 'WhatsApp'
                            : 'Simulator'}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0 text-right tabular-nums">
                      <p
                        className={`text-sm sm:text-base font-bold leading-tight ${
                          isHold
                            ? 'text-risk'
                            : chat.processing_status === 'ALLOCATED'
                              ? 'text-safe'
                              : 'text-ink'
                        }`}
                      >
                        {claimed ? formatIdr(claimed) : 'Belum terbaca'}
                      </p>
                      <span
                        className={`mt-1 inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${status.badgeClass}`}
                      >
                        {status.label}
                      </span>
                    </div>
                  </div>

                  <p className="text-xs sm:text-sm leading-relaxed text-ink-muted line-clamp-2 sm:line-clamp-none">
                    {chat.message_text}
                  </p>

                  {anomalyNote && (
                    <p className="flex items-start gap-2 rounded-[12px] border border-risk-border bg-surface px-3 py-2 text-xs font-semibold text-risk">
                      <AlertTriangle
                        className="mt-0.5 size-3.5 shrink-0"
                        aria-hidden="true"
                      />
                      <span>{anomalyNote}</span>
                    </p>
                  )}

                  {(chat.has_receipt_image || isHold) && (
                    <div className="flex items-center gap-2 pt-0.5">
                      {chat.has_receipt_image && (
                        <button
                          type="button"
                          onClick={() => onOpenReceipt(chat.id)}
                          className="t-press inline-flex min-h-12 sm:min-h-10 flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-full border border-hairline bg-canvas px-4 text-xs font-semibold text-ink hover:border-ink whitespace-nowrap"
                        >
                          <ImageIcon
                            className="size-3.5 text-accent"
                            strokeWidth={1.8}
                            aria-hidden="true"
                          />
                          <span>Lihat Struk</span>
                        </button>
                      )}

                      {isHold && (
                        <Link
                          to="/persetujuan"
                          className="t-press inline-flex min-h-12 sm:min-h-10 flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-full bg-ink px-4 text-xs font-semibold text-white hover:bg-ink-hover no-underline whitespace-nowrap"
                        >
                          <span>Putuskan Sekarang</span>
                          <ArrowRight
                            className="size-3.5"
                            strokeWidth={1.8}
                            aria-hidden="true"
                          />
                        </Link>
                      )}
                    </div>
                  )}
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
            itemLabel="pesanan"
          />
        </>
      )}
    </section>
  )
}
