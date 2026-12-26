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
  { label: string; dotClass: string; pillClass: string }
> = {
  idle: {
    label: 'SIAP',
    dotClass: 'bg-[#4f6364]',
    pillClass: 'bg-white text-[#4f6364]',
  },
  connecting: {
    label: 'MENYAMBUNG',
    dotClass: 'bg-[#f5d451]',
    pillClass: 'bg-[#0d2e30] text-white',
  },
  live: {
    label: 'LIVE SSE',
    dotClass: 'bg-[#00b72b]',
    pillClass: 'bg-[#0d2e30] text-white',
  },
  reconnecting: {
    label: 'SAMBUNG ULANG',
    dotClass: 'bg-[#f5d451]',
    pillClass: 'bg-[#f5d451] text-[#0d2e30]',
  },
  closed: {
    label: 'SELESAI',
    dotClass: 'bg-[#0a6630]',
    pillClass: 'bg-white text-[#0d2e30]',
  },
  error: {
    label: 'TERPUTUS',
    dotClass: 'bg-[#991b1b]',
    pillClass: 'bg-[#fef2f2] text-[#991b1b]',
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
      className="flex min-h-0 flex-col rounded-[25px] bg-[#e6e6e3] p-4 sm:p-5 space-y-4"
    >
      <header className="flex flex-wrap items-center justify-between gap-3 px-1">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-[#0d2e30] text-[#00b72b]">
            <Terminal className="size-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2
              id="panel-trace-heading"
              className="text-base font-bold text-[#0d2e30]"
            >
              Jejak Penalaran &amp; Tool Agen
            </h2>
            {lastEventId && (
              <p className="font-mono text-xs tabular-nums text-[#4f6364]">
                Last-Event-ID: #{lastEventId}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-xs font-semibold ${badge.pillClass}`}
          >
            <span
              aria-hidden="true"
              className={`size-2 rounded-full ${badge.dotClass}`}
            />
            {badge.label}
          </span>
          {run && (
            <button
              type="button"
              onClick={handleReloadTrace}
              className="pill-bounce inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0d2e30] hover:bg-[#f5f5f4]"
            >
              <RefreshCw className="size-3.5" aria-hidden="true" />
              Muat Ulang Jejak
            </button>
          )}
        </div>
      </header>

      <div aria-live="polite" className="px-1 text-xs font-medium text-[#4f6364]">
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
          className="rounded-[20px] bg-[#f5d451] p-4 sm:p-5 text-[#0d2e30] space-y-1.5"
        >
          <p className="inline-flex items-center gap-2 text-sm font-bold">
            <RefreshCw className="size-4 shrink-0" aria-hidden="true" />
            Perubahan Rencana Adaptif (Adaptive Re-Planning)
          </p>
          <p className="text-sm leading-relaxed text-[#0d2e30]/90">
            {replanEvent?.summary ??
              'Agen mengubah rencana eksekusi secara adaptif setelah menemukan ketidaksesuaian kuota atau mutasi pembayaran.'}
          </p>
        </aside>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="rounded-[15px] bg-[#fef2f2] p-4 text-sm text-[#991b1b] space-y-3"
        >
          <p className="flex items-start gap-2 leading-relaxed">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>{errorMessage}</span>
          </p>
          <button
            type="button"
            onClick={handleReloadTrace}
            className="pill-bounce inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#991b1b] ring-1 ring-inset ring-[#991b1b]/30 hover:bg-[#fee2e2]"
          >
            <RefreshCw className="size-3.5" aria-hidden="true" />
            Muat Ulang Jejak
          </button>
        </div>
      )}

      {events.length === 0 ? (
        <div
          role="status"
          className="flex flex-1 flex-col items-center justify-center rounded-[20px] bg-white px-6 py-12 text-center space-y-2"
        >
          <Terminal className="size-8 text-[#4f6364]" aria-hidden="true" />
          <p className="text-sm font-semibold text-[#0d2e30]">
            Belum ada siklus agen yang berjalan
          </p>
          <p className="max-w-[42ch] text-sm leading-relaxed text-[#4f6364]">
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
