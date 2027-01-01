import { useState } from 'react'
import { AlertTriangle, CheckCheck, Clock3, RefreshCw } from 'lucide-react'
import { retryOutboundMessage } from '@/lib/outputs'
import { ListPagination } from '@/components/ui/ListPagination'
import { usePagination } from '@/hooks/usePagination'
import type {
  ExecutedOrderAudit,
  IncomingChatSummary,
  OutboundDeliveryStatus,
} from '@/types/api'

interface OutboxLogTabProps {
  auditLogs: ExecutedOrderAudit[]
  chatsById: Map<string, IncomingChatSummary>
  onRefreshWorkspace?: () => void
}

const FRIENDLY_OUTBOX: Record<
  OutboundDeliveryStatus,
  { label: string; className: string }
> = {
  SENT: {
    label: 'Terkirim ke WA',
    className: 'border border-safe-border bg-safe-bg text-safe',
  },
  SIMULATOR_LOGGED: {
    label: 'Terkirim (Simulator)',
    className: 'border border-safe-border bg-safe-bg text-safe',
  },
  PENDING: {
    label: 'Menunggu Kirim',
    className: 'border border-wait-border bg-wait-bg text-wait',
  },
  FAILED: {
    label: 'Gagal Terkirim',
    className: 'border border-risk-border bg-risk-bg text-risk',
  },
  NOT_APPLICABLE: {
    label: 'Tidak Perlu Kirim',
    className: 'border border-neutral-border bg-neutral-bg text-neutral',
  },
}

function extractMessageBody(payload: Record<string, unknown>): string {
  if (payload.skipped === true) {
    if (payload.reason === 'REJECTED_BY_HUMAN') {
      return 'Ditolak pemilik, tidak ada pesan balasan yang dikirim ke pembeli.'
    }
    return 'Pengiriman balasan dilewati oleh sistem.'
  }
  const candidates = ['body', 'text', 'message', 'draft_reply_message']
  for (const key of candidates) {
    if (typeof payload[key] === 'string' && payload[key]) {
      return payload[key] as string
    }
  }
  return 'Pesan balasan tercatat pada sistem.'
}

export function OutboxLogTab({
  auditLogs,
  chatsById,
  onRefreshWorkspace,
}: OutboxLogTabProps) {
  const [retryingId, setRetryingId] = useState<string | null>(null)
  const [statusOverrides, setStatusOverrides] = useState<
    Record<string, OutboundDeliveryStatus>
  >({})
  const [feedback, setFeedback] = useState<{
    type: 'error' | 'success'
    message: string
  } | null>(null)
  const pagination = usePagination(auditLogs, 5)

  async function handleRetry(auditId: string) {
    if (retryingId) return
    setRetryingId(auditId)
    setFeedback(null)

    try {
      const res = await retryOutboundMessage(auditId)
      setStatusOverrides((prev) => ({
        ...prev,
        [auditId]: res.outbound_delivery_status,
      }))
      const delivered =
        res.outbound_delivery_status === 'SENT' ||
        res.outbound_delivery_status === 'SIMULATOR_LOGGED'
      setFeedback(
        delivered
          ? {
              type: 'success',
              message: 'Pesan balasan berhasil dikirim ulang.',
            }
          : {
              type: 'error',
              message:
                'Pengiriman ulang gagal. Periksa koneksi WhatsApp lalu coba lagi.',
            },
      )
      onRefreshWorkspace?.()
    } catch (err) {
      setFeedback({
        type: 'error',
        message:
          err instanceof Error
            ? `Gagal mengirim ulang pesan: ${err.message}`
            : 'Gagal mengirim ulang pesan balasan.',
      })
    } finally {
      setRetryingId(null)
    }
  }

  if (auditLogs.length === 0) {
    return (
      <div
        role="status"
        className="rounded-[14px] border border-hairline bg-canvas px-6 py-10 text-center space-y-1.5"
      >
        <p className="text-base font-semibold text-ink">
          Belum ada balasan yang dikirim
        </p>
        <p className="text-sm text-ink-muted">
          Balasan otomatis ke pembeli akan muncul di sini setelah Anda menyetujui
          atau menahan pesanan.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          aria-live="polite"
          className={`flex items-start gap-2 rounded-[10px] border px-4 py-3 text-sm font-medium ${
            feedback.type === 'error'
              ? 'border-risk-border bg-risk-bg text-risk'
              : 'border-safe-border bg-safe-bg text-safe'
          }`}
        >
          {feedback.type === 'error' ? (
            <AlertTriangle className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          ) : (
            <CheckCheck className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      <ul className="space-y-3.5">
        {pagination.pageItems.map((log) => {
          const status = statusOverrides[log.id] ?? log.outbound_delivery_status
          const badge = FRIENDLY_OUTBOX[status]
          const chat = chatsById.get(log.chat_id)
          const canRetry = status === 'PENDING' || status === 'FAILED'
          const isRetrying = retryingId === log.id
          const bodyText = extractMessageBody(log.outbound_payload_log)

          return (
            <li
              key={log.id}
              className="rounded-[16px] border border-hairline bg-surface p-4 sm:p-5 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm sm:text-base font-bold text-ink">
                  Ke: {chat?.sender_display_name ?? 'Pembeli'}
                </p>
                <span
                  className={`inline-flex items-center gap-1 rounded-[6px] px-2.5 py-1 text-xs font-semibold ${badge.className}`}
                >
                  {status === 'SENT' || status === 'SIMULATOR_LOGGED' ? (
                    <CheckCheck className="size-3.5" strokeWidth={2} aria-hidden="true" />
                  ) : status === 'FAILED' ? (
                    <AlertTriangle className="size-3.5" strokeWidth={2} aria-hidden="true" />
                  ) : (
                    <Clock3 className="size-3.5" strokeWidth={2} aria-hidden="true" />
                  )}
                  <span>{badge.label}</span>
                </span>
              </div>

              {/* Friendly chat reply bubble */}
              <div className="rounded-[14px] rounded-tl-[4px] border border-accent/25 bg-accent-soft/45 px-4 py-3 text-sm leading-relaxed text-ink">
                {bodyText}
              </div>

              {canRetry && (
                <button
                  type="button"
                  disabled={retryingId !== null}
                  onClick={() => void handleRetry(log.id)}
                  className="inline-flex min-h-11 items-center gap-2 rounded-[10px] bg-risk px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-risk-hover disabled:opacity-65"
                >
                  <RefreshCw className="size-4" strokeWidth={1.75} aria-hidden="true" />
                  <span>
                    {isRetrying ? 'Mengirim Ulang...' : 'Kirim Ulang Pesan'}
                  </span>
                </button>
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
        itemLabel="pesan terkirim"
        className="px-0 sm:px-0 pb-0"
      />
    </div>
  )
}
