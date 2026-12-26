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
    badgeClass: 'bg-[#0C324A] text-white',
    rowClass: 'bg-white text-[#0C324A]',
    icon: Play,
  },
  THINKING: {
    label: 'PENALARAN',
    badgeClass: 'bg-[#FEF1D5] text-[#0C324A]',
    rowClass: 'bg-white text-[#0C324A]',
    icon: Cpu,
  },
  REPLAN: {
    label: 'RE-PLAN ADAPTIF',
    badgeClass: 'bg-[#0C324A] text-[#FEF1D5]',
    rowClass: 'bg-[#EBF3F8] text-[#0C324A]',
    icon: RefreshCw,
  },
  TOOL_CALL: {
    label: 'TOOL CALL',
    badgeClass: 'bg-[#EBF3F8] text-[#0C324A]',
    rowClass: 'bg-white text-[#0C324A]',
    icon: Wrench,
  },
  TOOL_RESULT: {
    label: 'HASIL TOOL',
    badgeClass: 'bg-[#166534] text-white',
    rowClass: 'bg-white text-[#0C324A]',
    icon: CheckCircle2,
  },
  PROPOSAL_QUEUED: {
    label: 'USULAN HITL',
    badgeClass: 'bg-[#166534] text-white',
    rowClass: 'bg-[#FEF1D5]/55 text-[#0C324A]',
    icon: CheckCircle2,
  },
  RUN_FINISHED: {
    label: 'SELESAI',
    badgeClass: 'bg-[#166534] text-white',
    rowClass: 'bg-white text-[#0C324A]',
    icon: CheckCircle2,
  },
  RUN_FAILED: {
    label: 'GAGAL',
    badgeClass: 'bg-[#7A070B] text-white',
    rowClass: 'bg-[#FEF2F2] text-[#7A070B]',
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
  const hasDetail = event.detail && Object.keys(event.detail).length > 0

  return (
    <li
      className={`rounded-[12px] border border-[#0C324A]/12 p-4 text-sm ${meta.rowClass}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-mono text-[11px] font-medium ${meta.badgeClass}`}
          >
            <Icon className="size-3 shrink-0" aria-hidden="true" />
            {meta.label}
          </span>
          <span className="font-mono text-xs font-medium tabular-nums">
            #{event.seq} · Langkah {event.step}
          </span>
          {event.tool_name && (
            <code className="rounded bg-[#F8F9FA] px-2 py-0.5 font-mono text-xs text-[#0C324A]">
              {event.tool_name}
            </code>
          )}
        </div>
        <time
          dateTime={event.timestamp}
          className="font-mono text-xs tabular-nums text-[#355872]"
        >
          {formatTime(event.timestamp)}
        </time>
      </div>

      <p className="mt-2 leading-relaxed">{event.summary}</p>

      {hasDetail && (
        <details className="mt-2.5">
          <summary className="cursor-pointer text-xs font-semibold text-[#0C324A] underline underline-offset-4">
            Lihat parameter &amp; hasil ringkas
          </summary>
          <pre className="mt-2 overflow-x-auto rounded-[10px] bg-[#0C324A] p-3 font-mono text-xs text-white">
            {JSON.stringify(event.detail, null, 2)}
          </pre>
        </details>
      )}
    </li>
  )
}
