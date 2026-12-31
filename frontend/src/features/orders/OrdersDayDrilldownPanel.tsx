import type { RefObject } from 'react'
import { ArrowLeft, Clock } from 'lucide-react'
import {
  FRIENDLY_STATUS,
  formatIdr,
  formatShortTime,
} from '@/lib/formatters'
import { ListPagination } from '@/components/ui/ListPagination'
import { usePagination } from '@/hooks/usePagination'
import type { DayBucket } from '@/lib/orders/ordersAnalytics'

interface OrdersDayDrilldownPanelProps {
  selectedDay: DayBucket
  activeDayShortcuts: DayBucket[]
  detailRef: RefObject<HTMLDivElement | null>
  onBack: () => void
  onSelectDayKey: (dateKey: string) => void
}

export function OrdersDayDrilldownPanel({
  selectedDay,
  activeDayShortcuts,
  detailRef,
  onBack,
  onSelectDayKey,
}: OrdersDayDrilldownPanelProps) {
  const pagination = usePagination(selectedDay.chats, 4, selectedDay.dateKey)

  return (
    <div ref={detailRef} className="t-panel-swap flex h-full flex-col space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline pb-4">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="t-press inline-flex min-h-11 items-center gap-1.5 rounded-full border border-hairline bg-surface px-4 py-2 text-xs font-bold text-ink shadow-[0_2px_0_rgba(15,23,42,0.08)] hover:border-ink/40 hover:bg-canvas active:shadow-none"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            <span>Kembali ke Grafik</span>
          </button>
          <div>
            <h2 className="text-base font-bold text-ink leading-tight">
              {selectedDay.fullDateLabel}
            </h2>
            <p className="text-xs font-medium text-ink-muted tabular-nums">
              {selectedDay.totalCount > 0
                ? `${selectedDay.totalCount} pesanan · Jam ${selectedDay.timeRangeLabel}`
                : 'Tidak ada pesanan tercatat'}
            </p>
          </div>
        </div>
      </header>

      {selectedDay.totalCount === 0 ? (
        <div className="flex flex-1 flex-col items-start justify-center gap-4 rounded-[16px] border border-hairline bg-canvas/60 p-5">
          <div className="space-y-1">
            <p className="text-sm font-bold text-ink">
              Belum ada pesanan masuk pada {selectedDay.fullDateLabel}.
            </p>
            <p className="text-xs font-medium text-ink-muted">
              Pilih hari lain yang memiliki batang pesanan atau kembali ke grafik
              mingguan.
            </p>
          </div>
          {activeDayShortcuts.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {activeDayShortcuts.map((d) => (
                <button
                  key={d.dateKey}
                  type="button"
                  onClick={() => onSelectDayKey(d.dateKey)}
                  className="inline-flex min-h-10 items-center gap-2 rounded-full bg-ink px-4 py-1.5 text-xs font-semibold text-white shadow-[0_2px_0_rgba(2,6,23,0.28)] hover:bg-ink-hover active:translate-y-[1px] active:shadow-none transition-all tabular-nums"
                >
                  <span>
                    Lihat {d.dayFull}, {d.dateShort} ({d.totalCount} pesan)
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-3 divide-x divide-hairline overflow-hidden rounded-[14px] border border-hairline bg-canvas tabular-nums">
            <div className="px-3.5 py-2.5">
              <span className="block text-[11px] font-semibold text-ink-muted">
                Total Nilai
              </span>
              <span className="text-sm sm:text-base font-bold text-ink">
                {formatIdr(selectedDay.totalAmount)}
              </span>
            </div>
            <div className="px-3.5 py-2.5">
              <span className="block text-[11px] font-semibold text-accent">
                Cocok E-Wallet
              </span>
              <span className="text-sm sm:text-base font-bold text-ink">
                {selectedDay.doneCount} pesan
              </span>
            </div>
            <div className="px-3.5 py-2.5">
              <span className="block text-[11px] font-semibold text-risk">
                Ditahan
              </span>
              <span className="text-sm sm:text-base font-bold text-risk">
                {selectedDay.holdCount} pesan
              </span>
            </div>
          </div>

          <ul className="space-y-2.5">
            {pagination.pageItems.map((chat) => {
              const cleanName = chat.sender_display_name
                .replace(/\[.*?\]/g, '')
                .trim()
              const statusInfo = FRIENDLY_STATUS[chat.processing_status]
              const amount =
                chat.extracted_receipt_cache?.claimed_amount_idr ?? 0
              const refCode =
                chat.extracted_receipt_cache?.claimed_reference_code

              return (
                <li
                  key={chat.id}
                  className="rounded-[14px] border border-hairline bg-canvas/55 p-3.5 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="inline-flex items-center gap-1 rounded-full bg-surface border border-hairline px-2.5 py-0.5 text-[11px] font-bold text-ink tabular-nums">
                        <Clock
                          className="size-3 text-accent"
                          aria-hidden="true"
                        />
                        {formatShortTime(chat.received_at)}
                      </span>
                      <span className="truncate text-sm font-bold text-ink">
                        {cleanName}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {amount > 0 && (
                        <span className="text-xs sm:text-sm font-bold text-ink tabular-nums">
                          {formatIdr(amount)}
                        </span>
                      )}
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusInfo.badgeClass}`}
                      >
                        {statusInfo.label}
                      </span>
                    </div>
                  </div>

                  <p className="text-xs leading-relaxed text-ink-muted">
                    {chat.message_text}
                  </p>

                  {refCode && (
                    <p className="text-[11px] font-medium text-ink-muted tabular-nums">
                      Ref Struk:{' '}
                      <span className="font-semibold text-ink">{refCode}</span>
                    </p>
                  )}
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
            compact
            className="px-0 sm:px-0 pt-3 pb-0"
          />
        </>
      )}
    </div>
  )
}
