import { formatShortTime } from '@/lib/formatters'
import { isJurySession } from '@/lib/auth'
import { ListPagination } from '@/components/ui/ListPagination'
import { usePagination } from '@/hooks/usePagination'
import type {
  DecisionType,
  ExecutedOrderAudit,
  IncomingChatSummary,
} from '@/types/api'

interface AuditLogTabProps {
  auditLogs: ExecutedOrderAudit[]
  chatsById: Map<string, IncomingChatSummary>
}

const DECISION_META: Record<
  DecisionType,
  { label: string; badgeClass: string }
> = {
  APPROVED_AS_IS: {
    label: 'Disetujui Sesuai Saran',
    badgeClass: 'border border-safe-border bg-safe-bg text-safe',
  },
  APPROVED_WITH_EDIT: {
    label: 'Disetujui dengan Ubah Catatan',
    badgeClass: 'border border-info-border bg-info-bg text-info',
  },
  REJECTED_BY_HUMAN: {
    label: 'Ditolak oleh Anda',
    badgeClass: 'border border-neutral-border bg-neutral-bg text-neutral',
  },
}

function summarizePayload(payload: Record<string, unknown>): string[] {
  const lines: string[] = []
  if (typeof payload.allocated_qty === 'number') {
    lines.push(`Jumlah: ${payload.allocated_qty} box`)
  }
  if (typeof payload.offered_qty === 'number') {
    lines.push(`Tawaran pindah: ${payload.offered_qty} box`)
  }
  if (typeof payload.kitchen_note === 'string' && payload.kitchen_note.trim()) {
    lines.push(`Catatan dapur: ${payload.kitchen_note}`)
  }
  if (lines.length === 0) {
    lines.push('Keputusan tercatat di sistem.')
  }
  return lines
}

export function AuditLogTab({ auditLogs, chatsById }: AuditLogTabProps) {
  const showTechnical = isJurySession()
  const pagination = usePagination(auditLogs, 5)

  if (auditLogs.length === 0) {
    return (
      <div
        role="status"
        className="rounded-[14px] border border-hairline bg-canvas px-6 py-10 text-center space-y-1.5"
      >
        <p className="text-base font-semibold text-ink">
          Belum ada riwayat keputusan
        </p>
        <p className="text-sm text-ink-muted">
          Setiap pesanan yang Anda setujui atau ubah akan tercatat rapi di sini.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <ul className="space-y-4">
        {pagination.pageItems.map((log) => {
        const meta = DECISION_META[log.decision_type]
        const chat = chatsById.get(log.chat_id)
        const originalLines = summarizePayload(log.agent_original_payload)
        const finalLines = summarizePayload(log.human_final_payload)

        return (
          <li
            key={log.id}
            className="overflow-hidden rounded-[16px] border border-hairline bg-surface"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline bg-canvas px-5 py-3.5">
              <div>
                <p className="text-sm sm:text-base font-bold text-ink">
                  {chat?.sender_display_name ?? 'Pesanan'}
                </p>
                <p className="font-mono text-xs text-ink-muted">
                  {formatShortTime(log.executed_at)}
                </p>
              </div>
              <span
                className={`rounded-[6px] px-2.5 py-1 text-xs font-semibold ${meta.badgeClass}`}
              >
                {meta.label}
              </span>
            </div>

            {/* Plain-Indonesian 2-Column Visual Comparison (No raw JSON on surface) */}
            <div className="grid grid-cols-1 divide-y divide-hairline sm:grid-cols-2 sm:divide-y-0 sm:divide-x">
              <div className="space-y-1.5 p-4 sm:p-5">
                <p className="text-xs font-semibold text-ink-muted">
                  Saran Awal Asisten
                </p>
                <ul className="space-y-1 text-sm text-ink">
                  {originalLines.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </div>

              <div className="space-y-1.5 bg-accent-soft/25 p-4 sm:p-5">
                <p className="text-xs font-semibold text-accent">
                  Keputusan Akhir Anda
                </p>
                <ul className="space-y-1 text-sm font-semibold text-ink">
                  {finalLines.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Technical JSON tucked neatly for Judges only */}
            {showTechnical && (
              <details className="border-t border-hairline px-5 py-3">
                <summary className="text-xs font-semibold text-ink-muted hover:text-ink">
                  Lihat detail data teknis JSON (untuk Juri)
                </summary>
                <pre className="mt-2.5 overflow-x-auto rounded-[10px] bg-ink p-3 font-mono text-xs text-white">
                  {JSON.stringify(
                    {
                      agent_original_payload: log.agent_original_payload,
                      human_final_payload: log.human_final_payload,
                      human_edit_diff: log.human_edit_diff,
                    },
                    null,
                    2,
                  )}
                </pre>
              </details>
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
        itemLabel="jejak putusan"
        className="px-0 sm:px-0 pb-0"
      />
    </div>
  )
}
