import { Link } from 'react-router-dom'
import type { IncomingChatSummary, PendingApproval } from '../../types/api'
import { FRIENDLY_STATUS, formatShortTime } from './helpers'

interface RecentSummaryTileProps {
  chats: IncomingChatSummary[]
  pendingApprovals: PendingApproval[]
}

export function RecentSummaryTile({
  chats,
  pendingApprovals,
}: RecentSummaryTileProps) {
  const verifiedCount = chats.filter(
    (c) =>
      c.processing_status === 'ALLOCATED' ||
      c.processing_status === 'RESCHEDULE_OFFERED',
  ).length
  const waitingCount =
    pendingApprovals.filter(
      (p) => p.approval_status === 'PENDING' && p.risk_level === 'MEDIUM',
    ).length ||
    chats.filter(
      (c) =>
        c.processing_status === 'UNPROCESSED' ||
        c.processing_status === 'PROCESSING' ||
        c.processing_status === 'AWAITING_APPROVAL',
    ).length
  const riskCount = chats.filter(
    (c) => c.processing_status === 'HOLD_VERIFICATION',
  ).length

  const total = Math.max(1, verifiedCount + waitingCount + riskCount)
  const segments = [
    {
      label: 'Sudah Cocok',
      count: verifiedCount,
      barClass: 'bg-safe',
      dotClass: 'bg-safe',
    },
    {
      label: 'Menunggu',
      count: waitingCount,
      barClass: 'bg-wait',
      dotClass: 'bg-wait',
    },
    {
      label: 'Perlu Dicek',
      count: riskCount,
      barClass: 'bg-risk',
      dotClass: 'bg-risk',
    },
  ]

  const recentChats = chats.slice(0, 4)

  return (
    <section
      aria-label="Ringkasan Status dan Pesanan Terkini"
      className="flex min-w-0 flex-col gap-5 rounded-[22px] border border-hairline bg-surface p-6"
    >
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold text-ink">
          Status &amp; Pesanan Terbaru
        </h2>
        <Link
          to="/pesanan"
          className="inline-flex min-h-11 items-center px-1 text-sm font-semibold text-accent hover:text-accent-hover underline"
        >
          Lihat Semua
        </Link>
      </header>

      {/* Segmented proportion bar */}
      <div className="space-y-3">
        <div className="flex h-3.5 w-full gap-1 overflow-hidden rounded-full bg-subtle">
          {chats.length > 0 &&
            segments.map((seg) =>
              seg.count > 0 ? (
                <span
                  key={seg.label}
                  className={`h-full rounded-full transition-[flex-basis] duration-[500ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${seg.barClass}`}
                  style={{ flexBasis: `${(seg.count / total) * 100}%` }}
                  aria-hidden="true"
                />
              ) : null,
            )}
        </div>

        <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm tabular-nums">
          {segments.map((seg) => (
            <span key={seg.label} className="inline-flex items-center gap-2">
              <span
                className={`size-2.5 rounded-full ${seg.dotClass}`}
                aria-hidden="true"
              />
              <span className="text-ink-muted">{seg.label}:</span>
              <strong className="text-ink">{seg.count}</strong>
            </span>
          ))}
        </div>
      </div>

      {/* Recent 4 orders */}
      {recentChats.length === 0 ? (
        <div
          role="status"
          className="rounded-[14px] bg-canvas px-5 py-6 text-center text-sm text-ink-muted"
        >
          Belum ada pesanan masuk hari ini.
        </div>
      ) : (
        <ul className="divide-y divide-hairline border-t border-hairline">
          {recentChats.map((chat) => {
            const status = FRIENDLY_STATUS[chat.processing_status]
            return (
              <li key={chat.id} className="space-y-1.5 py-3.5">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="min-w-0 flex-1 truncate text-sm font-semibold text-ink">
                    {chat.sender_display_name}
                  </p>
                  {formatShortTime(chat.received_at) && (
                    <span className="shrink-0 font-mono text-xs text-ink-muted">
                      {formatShortTime(chat.received_at)}
                    </span>
                  )}
                </div>
                <p className="line-clamp-2 font-serif text-sm text-ink-muted">
                  {chat.message_text}
                </p>
                <span
                  className={`inline-block rounded-[6px] border px-2.5 py-0.5 text-xs font-semibold ${status.badgeClass}`}
                >
                  {status.label}
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
