import { useState } from 'react'
import { AlertTriangle, CheckCircle2, RefreshCw } from 'lucide-react'
import { retryOutboundMessage } from '../../lib/outputs'
import type {
  ExecutedOrderAudit,
  IncomingChatSummary,
  OutboundDeliveryStatus,
} from '../../types/api'

interface OutboxLogTabProps {
  auditLogs: ExecutedOrderAudit[]
  chatsById: Map<string, IncomingChatSummary>
  onRefreshWorkspace?: () => void
}

const OUTBOX_BADGE: Record<
  OutboundDeliveryStatus,
  { label: string; className: string }
> = {
  SENT: { label: 'SENT', className: 'bg-valid text-white' },
  SIMULATOR_LOGGED: {
    label: 'SIMULATOR_LOGGED',
    className: 'bg-navy text-cream',
  },
  PENDING: { label: 'PENDING', className: 'bg-sky-tint text-navy' },
  FAILED: { label: 'FAILED', className: 'bg-maroon text-white' },
  NOT_APPLICABLE: {
    label: 'NOT_APPLICABLE',
    className: 'border border-navy/20 bg-canvas text-navy-muted',
  },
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
      setFeedback({
        type: 'success',
        message: `Pengiriman ulang berhasil diproses (status: ${res.outbound_delivery_status}).`,
      })
      onRefreshWorkspace?.()
    } catch (err) {
      setFeedback({
        type: 'error',
        message:
          err instanceof Error
            ? `Gagal mengirim ulang pesan: ${err.message}`
            : 'Gagal mengirim ulang pesan keluar.',
      })
    } finally {
      setRetryingId(null)
    }
  }

  if (auditLogs.length === 0) {
    return (
      <div
        role="status"
        className="rounded-[16px] border border-navy/14 bg-canvas px-5 py-8 text-center space-y-1.5"
      >
        <p className="text-sm font-semibold text-navy">
          Belum ada catatan pesan keluar (Outbox)
        </p>
        <p className="text-xs leading-relaxed text-navy-muted">
          Payload balasan Meta WA dan Simulator Web akan tercatat otomatis
          setelah pemilik mengeksekusi keputusan HITL.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          aria-live="polite"
          className={`flex items-start gap-2 rounded-[12px] px-3.5 py-2.5 text-xs font-medium ${
            feedback.type === 'error'
              ? 'border border-maroon bg-danger-tint text-maroon'
              : 'border border-valid/30 bg-valid-tint text-valid'
          }`}
        >
          {feedback.type === 'error' ? (
            <AlertTriangle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      <ul className="space-y-3">
        {auditLogs.map((log) => {
          const status = statusOverrides[log.id] ?? log.outbound_delivery_status
          const badge = OUTBOX_BADGE[status]
          const chat = chatsById.get(log.chat_id)
          const canRetry = status === 'PENDING' || status === 'FAILED'
          const isRetrying = retryingId === log.id

          return (
            <li
              key={log.id}
              className="rounded-[16px] border border-navy/14 bg-surface p-4 space-y-2.5 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-semibold text-navy">
                    {chat?.sender_display_name ?? 'Pelanggan'}{' '}
                    {chat?.sender_phone_masked && (
                      <span className="font-mono font-normal text-navy-muted">
                        ({chat.sender_phone_masked})
                      </span>
                    )}
                  </p>
                  <p className="font-mono text-[11px] text-navy-muted">
                    Kanal: {log.outbound_channel}
                  </p>
                </div>
                <span
                  className={`rounded px-2 py-0.5 font-mono text-[11px] font-medium ${badge.className}`}
                >
                  {badge.label}
                </span>
              </div>

              <details>
                <summary className="font-semibold text-navy underline underline-offset-4">
                  Lihat payload pesan keluar
                </summary>
                <pre className="mt-2 overflow-x-auto rounded-[10px] bg-navy p-3 font-mono text-[11px] text-white">
                  {JSON.stringify(log.outbound_payload_log, null, 2)}
                </pre>
              </details>

              {canRetry && (
                <button
                  type="button"
                  disabled={retryingId !== null}
                  onClick={() => void handleRetry(log.id)}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-crimson px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-maroon disabled:opacity-65"
                >
                  <RefreshCw className="size-3.5" aria-hidden="true" />
                  {isRetrying ? 'Mengirim Ulang...' : 'Kirim Ulang Pesan'}
                </button>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
