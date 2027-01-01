import { AlertTriangle, ArrowRight, CheckCircle2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { IncomingChatSummary } from '@/types/api'
import { formatIdr, formatShortTime } from '@/lib/formatters'
import { ListPagination } from '@/components/ui/ListPagination'
import { usePagination } from '@/hooks/usePagination'

interface RealtimeOrderListsProps {
  priorityOrders: IncomingChatSummary[]
  verifiedOrders: IncomingChatSummary[]
  unreadOrdersCount: number
  totalChatsCount: number
  pendingCount: number
  isBusy: boolean
  onRunCheck: () => void
}

export function RealtimeOrderLists({
  priorityOrders,
  verifiedOrders,
  unreadOrdersCount,
  totalChatsCount,
  pendingCount,
  isBusy,
  onRunCheck,
}: RealtimeOrderListsProps) {
  const priorityPagination = usePagination(priorityOrders, 4)
  const verifiedPagination = usePagination(verifiedOrders, 5)

  return (
    <div
      data-tour="check-console"
      className="t-panel-swap grid grid-cols-1 gap-4 lg:gap-6 lg:grid-cols-12 lg:items-start"
    >
      {/* SPOTLIGHT: Urgent / Sensitive Decisions */}
      <div
        className={`rounded-[20px] sm:rounded-[22px] border p-4 sm:p-6 space-y-4 sm:space-y-5 lg:col-span-7 ${
          priorityOrders.length > 0
            ? 'border-risk-border bg-surface'
            : 'border-hairline bg-surface'
        }`}
      >
        <header className="flex flex-col gap-3 border-b border-hairline pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              {priorityOrders.length > 0 ? (
                <AlertTriangle
                  className="size-4 text-risk shrink-0"
                  strokeWidth={2}
                  aria-hidden="true"
                />
              ) : (
                <CheckCircle2
                  className="size-4 text-safe shrink-0"
                  strokeWidth={2}
                  aria-hidden="true"
                />
              )}
              <h2 className="text-base font-bold tracking-[-0.01em] text-ink">
                {priorityOrders.length > 0
                  ? `Perlu Putusan Anda (${priorityOrders.length})`
                  : 'Tidak Ada Pesanan Bermasalah'}
              </h2>
            </div>
            <p className="text-xs font-medium text-ink-muted leading-relaxed">
              {priorityOrders.length > 0
                ? 'Pesanan di bawah ditahan karena bukti transfer selisih atau menunggu izin Anda.'
                : 'Semua bukti transfer masuk sudah cocok dengan catatan mutasi e-wallet.'}
            </p>
          </div>

          {pendingCount > 0 && (
            <Link
              to="/persetujuan"
              className="inline-flex min-h-11 w-full sm:w-auto shrink-0 items-center justify-center gap-2 rounded-full bg-ink px-5 py-2 text-xs font-semibold text-white transition-transform duration-200 hover:-translate-y-0.5 hover:bg-ink-hover no-underline whitespace-nowrap"
            >
              <span>Buka Semua ({pendingCount})</span>
              <ArrowRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
            </Link>
          )}
        </header>

        {priorityOrders.length === 0 ? (
          <div className="rounded-[16px] border border-safe-border bg-safe-bg px-5 py-5 text-left space-y-1">
            <p className="text-sm font-bold text-safe">
              Semua Aman Terverifikasi
            </p>
            <p className="text-xs text-ink-muted">
              Tidak ada struk mencurigakan yang menunggu tindakan Anda.
            </p>
          </div>
        ) : (
          <>
            <ul className="space-y-3">
              {priorityPagination.pageItems.map((chat) => {
              const cleanName = chat.sender_display_name
                .replace(/\[.*?\]/g, '')
                .trim()
              const amount = chat.extracted_receipt_cache?.claimed_amount_idr
              const isHold = chat.processing_status === 'HOLD_VERIFICATION'
              const anomalyNote =
                chat.extracted_receipt_cache?.visual_anomaly_notes

              return (
                <li
                  key={chat.id}
                  data-priority-item=""
                  className={`rounded-[16px] border p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between ${
                    isHold
                      ? 'border-risk-border bg-risk-bg/70'
                      : 'border-wait-border bg-wait-bg/70'
                  }`}
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-ink">
                        {cleanName}
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                          isHold
                            ? 'border-risk-border bg-surface text-risk'
                            : 'border-wait-border bg-surface text-wait'
                        }`}
                      >
                        {isHold ? 'Struk Bermasalah' : 'Butuh Konfirmasi'}
                      </span>
                      <span className="text-xs font-medium text-ink-muted tabular-nums">
                        {formatShortTime(chat.received_at)}
                      </span>
                    </div>

                    <p
                      className={`text-base font-bold tabular-nums ${
                        isHold ? 'text-risk' : 'text-wait'
                      }`}
                    >
                      {amount ? formatIdr(amount) : 'Nominal belum terbaca'}
                    </p>

                    {anomalyNote && (
                      <p className="text-xs font-medium text-risk leading-relaxed">
                        Catatan cek: {anomalyNote}
                      </p>
                    )}
                  </div>

                  <Link
                    to="/persetujuan"
                    className={`t-press inline-flex min-h-12 w-full sm:w-auto shrink-0 items-center justify-center gap-2 rounded-full px-5 py-2 text-xs font-semibold no-underline whitespace-nowrap ${
                      isHold
                        ? 'border border-risk-border bg-surface text-risk hover:bg-risk hover:text-white'
                        : 'bg-ink text-white hover:bg-ink-hover'
                    }`}
                  >
                    <span>Tinjau &amp; Putuskan</span>
                    <ArrowRight
                      className="size-3.5"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                  </Link>
                </li>
              )
            })}
            </ul>
            <ListPagination
              page={priorityPagination.page}
              totalPages={priorityPagination.totalPages}
              totalItems={priorityPagination.totalItems}
              startIndex={priorityPagination.startIndex}
              endIndex={priorityPagination.endIndex}
              onPageChange={priorityPagination.setPage}
              itemLabel="pesanan"
              compact
              className="px-0 sm:px-0 pb-0"
            />
          </>
        )}
      </div>

      {/* QUIET LIST: Verified Orders Already Safe in Kitchen */}
      <div className="rounded-[20px] sm:rounded-[22px] border border-hairline bg-surface p-4 sm:p-6 space-y-4 lg:col-span-5">
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-4">
          <div className="space-y-0.5">
            <h2 className="text-base font-bold tracking-[-0.01em] text-ink">
              Sudah Cocok &amp; Siap Masak ({verifiedOrders.length})
            </h2>
            {unreadOrdersCount > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <p className="text-xs font-medium text-accent">
                  +{unreadOrdersCount} pesan baru belum diperiksa
                </p>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={onRunCheck}
                  className="t-press inline-flex min-h-11 items-center rounded-full bg-accent px-4 py-1.5 text-xs font-semibold text-white hover:bg-accent-hover disabled:opacity-60"
                >
                  {isBusy ? 'Memeriksa...' : 'Periksa Sekarang'}
                </button>
              </div>
            )}
          </div>
          <Link
            to="/pesanan"
            className="inline-flex min-h-11 items-center px-1 text-xs font-semibold text-accent hover:text-accent-hover underline whitespace-nowrap"
          >
            Semua ({totalChatsCount})
          </Link>
        </header>

        {verifiedOrders.length === 0 ? (
          <p className="py-5 text-left text-xs font-medium text-ink-muted">
            Belum ada pesanan lunas hari ini.
          </p>
        ) : (
          <>
            <ul className="divide-y divide-hairline">
              {verifiedPagination.pageItems.map((chat) => {
              const cleanName = chat.sender_display_name
                .replace(/\[.*?\]/g, '')
                .trim()
              const amount = chat.extracted_receipt_cache?.claimed_amount_idr
              return (
                <li
                  key={chat.id}
                  data-priority-item=""
                  className="flex items-center justify-between gap-3 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">
                      {cleanName}
                    </p>
                    <p className="text-xs text-ink-muted tabular-nums">
                      {formatShortTime(chat.received_at)} · Cocok mutasi e-wallet
                    </p>
                  </div>
                  <span className="shrink-0 text-sm font-bold text-accent tabular-nums">
                    {amount ? formatIdr(amount) : 'Lunas'}
                  </span>
                </li>
              )
            })}
            </ul>
            <ListPagination
              page={verifiedPagination.page}
              totalPages={verifiedPagination.totalPages}
              totalItems={verifiedPagination.totalItems}
              startIndex={verifiedPagination.startIndex}
              endIndex={verifiedPagination.endIndex}
              onPageChange={verifiedPagination.setPage}
              itemLabel="pesanan"
              compact
              className="px-0 sm:px-0 pb-0"
            />
          </>
        )}
      </div>
    </div>
  )
}
