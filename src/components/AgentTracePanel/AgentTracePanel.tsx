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
    pillClass: 'border border-neutral-border bg-neutral-bg text-neutral',
  },
  connecting: {
    label: 'MENYAMBUNG',
    pillClass: 'border border-info-border bg-info-bg text-info',
  },
  live: {
    label: 'LIVE SSE',
    pillClass: 'border border-safe-border bg-safe-bg text-safe',
  },
  reconnecting: {
    label: 'SAMBUNG ULANG',
    pillClass: 'border border-wait-border bg-wait-bg text-wait',
  },
  closed: {
    label: 'SELESAI',
    pillClass: 'bg-ink text-white',
  },
  error: {
    label: 'TERPUTUS',
    pillClass: 'bg-risk text-white',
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
      className="flex min-h-0 flex-col rounded-[14px] border border-hairline bg-surface p-5 space-y-4"
    >
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline pb-3">
        <div className="min-w-0">
          <h3
            id="panel-trace-heading"
            className="text-base font-semibold text-ink"
          >
            Jejak Penalaran &amp; Tool Agen (Live SSE)
          </h3>
          {lastEventId && (
            <p className="font-mono text-xs tabular-nums text-ink-muted">
              Last-Event-ID: #{lastEventId}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-[6px] px-2.5 py-1 font-mono text-xs font-semibold ${badge.pillClass}`}
          >
            {badge.label}
          </span>
          {run && (
            <button
              type="button"
              onClick={handleReloadTrace}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-[10px] border border-input-border bg-canvas px-3.5 py-2 text-xs font-semibold text-ink transition-colors hover:bg-subtle"
            >
              <RefreshCw className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
              Muat Ulang Jejak
            </button>
          )}
        </div>
      </header>

      <div aria-live="polite" className="text-xs font-medium text-ink-muted">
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
          className="rounded-[10px] border border-info-border bg-info-bg p-4 text-info space-y-1.5"
        >
          <p className="inline-flex items-center gap-2 text-sm font-semibold">
            <RefreshCw className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            Perubahan Rencana Adaptif (Adaptive Re-Planning)
          </p>
          <p className="text-sm leading-relaxed text-ink">
            {replanEvent?.summary ??
              'Agen mengubah rencana eksekusi secara adaptif setelah menemukan ketidaksesuaian kuota atau mutasi pembayaran.'}
          </p>
        </aside>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="rounded-[10px] border border-risk-border bg-risk-bg p-4 text-sm text-risk space-y-3"
        >
          <p className="flex items-start gap-2 leading-relaxed">
            <AlertTriangle
              className="mt-0.5 size-4 shrink-0"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span>{errorMessage}</span>
          </p>
          <button
            type="button"
            onClick={handleReloadTrace}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-[10px] bg-risk px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-risk-hover"
          >
            <RefreshCw className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
            Muat Ulang Jejak
          </button>
        </div>
      )}

      {events.length === 0 ? (
        <div
          role="status"
          className="flex flex-1 flex-col items-center justify-center rounded-[10px] border border-hairline bg-canvas px-6 py-10 text-center space-y-1.5"
        >
          <p className="text-sm font-semibold text-ink">
            Belum ada siklus agen yang berjalan
          </p>
          <p className="max-w-[44ch] text-sm leading-relaxed text-ink-muted">
            Tekan Cek Pesanan &amp; Bukti Transfer di atas untuk memantau
            langkah penalaran agen secara langsung.
          </p>
        </div>
      ) : (
        <ol className="max-h-[56dvh] space-y-2.5 overflow-y-auto overscroll-contain pr-1 [scrollbar-gutter:stable]">
          {events.map((event) => (
            <TraceEventRow key={event.seq} event={event} />
          ))}
        </ol>
      )}
    </section>
  )
}
