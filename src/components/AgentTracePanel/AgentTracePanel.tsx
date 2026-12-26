import { AlertTriangle, RefreshCw } from 'lucide-react'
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
    pillClass: 'border border-navy/20 bg-canvas text-navy-muted',
  },
  connecting: {
    label: 'MENYAMBUNG',
    pillClass: 'bg-sky-tint text-navy',
  },
  live: {
    label: 'LIVE SSE',
    pillClass: 'bg-valid text-white',
  },
  reconnecting: {
    label: 'SAMBUNG ULANG',
    pillClass: 'bg-cream text-navy',
  },
  closed: {
    label: 'SELESAI',
    pillClass: 'bg-navy text-white',
  },
  error: {
    label: 'TERPUTUS',
    pillClass: 'bg-maroon text-white',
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
      className="flex min-h-0 flex-col rounded-[24px] border border-navy/15 bg-white p-4 sm:p-5 space-y-4"
    >
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-navy/12 pb-3">
        <div className="min-w-0">
          <h2
            id="panel-trace-heading"
            className="text-base font-bold text-navy"
          >
            Jejak Penalaran &amp; Tool Agen
          </h2>
          {lastEventId && (
            <p className="font-mono text-xs tabular-nums text-navy-muted">
              Last-Event-ID: #{lastEventId}
            </p>
          )}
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
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-navy/20 bg-canvas px-4 py-2 text-xs font-semibold text-navy transition-colors hover:bg-sky-tint"
            >
              <RefreshCw className="size-3.5" aria-hidden="true" />
              Muat Ulang Jejak
            </button>
          )}
        </div>
      </header>

      <div aria-live="polite" className="text-xs font-medium text-navy-muted">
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
          className="rounded-[16px] border border-sky/60 bg-sky-tint p-4 text-navy space-y-1.5"
        >
          <p className="inline-flex items-center gap-2 text-sm font-bold">
            <RefreshCw className="size-4 shrink-0" aria-hidden="true" />
            Perubahan Rencana Adaptif (Adaptive Re-Planning)
          </p>
          <p className="text-sm leading-relaxed text-navy">
            {replanEvent?.summary ??
              'Agen mengubah rencana eksekusi secara adaptif setelah menemukan ketidaksesuaian kuota atau mutasi pembayaran.'}
          </p>
        </aside>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="rounded-[12px] border border-maroon bg-danger-tint p-4 text-sm text-maroon space-y-3"
        >
          <p className="flex items-start gap-2 leading-relaxed">
            <AlertTriangle
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <span>{errorMessage}</span>
          </p>
          <button
            type="button"
            onClick={handleReloadTrace}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-[12px] bg-maroon px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-maroon-dark"
          >
            <RefreshCw className="size-3.5" aria-hidden="true" />
            Muat Ulang Jejak
          </button>
        </div>
      )}

      {events.length === 0 ? (
        <div
          role="status"
          className="flex flex-1 flex-col items-center justify-center rounded-[16px] border border-navy/12 bg-canvas px-6 py-12 text-center space-y-2"
        >
          <p className="text-sm font-semibold text-navy">
            Belum ada siklus agen yang berjalan
          </p>
          <p className="max-w-[42ch] text-sm leading-relaxed text-navy-muted">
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
