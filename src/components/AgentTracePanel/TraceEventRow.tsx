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
    badgeClass: 'bg-navy text-white',
    rowClass: 'bg-white text-navy',
  },
  THINKING: {
    label: 'PENALARAN',
    badgeClass: 'bg-cream text-navy',
    rowClass: 'bg-white text-navy',
  },
  REPLAN: {
    label: 'RE-PLAN ADAPTIF',
    badgeClass: 'bg-navy text-cream',
    rowClass: 'bg-sky-tint text-navy',
  },
  TOOL_CALL: {
    label: 'TOOL CALL',
    badgeClass: 'bg-sky-tint text-navy',
    rowClass: 'bg-white text-navy',
  },
  TOOL_RESULT: {
    label: 'HASIL TOOL',
    badgeClass: 'bg-valid text-white',
    rowClass: 'bg-white text-navy',
  },
  PROPOSAL_QUEUED: {
    label: 'USULAN HITL',
    badgeClass: 'bg-valid text-white',
    rowClass: 'bg-cream/55 text-navy',
  },
  RUN_FINISHED: {
    label: 'SELESAI',
    badgeClass: 'bg-valid text-white',
    rowClass: 'bg-white text-navy',
  },
  RUN_FAILED: {
    label: 'GAGAL',
    badgeClass: 'bg-maroon text-white',
    rowClass: 'bg-danger-tint text-maroon',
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
    <li
      className={`rounded-[12px] border border-navy/12 p-4 text-sm ${meta.rowClass}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-mono text-[11px] font-medium ${meta.badgeClass}`}
          >
            {event.event_type === 'REPLAN' && (
              <RefreshCw className="size-3 shrink-0" aria-hidden="true" />
            )}
            {event.event_type === 'RUN_FAILED' && (
              <AlertTriangle className="size-3 shrink-0" aria-hidden="true" />
            )}
            {(event.event_type === 'PROPOSAL_QUEUED' ||
              event.event_type === 'RUN_FINISHED') && (
              <CheckCircle2 className="size-3 shrink-0" aria-hidden="true" />
            )}
            {meta.label}
          </span>
          <span className="font-mono text-xs font-medium tabular-nums">
            #{event.seq} · Langkah {event.step}
          </span>
          {event.tool_name && (
            <code className="rounded bg-canvas px-2 py-0.5 font-mono text-xs text-navy">
              {event.tool_name}
            </code>
          )}
        </div>
        <time
          dateTime={event.timestamp}
          className="font-mono text-xs tabular-nums text-navy-muted"
        >
          {formatTime(event.timestamp)}
        </time>
      </div>

      <p className="mt-2 leading-relaxed">{event.summary}</p>

      {hasDetail && (
        <details className="mt-2.5">
          <summary className="text-xs font-semibold text-navy underline underline-offset-4">
            Lihat parameter &amp; hasil ringkas
          </summary>
          <pre className="mt-2 overflow-x-auto rounded-[10px] bg-navy p-3 font-mono text-xs text-white">
            {JSON.stringify(event.detail, null, 2)}
          </pre>
        </details>
      )}
    </li>
  )
}
