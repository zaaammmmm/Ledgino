import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ApiError } from '@/lib/http'
import { mergeTraceEvents, streamAgentTrace } from '@/lib/sse'
import type { AgentTraceEvent, RunStatus } from '@/types/api'

export type StreamConnectionState =
  | 'idle'
  | 'connecting'
  | 'live'
  | 'reconnecting'
  | 'closed'
  | 'error'

export interface UseAgentTraceStreamOptions {
  runId: string | null
  runStatus: RunStatus | null
  initialEvents?: AgentTraceEvent[]
  initialReplanTriggered?: boolean
  onRunFinished?: () => void
}

const MAX_AUTO_RETRIES = 3

export function isNonRetryableStreamError(err: unknown): boolean {
  return (
    err instanceof ApiError &&
    (err.status === 401 ||
      err.status === 403 ||
      err.status === 404 ||
      err.status === 429)
  )
}

function isTerminalEvent(event: AgentTraceEvent): boolean {
  return event.event_type === 'RUN_FINISHED' || event.event_type === 'RUN_FAILED'
}

export function useAgentTraceStream({
  runId,
  runStatus,
  initialEvents = [],
  initialReplanTriggered = false,
  onRunFinished,
}: UseAgentTraceStreamOptions) {
  const [streamState, setStreamState] = useState<{
    runId: string | null
    events: AgentTraceEvent[]
    lastId: string | null
    status: StreamConnectionState
    error: string | null
  }>({
    runId,
    events: [],
    lastId: null,
    status: runId && runStatus === 'RUNNING' ? 'connecting' : 'idle',
    error: null,
  })
  const [reconnectAttempt, setReconnectAttempt] = useState(0)

  const streamedEvents = useMemo(
    () => (streamState.runId === runId ? streamState.events : []),
    [streamState.runId, streamState.events, runId],
  )
  const streamedLastId = streamState.runId === runId ? streamState.lastId : null
  const streamStatus: StreamConnectionState =
    streamState.runId === runId
      ? streamState.status
      : runId && runStatus === 'RUNNING'
        ? 'connecting'
        : 'idle'
  const errorMessage = streamState.runId === runId ? streamState.error : null

  const events = useMemo(
    () => mergeTraceEvents(initialEvents, streamedEvents),
    [initialEvents, streamedEvents],
  )

  const lastEventId = useMemo(() => {
    if (streamedLastId) return streamedLastId
    const last = events.at(-1)
    return last ? String(last.seq) : null
  }, [events, streamedLastId])

  const replanTriggered = useMemo(
    () =>
      initialReplanTriggered ||
      events.some((ev) => ev.event_type === 'REPLAN'),
    [initialReplanTriggered, events],
  )

  const lastEventIdRef = useRef<string | null>(lastEventId)
  const onRunFinishedRef = useRef(onRunFinished)
  useEffect(() => {
    lastEventIdRef.current = lastEventId
  }, [lastEventId])
  useEffect(() => {
    onRunFinishedRef.current = onRunFinished
  }, [onRunFinished])

  const shouldStream = Boolean(runId && runStatus === 'RUNNING')

  useEffect(() => {
    if (!shouldStream || !runId) return

    const controller = new AbortController()
    let retryCount = 0
    let retryTimer: number | null = null
    let finished = false
    const activeRunId = runId

    async function openStream() {
      if (controller.signal.aborted || finished) return

      try {
        await streamAgentTrace({
          runId: activeRunId,
          lastEventId: lastEventIdRef.current,
          signal: controller.signal,
          onOpen: () => {
            setStreamState((prev) => ({
              runId: activeRunId,
              events: prev.runId === activeRunId ? prev.events : [],
              lastId: prev.runId === activeRunId ? prev.lastId : null,
              status: 'live',
              error: null,
            }))
          },
          onEvent: (event, eventId) => {
            retryCount = 0
            if (eventId) {
              lastEventIdRef.current = eventId
            }
            const terminal = isTerminalEvent(event)
            setStreamState((prev) => {
              const baseEvents = prev.runId === activeRunId ? prev.events : []
              const baseLastId = prev.runId === activeRunId ? prev.lastId : null
              return {
                runId: activeRunId,
                events: mergeTraceEvents(baseEvents, [event]),
                lastId: eventId ?? baseLastId,
                status: terminal ? 'closed' : 'live',
                error: null,
              }
            })
            if (terminal) {
              finished = true
              onRunFinishedRef.current?.()
            }
          },
        })

        if (!controller.signal.aborted && !finished) {
          if (retryCount < MAX_AUTO_RETRIES) {
            retryCount += 1
            setStreamState((prev) => ({
              runId: activeRunId,
              events: prev.runId === activeRunId ? prev.events : [],
              lastId: prev.runId === activeRunId ? prev.lastId : null,
              status: 'reconnecting',
              error: null,
            }))
            retryTimer = window.setTimeout(openStream, retryCount * 1000)
          } else {
            setStreamState((prev) => ({
              runId: activeRunId,
              events: prev.runId === activeRunId ? prev.events : [],
              lastId: prev.runId === activeRunId ? prev.lastId : null,
              status: 'error',
              error:
                'Koneksi streaming jejak agen terputus sebelum siklus selesai. Tekan Muat Ulang Jejak untuk mengambil riwayat terbaru dari server.',
            }))
          }
        }
      } catch (err) {
        if (controller.signal.aborted) return
        if (!isNonRetryableStreamError(err) && retryCount < MAX_AUTO_RETRIES) {
          retryCount += 1
          setStreamState((prev) => ({
            runId: activeRunId,
            events: prev.runId === activeRunId ? prev.events : [],
            lastId: prev.runId === activeRunId ? prev.lastId : null,
            status: 'reconnecting',
            error: null,
          }))
          retryTimer = window.setTimeout(openStream, retryCount * 1000)
          return
        }
        setStreamState((prev) => ({
          runId: activeRunId,
          events: prev.runId === activeRunId ? prev.events : [],
          lastId: prev.runId === activeRunId ? prev.lastId : null,
          status: 'error',
          error:
            err instanceof Error
              ? `Koneksi streaming jejak agen terputus (${err.message}). Tekan Muat Ulang Jejak untuk melanjutkan dari Last-Event-ID terakhir.`
              : 'Koneksi streaming jejak agen terputus sebelum siklus selesai. Tekan Muat Ulang Jejak untuk mengambil riwayat terbaru dari server.',
        }))
      }
    }

    void openStream()

    return () => {
      controller.abort()
      if (retryTimer !== null) window.clearTimeout(retryTimer)
    }
  }, [runId, shouldStream, reconnectAttempt])

  const reconnect = useCallback(() => {
    setStreamState((prev) => ({
      runId,
      events: prev.runId === runId ? prev.events : [],
      lastId: prev.runId === runId ? prev.lastId : null,
      status: 'connecting',
      error: null,
    }))
    setReconnectAttempt((n) => n + 1)
  }, [runId])

  const connectionState: StreamConnectionState = shouldStream
    ? streamStatus
    : runId
      ? 'closed'
      : 'idle'

  return {
    events,
    lastEventId,
    replanTriggered,
    connectionState,
    errorMessage,
    reconnect,
  }
}
