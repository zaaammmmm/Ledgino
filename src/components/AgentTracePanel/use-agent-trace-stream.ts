import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { mergeTraceEvents, streamAgentTrace } from '../../lib/sse'
import type { AgentTraceEvent, RunStatus } from '../../types/api'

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
  const [streamedEvents, setStreamedEvents] = useState<AgentTraceEvent[]>([])
  const [streamedLastId, setStreamedLastId] = useState<string | null>(null)
  const [streamStatus, setStreamStatus] = useState<StreamConnectionState>(
    runId && runStatus === 'RUNNING' ? 'connecting' : 'idle',
  )
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [reconnectAttempt, setReconnectAttempt] = useState(0)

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

    async function openStream() {
      if (controller.signal.aborted || finished || !runId) return

      try {
        await streamAgentTrace({
          runId,
          lastEventId: lastEventIdRef.current,
          signal: controller.signal,
          onOpen: () => {
            retryCount = 0
            setErrorMessage(null)
            setStreamStatus('live')
          },
          onEvent: (event, eventId) => {
            if (eventId) {
              lastEventIdRef.current = eventId
              setStreamedLastId(eventId)
            }
            setStreamedEvents((prev) => mergeTraceEvents(prev, [event]))
            if (isTerminalEvent(event)) {
              finished = true
              setStreamStatus('closed')
              onRunFinishedRef.current?.()
            }
          },
        })

        if (!controller.signal.aborted && !finished) {
          if (retryCount < MAX_AUTO_RETRIES) {
            retryCount += 1
            setStreamStatus('reconnecting')
            retryTimer = window.setTimeout(openStream, retryCount * 1000)
          } else {
            setStreamStatus('error')
            setErrorMessage(
              'Koneksi streaming jejak agen terputus sebelum siklus selesai. Tekan Muat Ulang Jejak untuk mengambil riwayat terbaru dari server.',
            )
          }
        }
      } catch (err) {
        if (controller.signal.aborted) return
        if (retryCount < MAX_AUTO_RETRIES) {
          retryCount += 1
          setStreamStatus('reconnecting')
          retryTimer = window.setTimeout(openStream, retryCount * 1000)
          return
        }
        setStreamStatus('error')
        setErrorMessage(
          err instanceof Error
            ? `Koneksi streaming jejak agen terputus (${err.message}). Tekan Muat Ulang Jejak untuk melanjutkan dari Last-Event-ID terakhir.`
            : 'Koneksi streaming jejak agen terputus sebelum siklus selesai. Tekan Muat Ulang Jejak untuk mengambil riwayat terbaru dari server.',
        )
      }
    }

    void openStream()

    return () => {
      controller.abort()
      if (retryTimer !== null) window.clearTimeout(retryTimer)
    }
  }, [runId, shouldStream, reconnectAttempt])

  const reconnect = useCallback(() => {
    setErrorMessage(null)
    setStreamStatus('connecting')
    setReconnectAttempt((n) => n + 1)
  }, [])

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
