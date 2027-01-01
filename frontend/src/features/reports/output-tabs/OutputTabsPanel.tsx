import { useMemo, useState } from 'react'
import {
  AlertTriangle,
  ChefHat,
  Download,
  FileWarning,
  Filter,
  History,
  MessageSquareCheck,
  Printer,
  RefreshCw,
} from 'lucide-react'
import type {
  ExecutedOrderAudit,
  IncomingChatSummary,
  KitchenTicket,
} from '@/types/api'
import { AuditLogTab } from './AuditLogTab'
import { IascPdfTab } from './IascPdfTab'
import { KitchenTicketsTab } from './KitchenTicketsTab'
import { OutboxLogTab } from './OutboxLogTab'
import { OriginSelect } from '@/components/ui/OriginSelect'
import { ListPagination } from '@/components/ui/ListPagination'
import { usePagination } from '@/hooks/usePagination'
import { formatShortTime, formatSlotLabel } from '@/lib/formatters'
import { downloadIascBundlePdf, retryOutboundMessage } from '@/lib/outputs'

export type OutputFilterId = 'all' | 'tickets' | 'outbox' | 'iasc' | 'audit'
export type OutputTabId = OutputFilterId

export interface OutputTabsPanelProps {
  tickets: KitchenTicket[]
  auditLogs: ExecutedOrderAudit[]
  chats: IncomingChatSummary[]
  activeTab?: OutputFilterId
  onTabChange?: (filter: OutputFilterId) => void
  onRefreshWorkspace?: () => void
}

type UnifiedReportEntry =
  | { id: string; kind: 'tickets'; ticket: KitchenTicket }
  | { id: string; kind: 'outbox'; log: ExecutedOrderAudit }
  | { id: string; kind: 'iasc'; log: ExecutedOrderAudit }
  | { id: string; kind: 'audit'; log: ExecutedOrderAudit }

function extractOutboxPreview(payload: Record<string, unknown>): string {
  if (payload.skipped === true) {
    return payload.reason === 'REJECTED_BY_HUMAN'
      ? 'Ditolak pemilik, tidak ada balasan dikirim.'
      : 'Pengiriman balasan dilewati.'
  }
  for (const key of ['body', 'text', 'message', 'draft_reply_message']) {
    if (typeof payload[key] === 'string' && payload[key]) {
      return payload[key] as string
    }
  }
  return 'Pesan balasan tercatat pada sistem.'
}

