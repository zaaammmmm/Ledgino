import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Play,
  RefreshCw,
  Wrench,
} from 'lucide-react'
import type { AgentTraceEvent } from '../../types/api'

interface TraceEventRowProps {
  event: AgentTraceEvent
}

const EVENT_META: Record<
  AgentTraceEvent['event_type'],
  { label: string; badgeClass: string; rowClass: string; icon: typeof Play }
> = {
  RUN_STARTED: {
    label: 'MULAI',
    badgeClass: 'bg-[#0d2e30] text-white',
    rowClass: 'bg-white text-[#0d2e30]',
    icon: Play,
  },
  THINKING: {
    label: 'PENALARAN',
    badgeClass: 'bg-[#e6e6e3] text-[#0d2e30]',
    rowClass: 'bg-white text-[#0d2e30]',
    icon: Cpu,
  },
  REPLAN: {
    label: 'RE-PLAN ADAPTIF',
    badgeClass: 'bg-[#0d2e30] text-[#f5d451]',
    rowClass: 'bg-[#f5d451] text-[#0d2e30]',
    icon: RefreshCw,
  },
  TOOL_CALL: {
    label: 'TOOL CALL',
    badgeClass: 'bg-[#ecf3f4] text-[#0d2e30]',
    rowClass: 'bg-white text-[#0d2e30]',
    icon: Wrench,
  },
  TOOL_RESULT: {
    label: 'HASIL TOOL',
    badgeClass: 'bg-[#ecf3f4] text-[#0a6630]',
    rowClass: 'bg-white text-[#0d2e30]',
    icon: CheckCircle2,
  },
  PROPOSAL_QUEUED: {
    label: 'USULAN HITL',
    badgeClass: 'bg-[#00b72b] text-[#0d2e30]',
    rowClass: 'bg-[#ecf3f4] text-[#0d2e30]',
    icon: CheckCircle2,
  },
  RUN_FINISHED: {
    label: 'SELESAI',
    badgeClass: 'bg-[#0a6630] text-white',
    rowClass: 'bg-white text-[#0d2e30]',
    icon: CheckCircle2,
  },
  RUN_FAILED: {
    label: 'GAGAL',
    badgeClass: 'bg-[#991b1b] text-white',
    rowClass: 'bg-[#fef2f2] text-[#991b1b]',
    icon: AlertTriangle,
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
  const Icon = meta.icon
  const isReplan = event.event_type === 'REPLAN'
  const hasDetail = event.detail && Object.keys(event.detail).length > 0

  return (
    <li className={`rounded-[15px] p-4 text-sm ${meta.rowClass}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold ${meta.badgeClass}`}
          >
            <Icon className="size-3 shrink-0" aria-hidden="true" />
            {meta.label}
          </span>
          <span className="font-mono text-xs font-semibold tabular-nums">
            #{event.seq} · Langkah {event.step}
          </span>
          {event.tool_name && (
            <code className="rounded bg-[#f5f5f4] px-2 py-0.5 font-mono text-xs text-[#0d2e30]">
              {event.tool_name}
            </code>
          )}
        </div>
        <time
          dateTime={event.timestamp}
          className={`font-mono text-xs tabular-nums ${
            isReplan ? 'text-[#0d2e30]/80' : 'text-[#4f6364]'
          }`}
        >
          {formatTime(event.timestamp)}
        </time>
      </div>

      <p className="mt-2 leading-relaxed">{event.summary}</p>

      {hasDetail && (
        <details className="mt-2.5">
          <summary className="cursor-pointer text-xs font-semibold underline underline-offset-4">
            Lihat parameter &amp; hasil ringkas
          </summary>
          <pre className="mt-2 overflow-x-auto rounded-[10px] bg-[#0d2e30] p-3 font-mono text-xs text-white">
            {JSON.stringify(event.detail, null, 2)}
          </pre>
        </details>
      )}
    </li>
  )
}
