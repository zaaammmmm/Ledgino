import type {
  DecisionType,
  ExecutedOrderAudit,
  IncomingChatSummary,
} from '../../types/api'

interface AuditLogTabProps {
  auditLogs: ExecutedOrderAudit[]
  chatsById: Map<string, IncomingChatSummary>
}

const DECISION_META: Record<
  DecisionType,
  { label: string; badgeClass: string }
> = {
  APPROVED_AS_IS: {
    label: 'DISETUJUI SESUAI USULAN',
    badgeClass: 'bg-valid text-white',
  },
  APPROVED_WITH_EDIT: {
    label: 'DISETUJUI DENGAN KOREKSI',
    badgeClass: 'bg-navy text-cream',
  },
  REJECTED_BY_HUMAN: {
    label: 'DITOLAK PEMILIK',
    badgeClass: 'bg-maroon text-white',
  },
}

export function AuditLogTab({ auditLogs, chatsById }: AuditLogTabProps) {
  if (auditLogs.length === 0) {
    return (
      <div
        role="status"
        className="rounded-[16px] border border-navy/14 bg-canvas px-5 py-8 text-center space-y-1.5"
      >
        <p className="text-sm font-semibold text-navy">
          Belum ada riwayat keputusan di Audit Log
        </p>
        <p className="text-xs leading-relaxed text-navy-muted">
          Setiap keputusan manusia beserta selisih koreksi terhadap usulan awal
          agen akan terekam permanen di sini.
        </p>
      </div>
    )
  }

  return (
    <ul className="space-y-3">
      {auditLogs.map((log) => {
        const meta = DECISION_META[log.decision_type]
        const chat = chatsById.get(log.chat_id)
        const hasDiff = Object.keys(log.human_edit_diff).length > 0

        return (
          <li
            key={log.id}
            className="overflow-hidden rounded-[16px] border border-navy/14 bg-surface text-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy/14 bg-canvas px-4 py-3">
              <div className="min-w-0">
                <p className="font-semibold text-navy">
                  {chat?.sender_display_name ?? 'Pesanan'}{' '}
                  {chat?.sender_phone_masked && (
                    <span className="font-mono font-normal text-navy-muted">
                      ({chat.sender_phone_masked})
                    </span>
                  )}
                </p>
                <time
                  dateTime={log.executed_at}
                  className="font-mono text-[11px] text-navy-muted"
                >
                  {log.executed_at}
                </time>
              </div>
              <span
                className={`rounded px-2 py-0.5 font-mono text-[11px] font-medium ${meta.badgeClass}`}
              >
                {meta.label}
              </span>
            </div>

            <div className="grid grid-cols-1 divide-y divide-navy/12 sm:grid-cols-2 sm:divide-y-0 sm:divide-x">
              <div className="space-y-1.5 p-3.5">
                <p className="font-semibold text-navy-muted">
                  Usulan Awal Agen
                </p>
                <pre className="overflow-x-auto rounded-[10px] bg-canvas p-2.5 font-mono text-[11px] text-navy">
                  {JSON.stringify(log.agent_original_payload, null, 2)}
                </pre>
              </div>
              <div className="space-y-1.5 p-3.5">
                <p className="font-semibold text-navy">
                  Keputusan / Koreksi Manusia
                </p>
                <pre className="overflow-x-auto rounded-[10px] bg-cream/65 p-2.5 font-mono text-[11px] text-navy">
                  {JSON.stringify(log.human_final_payload, null, 2)}
                </pre>
              </div>
            </div>

            {hasDiff && (
              <div className="border-t border-sky/40 bg-sky-tint px-4 py-2.5">
                <p className="font-semibold text-navy">Selisih Koreksi:</p>
                <pre className="mt-1 overflow-x-auto font-mono text-[11px] text-navy">
                  {JSON.stringify(log.human_edit_diff, null, 2)}
                </pre>
              </div>
            )}
          </li>
        )
      })}
    </ul>
  )
}