export function OutputTabsPanel({
  tickets,
  auditLogs,
  chats,
  activeTab: controlledFilter,
  onTabChange,
  onRefreshWorkspace,
}: OutputTabsPanelProps) {
  const [internalFilter, setInternalFilter] = useState<OutputFilterId>('all')
  const [busyActionId, setBusyActionId] = useState<string | null>(null)
  const [actionFeedback, setActionFeedback] = useState<{
    type: 'success' | 'error'
    text: string
  } | null>(null)

  const activeFilter = controlledFilter ?? internalFilter
  const setActiveFilter = (next: OutputFilterId) => {
    setInternalFilter(next)
    onTabChange?.(next)
  }

  const chatsById = useMemo(
    () => new Map(chats.map((chat) => [chat.id, chat])),
    [chats],
  )
  const iascReadyLogs = useMemo(
    () => auditLogs.filter((log) => log.iasc_pdf_ready),
    [auditLogs],
  )

  const unifiedEntries = useMemo<UnifiedReportEntry[]>(() => {
    const entries: UnifiedReportEntry[] = []
    for (const ticket of tickets) {
      entries.push({ id: `ticket-${ticket.stock_id}`, kind: 'tickets', ticket })
    }
    for (const log of iascReadyLogs) {
      entries.push({ id: `iasc-${log.id}`, kind: 'iasc', log })
    }
    for (const log of auditLogs) {
      entries.push({ id: `outbox-${log.id}`, kind: 'outbox', log })
    }
    for (const log of auditLogs) {
      entries.push({ id: `audit-${log.id}`, kind: 'audit', log })
    }
    return entries
  }, [tickets, iascReadyLogs, auditLogs])

  const allPagination = usePagination(unifiedEntries, 5, activeFilter)

  const filters: Array<{
    id: OutputFilterId
    label: string
    count: number
    icon: typeof ChefHat
    dotClass: string
    iconChipClass: string
  }> = [
    {
      id: 'all',
      label: 'Semua',
      count: unifiedEntries.length,
      icon: Filter,
      dotClass: 'bg-ink',
      iconChipClass: 'border-hairline bg-canvas text-ink',
    },
    {
      id: 'tickets',
      label: 'Tiket Masak',
      count: tickets.length,
      icon: ChefHat,
      dotClass: 'bg-wait',
      iconChipClass: 'border-wait-border bg-wait-bg text-wait',
    },
    {
      id: 'outbox',
      label: 'Pesan Terkirim',
      count: auditLogs.length,
      icon: MessageSquareCheck,
      dotClass: 'bg-accent',
      iconChipClass: 'border-accent/25 bg-accent-soft text-accent',
    },
    {
      id: 'iasc',
      label: 'Bukti PDF',
      count: iascReadyLogs.length,
      icon: FileWarning,
      dotClass: 'bg-risk',
      iconChipClass: 'border-risk-border bg-risk-bg text-risk',
    },
    {
      id: 'audit',
      label: 'Jejak Putusan',
      count: auditLogs.length,
      icon: History,
      dotClass: 'bg-safe',
      iconChipClass: 'border-safe-border bg-safe-bg text-safe',
    },
  ]

  const currentFilterMeta =
    filters.find((f) => f.id === activeFilter) ?? filters[0]
  const CurrentIcon = currentFilterMeta.icon

  async function handleDownloadPdf(approvalId: string) {
    if (busyActionId) return
    setBusyActionId(`pdf-${approvalId}`)
    setActionFeedback(null)
    try {
      await downloadIascBundlePdf(approvalId)
    } catch (err) {
      setActionFeedback({
        type: 'error',
        text:
          err instanceof Error
            ? `Gagal mengunduh berkas PDF: ${err.message}`
            : 'Gagal mengunduh bukti PDF.',
      })
    } finally {
      setBusyActionId(null)
    }
  }

  async function handleRetryOutbox(auditId: string) {
    if (busyActionId) return
    setBusyActionId(`retry-${auditId}`)
    setActionFeedback(null)
    try {
      const res = await retryOutboundMessage(auditId)
      const delivered =
        res.outbound_delivery_status === 'SENT' ||
        res.outbound_delivery_status === 'SIMULATOR_LOGGED'
      if (delivered) {
        setActionFeedback({
          type: 'success',
          text: 'Pesan balasan berhasil dikirim ulang.',
        })
      } else {
        setActionFeedback({
          type: 'error',
          text: 'Pengiriman ulang gagal. Periksa koneksi WhatsApp lalu coba lagi.',
        })
      }
      onRefreshWorkspace?.()
    } catch (err) {
      setActionFeedback({
        type: 'error',
        text:
          err instanceof Error
            ? `Gagal mengirim ulang pesan: ${err.message}`
            : 'Gagal mengirim ulang pesan balasan.',
      })
    } finally {
      setBusyActionId(null)
    }
  }

  return (
    <section
      aria-label="Daftar Laporan dan Filter"
      className="rounded-[20px] sm:rounded-[22px] border border-hairline bg-surface text-left"
    >
      {/* Unified Filter Bar (Mobile dropdown + Tablet/Desktop filter pills) */}
      <div className="border-b border-hairline p-4 sm:p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              aria-hidden="true"
              className={`flex size-9 shrink-0 items-center justify-center rounded-[10px] border ${currentFilterMeta.iconChipClass}`}
            >
              <CurrentIcon className="size-4" strokeWidth={2} />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm sm:text-base font-bold text-ink">
                {activeFilter === 'all'
                  ? 'Semua Rekap & Berkas'
                  : currentFilterMeta.label}
              </h2>
              <p className="text-[11px] sm:text-xs font-medium text-ink-muted tabular-nums">
                {currentFilterMeta.count} data tercatat
              </p>
            </div>
          </div>

          {/* Mobile filter select */}
          <div className="sm:hidden shrink-0">
            <OriginSelect<OutputFilterId>
              ariaLabel="Filter jenis laporan"
              value={activeFilter}
              onChange={setActiveFilter}
              align="right"
              leadingIcon={
                <Filter className="size-3.5 shrink-0 text-ink-muted" aria-hidden="true" />
              }
              options={filters.map((f) => ({
                value: f.id,
                label: f.label,
                count: f.count,
                dotClass: f.dotClass,
              }))}
            />
          </div>

          {/* Desktop/Tablet print action when viewing all with tickets */}
          {activeFilter === 'all' && tickets.length > 0 && (
            <button
              type="button"
              onClick={() => window.print()}
              className="hidden sm:inline-flex min-h-11 items-center gap-2 rounded-full border border-hairline bg-canvas px-4 text-xs font-semibold text-ink transition-colors hover:border-ink print:hidden"
            >
              <Printer className="size-3.5" strokeWidth={1.8} aria-hidden="true" />
              <span>Cetak Bon Dapur</span>
            </button>
          )}
        </div>

        {/* Desktop & Tablet Filter Chips */}
        <div
          role="group"
          aria-label="Filter kategori laporan"
          className="hidden sm:flex flex-wrap items-center gap-2"
        >
          {filters.map((f) => {
            const isActive = activeFilter === f.id
            return (
              <button
                key={f.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => setActiveFilter(f.id)}
                className={`t-press inline-flex min-h-11 items-center gap-2 rounded-full border px-3.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  isActive
                    ? 'border-ink bg-ink text-white'
                    : 'border-hairline bg-canvas text-ink hover:border-ink/40 hover:bg-surface'
                }`}
              >
                <span
                  className={`size-2 shrink-0 rounded-full ${isActive ? 'bg-white' : f.dotClass}`}
                  aria-hidden="true"
                />
                <span>{f.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[11px] font-bold tabular-nums ${
                    isActive
                      ? 'bg-white/18 text-white'
                      : 'bg-surface text-ink-muted border border-hairline'
                  }`}
                >
                  {f.count}
                </span>
              </button>
            )
          })}

          {activeFilter !== 'all' && (
            <button
              type="button"
              onClick={() => setActiveFilter('all')}
              className="ml-auto text-xs font-semibold text-accent underline hover:text-accent-hover"
            >
              Reset Filter
            </button>
          )}
        </div>
      </div>

      <div key={activeFilter} className="t-panel-swap p-4 sm:p-6">
        {activeFilter === 'all' && (
          <div className="space-y-4">
            {actionFeedback && (
              <div
                role={actionFeedback.type === 'error' ? 'alert' : 'status'}
                className={`flex items-start gap-2 rounded-[12px] border px-4 py-3 text-xs sm:text-sm font-medium ${
                  actionFeedback.type === 'error'
                    ? 'border-risk-border bg-risk-bg text-risk'
                    : 'border-safe-border bg-safe-bg text-safe'
                }`}
              >
                <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>{actionFeedback.text}</span>
              </div>
            )}

            {unifiedEntries.length === 0 ? (
              <div
                role="status"
                className="rounded-[14px] border border-hairline bg-canvas px-6 py-10 text-center space-y-1.5"
              >
                <p className="text-base font-semibold text-ink">
                  Belum ada data rekap tercatat
                </p>
                <p className="text-sm text-ink-muted">
                  Tiket masak, pesan terkirim, bukti PDF, dan jejak putusan akan muncul di sini setelah pesanan diputuskan.
                </p>
              </div>
            ) : (
              <>
                <ul className="space-y-3">
                  {allPagination.pageItems.map((entry) => {
                    if (entry.kind === 'tickets') {
                      const { ticket } = entry
                      return (
                        <li
                          key={entry.id}
                          className="rounded-[16px] border border-hairline bg-canvas/55 p-4 sm:p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="min-w-0 space-y-1">
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-wait-border bg-wait-bg px-2.5 py-0.5 text-[11px] font-semibold text-wait">
                              <ChefHat className="size-3" aria-hidden="true" />
                              Tiket Masak · {formatSlotLabel(ticket.po_slot)}
                            </span>
                            <p className="text-sm sm:text-base font-bold text-ink">
                              {ticket.menu_name}
                            </p>
                            <p className="text-xs text-ink-muted tabular-nums">
                              {ticket.confirmed_qty} dari {ticket.quota_total} box ({ticket.orders.length} pembeli)
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setActiveFilter('tickets')}
                            className="t-press inline-flex min-h-11 shrink-0 items-center justify-center rounded-full border border-hairline bg-surface px-4 text-xs font-semibold text-ink hover:border-ink"
                          >
                            Lihat Rincian
                          </button>
                        </li>
                      )
                    }

                    if (entry.kind === 'iasc') {
                      const { log } = entry
                      const chat = chatsById.get(log.chat_id)
                      const isDownloading = busyActionId === `pdf-${log.approval_id}`
                      return (
                        <li
                          key={entry.id}
                          className="rounded-[16px] border border-risk-border bg-risk-bg/70 p-4 sm:p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="min-w-0 space-y-1">
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-risk-border bg-surface px-2.5 py-0.5 text-[11px] font-semibold text-risk">
                              <FileWarning className="size-3" aria-hidden="true" />
                              Bukti PDF IASC
                            </span>
                            <p className="text-sm sm:text-base font-bold text-ink">
                              {chat?.sender_display_name ?? 'Pesanan Ditahan'}
                            </p>
                            <p className="text-xs text-ink-muted">
                              Bundel bukti selisih pembayaran siap diunduh.
                            </p>
                          </div>
                          <button
                            type="button"
                            disabled={busyActionId !== null}
                            onClick={() => void handleDownloadPdf(log.approval_id)}
                            className="t-press inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-risk px-4 text-xs font-semibold text-white hover:bg-risk-hover disabled:opacity-60"
                          >
                            <Download className="size-3.5" aria-hidden="true" />
                            <span>{isDownloading ? 'Mengunduh...' : 'Unduh PDF'}</span>
                          </button>
                        </li>
                      )
                    }

                    if (entry.kind === 'outbox') {
                      const { log } = entry
                      const chat = chatsById.get(log.chat_id)
                      const canRetry =
                        log.outbound_delivery_status === 'PENDING' ||
                        log.outbound_delivery_status === 'FAILED'
                      const isRetrying = busyActionId === `retry-${log.id}`
                      return (
                        <li
                          key={entry.id}
                          className="rounded-[16px] border border-hairline bg-surface p-4 sm:p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="inline-flex items-center gap-1.5 rounded-full border border-accent/25 bg-accent-soft px-2.5 py-0.5 text-[11px] font-semibold text-accent">
                                <MessageSquareCheck className="size-3" aria-hidden="true" />
                                Pesan Terkirim
                              </span>
                              <span className="text-xs text-ink-muted tabular-nums">
                                {formatShortTime(log.executed_at)}
                              </span>
                            </div>
                            <p className="text-sm font-bold text-ink">
                              Ke: {chat?.sender_display_name ?? 'Pembeli'}
                            </p>
                            <p className="text-xs text-ink-muted line-clamp-2">
                              {extractOutboxPreview(log.outbound_payload_log)}
                            </p>
                          </div>
                          {canRetry && (
                            <button
                              type="button"
                              disabled={busyActionId !== null}
                              onClick={() => void handleRetryOutbox(log.id)}
                              className="t-press inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-full bg-risk px-4 text-xs font-semibold text-white hover:bg-risk-hover disabled:opacity-60"
                            >
                              <RefreshCw className="size-3.5" aria-hidden="true" />
                              <span>{isRetrying ? 'Mengirim...' : 'Kirim Ulang'}</span>
                            </button>
                          )}
                        </li>
                      )
                    }

                    const { log } = entry
                    const chat = chatsById.get(log.chat_id)
                    return (
                      <li
                        key={entry.id}
                        className="rounded-[16px] border border-hairline bg-surface p-4 sm:p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-safe-border bg-safe-bg px-2.5 py-0.5 text-[11px] font-semibold text-safe">
                              <History className="size-3" aria-hidden="true" />
                              Jejak Putusan
                            </span>
                            <span className="text-xs text-ink-muted tabular-nums">
                              {formatShortTime(log.executed_at)}
                            </span>
                          </div>
                          <p className="text-sm font-bold text-ink">
                            {chat?.sender_display_name ?? 'Pesanan'}
                          </p>
                          <p className="text-xs text-ink-muted">
                            {log.decision_type === 'APPROVED_WITH_EDIT'
                              ? 'Disetujui dengan perubahan catatan pemilik'
                              : log.decision_type === 'REJECTED_BY_HUMAN'
                                ? 'Ditolak oleh pemilik'
                                : 'Disetujui sesuai usulan agen'}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveFilter('audit')}
                          className="t-press inline-flex min-h-11 shrink-0 items-center justify-center rounded-full border border-hairline bg-canvas px-4 text-xs font-semibold text-ink hover:border-ink"
                        >
                          Lihat Perbandingan
                        </button>
                      </li>
                    )
                  })}
                </ul>

                <ListPagination
                  page={allPagination.page}
                  totalPages={allPagination.totalPages}
                  totalItems={allPagination.totalItems}
                  startIndex={allPagination.startIndex}
                  endIndex={allPagination.endIndex}
                  onPageChange={allPagination.setPage}
                  itemLabel="rekap"
                  className="px-0 sm:px-0 pb-0"
                />
              </>
            )}
          </div>
        )}

        {activeFilter === 'tickets' && <KitchenTicketsTab tickets={tickets} />}
        {activeFilter === 'outbox' && (
          <OutboxLogTab
            auditLogs={auditLogs}
            chatsById={chatsById}
            onRefreshWorkspace={onRefreshWorkspace}
          />
        )}
        {activeFilter === 'iasc' && (
          <IascPdfTab auditLogs={auditLogs} chatsById={chatsById} />
        )}
        {activeFilter === 'audit' && (
          <AuditLogTab auditLogs={auditLogs} chatsById={chatsById} />
        )}
      </div>
    </section>
  )
}
