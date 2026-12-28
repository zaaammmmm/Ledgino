import { AlertTriangle, CheckCircle2, RefreshCw } from 'lucide-react'
import type { AgentTraceEvent } from '../../types/api'

interface TraceEventRowProps {
  event: AgentTraceEvent
}

const EVENT_META: Record<
  AgentTraceEvent['event_type'],
  { label: string; badgeClass: string; rowClass: string }
> = {
  RUN_STARTED: {
    label: 'MULAI',
    badgeClass: 'bg-ink text-white',
    rowClass: 'border-hairline bg-surface text-ink',
  },
  THINKING: {
    label: 'PENALARAN',
    badgeClass: 'border border-wait-border bg-wait-bg text-wait',
    rowClass: 'border-hairline bg-surface text-ink',
  },
  REPLAN: {
    label: 'RE-PLAN ADAPTIF',
    badgeClass: 'border border-info-border bg-info-bg text-info',
    rowClass: 'border-info-border bg-info-bg/70 text-ink',
  },
  TOOL_CALL: {
    label: 'TOOL CALL',
    badgeClass: 'border border-info-border bg-info-bg text-info',
    rowClass: 'border-hairline bg-surface text-ink',
  },
  TOOL_RESULT: {
    label: 'HASIL TOOL',
    badgeClass: 'border border-safe-border bg-safe-bg text-safe',
    rowClass: 'border-hairline bg-surface text-ink',
  },
  PROPOSAL_QUEUED: {
    label: 'USULAN HITL',
    badgeClass: 'border border-safe-border bg-safe-bg text-safe',
    rowClass: 'border-safe-border/70 bg-safe-bg/50 text-ink',
  },
  RUN_FINISHED: {
    label: 'SELESAI',
    badgeClass: 'bg-safe text-white',
    rowClass: 'border-hairline bg-surface text-ink',
  },
  RUN_FAILED: {
    label: 'GAGAL',
    badgeClass: 'bg-risk text-white',
    rowClass: 'border-risk-border bg-risk-bg text-risk',
  },
}

function formatTime(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return date.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

export function TraceEventRow({ event }: TraceEventRowProps) {
  const meta = EVENT_META[event.event_type]
  const hasDetail = event.detail && Object.keys(event.detail).length > 0

  return (
    <li className={`rounded-[10px] border p-4 text-sm ${meta.rowClass}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1 rounded-[6px] px-2 py-0.5 font-mono text-[11px] font-semibold ${meta.badgeClass}`}
          >
            {event.event_type === 'REPLAN' && (
              <RefreshCw className="size-3 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            )}
            {event.event_type === 'RUN_FAILED' && (
              <AlertTriangle className="size-3 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            )}
            {(event.event_type === 'PROPOSAL_QUEUED' ||
              event.event_type === 'RUN_FINISHED') && (
              <CheckCircle2 className="size-3 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            )}
            {meta.label}
          </span>
          <span className="font-mono text-xs font-medium tabular-nums">
            #{event.seq} · Langkah {event.step}
          </span>
          {event.tool_name && (
            <code className="rounded-[6px] bg-subtle px-2 py-0.5 font-mono text-xs text-ink">
              {event.tool_name}
            </code>
          )}
        </div>
        <time
          dateTime={event.timestamp}
          className="font-mono text-xs tabular-nums text-ink-muted"
        >
          {formatTime(event.timestamp)}
        </time>
      </div>

      <p className="mt-2 leading-relaxed">{event.summary}</p>

      {hasDetail && (
        <details className="mt-2.5">
          <summary className="text-xs font-semibold text-accent underline underline-offset-4">
            Lihat parameter &amp; hasil ringkas
          </summary>
          <pre className="mt-2 overflow-x-auto rounded-[10px] bg-ink p-3 font-mono text-xs text-white">
            {JSON.stringify(event.detail, null, 2)}
          </pre>
        </details>
      )}
    </li>
  )
}
