import { AlertTriangle, RefreshCw, Terminal } from 'lucide-react'
import type { AgentRunSummary } from '../../types/api'
import { TraceEventRow } from './TraceEventRow'
import {
  useAgentTraceStream,
  type StreamConnectionState,
} from './use-agent-trace-stream'

export interface AgentTracePanelProps {
  run: AgentRunSummary | null
  onReloadWorkspace?: () => void
}

const STATUS_BADGE: Record<
  StreamConnectionState,
  { label: string; pillClass: string }
> = {
  idle: {
    label: 'SIAP',
    pillClass: 'border border-[#0C324A]/20 bg-[#F8F9FA] text-[#355872]',
  },
  connecting: {
    label: 'MENYAMBUNG',
    pillClass: 'bg-[#EBF3F8] text-[#0C324A]',
  },
  live: {
    label: 'LIVE SSE',
    pillClass: 'bg-[#166534] text-white',
  },
  reconnecting: {
    label: 'SAMBUNG ULANG',
    pillClass: 'bg-[#FEF1D5] text-[#0C324A]',
  },
  closed: {
    label: 'SELESAI',
    pillClass: 'bg-[#0C324A] text-white',
  },
  error: {
    label: 'TERPUTUS',
    pillClass: 'bg-[#7A070B] text-white',
  },
}

export function AgentTracePanel({
  run,
  onReloadWorkspace,
}: AgentTracePanelProps) {
  const {
    events,
    lastEventId,
    replanTriggered,
    connectionState,
    errorMessage,
    reconnect,
  } = useAgentTraceStream({
    runId: run?.id ?? null,
    runStatus: run?.run_status ?? null,
    initialEvents: run?.trace_events ?? [],
    initialReplanTriggered: run?.replan_triggered ?? false,
    onRunFinished: onReloadWorkspace,
  })

  const badge = STATUS_BADGE[connectionState]
  const latestEvent = events.at(-1)
  const replanEvent = [...events]
    .reverse()
    .find((ev) => ev.event_type === 'REPLAN')

  function handleReloadTrace() {
    reconnect()
    onReloadWorkspace?.()
  }

  return (
    <section
      aria-labelledby="panel-trace-heading"
      className="flex min-h-0 flex-col rounded-[24px] border border-[#0C324A]/15 bg-white p-4 sm:p-5 space-y-4"
    >
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#0C324A]/12 pb-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-[#0C324A] text-[#FEF1D5]">
            <Terminal className="size-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2
              id="panel-trace-heading"
              className="text-base font-bold text-[#0C324A]"
            >
              Jejak Penalaran &amp; Tool Agen
            </h2>
            {lastEventId && (
              <p className="font-mono text-xs tabular-nums text-[#355872]">
                Last-Event-ID: #{lastEventId}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded px-2.5 py-1 font-mono text-xs font-medium ${badge.pillClass}`}
          >
            {badge.label}
          </span>
          {run && (
            <button
              type="button"
              onClick={handleReloadTrace}
              className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full border border-[#0C324A]/20 bg-[#F8F9FA] px-3.5 py-1.5 text-xs font-semibold text-[#0C324A] transition-colors hover:bg-[#EBF3F8]"
            >
              <RefreshCw className="size-3.5" aria-hidden="true" />
              Muat Ulang Jejak
            </button>
          )}
        </div>
      </header>

      <div aria-live="polite" className="text-xs font-medium text-[#355872]">
        {connectionState === 'connecting' &&
          'Menghubungkan ke stream penalaran agen...'}
        {connectionState === 'reconnecting' &&
          `Koneksi terputus sementara. Menyambung ulang dari Last-Event-ID #${lastEventId ?? '0'}...`}
        {connectionState === 'live' && latestEvent
          ? `Agen sedang menjalankan langkah ${latestEvent.step} dari maksimal 6: ${latestEvent.summary}`
          : null}
      </div>

      {replanTriggered && (
        <aside
          aria-label="Perubahan Rencana Adaptif"
          className="rounded-[16px] border border-[#679CBC]/60 bg-[#EBF3F8] p-4 text-[#0C324A] space-y-1.5"
        >
          <p className="inline-flex items-center gap-2 text-sm font-bold">
            <RefreshCw className="size-4 shrink-0" aria-hidden="true" />
            Perubahan Rencana Adaptif (Adaptive Re-Planning)
          </p>
          <p className="text-sm leading-relaxed text-[#0C324A]">
            {replanEvent?.summary ??
              'Agen mengubah rencana eksekusi secara adaptif setelah menemukan ketidaksesuaian kuota atau mutasi pembayaran.'}
          </p>
        </aside>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="rounded-[12px] border border-[#7A070B] bg-[#FEF2F2] p-4 text-sm text-[#7A070B] space-y-3"
        >
          <p className="flex items-start gap-2 leading-relaxed">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>{errorMessage}</span>
          </p>
          <button
            type="button"
            onClick={handleReloadTrace}
            className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-[12px] bg-[#7A070B] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#5B0508]"
          >
            <RefreshCw className="size-3.5" aria-hidden="true" />
            Muat Ulang Jejak
          </button>
        </div>
      )}

      {events.length === 0 ? (
        <div
          role="status"
          className="flex flex-1 flex-col items-center justify-center rounded-[16px] border border-[#0C324A]/12 bg-[#F8F9FA] px-6 py-12 text-center space-y-2"
        >
          <Terminal className="size-8 text-[#355872]" aria-hidden="true" />
          <p className="text-sm font-semibold text-[#0C324A]">
            Belum ada siklus agen yang berjalan
          </p>
          <p className="max-w-[42ch] text-sm leading-relaxed text-[#355872]">
            Pilih skenario uji di bilah atas lalu tekan Jalankan Agen untuk
            memulai rekonsiliasi.
          </p>
        </div>
      ) : (
        <ol className="max-h-[62dvh] space-y-2.5 overflow-y-auto overscroll-contain pr-1 [scrollbar-gutter:stable]">
          {events.map((event) => (
            <TraceEventRow key={event.seq} event={event} />
          ))}
        </ol>
      )}
    </section>
  )
}
