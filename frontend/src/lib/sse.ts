import type { AgentTraceEvent } from '../types/api'
import { getJudgeCode, getToken } from './auth'
import { ApiError, notifyUnauthorized } from './http'

const API_BASE_URL = (
  (import.meta.env.VITE_API_BASE_URL as string | undefined) ??
  'http://localhost:8080'
).replace(/\/+$/, '')

export interface RawSseFrame {
  id: string | null
  event: string | null
  data: string
}

/**
 * Splits a buffered SSE stream string into complete frames and the trailing remainder.
 * Handles both LF and CRLF line endings and ignores comment lines (e.g. `:keep-alive`).
 */
export function extractSseFrames(buffer: string): {
  frames: RawSseFrame[]
  remainder: string
} {
  const normalized = buffer.replace(/\r\n/g, '\n')
  const parts = normalized.split('\n\n')
  const remainder = parts.pop() ?? ''
  const frames: RawSseFrame[] = []

  for (const block of parts) {
    if (!block.trim()) continue
    let id: string | null = null
    let event: string | null = null
    const dataLines: string[] = []

    for (const line of block.split('\n')) {
      if (!line || line.startsWith(':')) continue
      const colonIdx = line.indexOf(':')
      const field = colonIdx === -1 ? line : line.slice(0, colonIdx)
      let value = colonIdx === -1 ? '' : line.slice(colonIdx + 1)
      if (value.startsWith(' ')) value = value.slice(1)

      if (field === 'id') id = value
      else if (field === 'event') event = value
      else if (field === 'data') dataLines.push(value)
    }

    if (dataLines.length > 0) {
      frames.push({ id, event, data: dataLines.join('\n') })
    }
  }

  return { frames, remainder }
}

/**
 * Merges incoming trace events chronologically by `seq`, deduplicating replayed IDs.
 */
export function mergeTraceEvents(
  existing: AgentTraceEvent[],
  incoming: AgentTraceEvent[],
): AgentTraceEvent[] {
  if (incoming.length === 0) return existing
  const bySeq = new Map<number, AgentTraceEvent>()
  for (const item of existing) bySeq.set(item.seq, item)
  for (const item of incoming) bySeq.set(item.seq, item)
  return Array.from(bySeq.values()).sort((a, b) => a.seq - b.seq)
}

export interface StreamAgentTraceOptions {
  runId: string
  lastEventId?: string | null
  signal: AbortSignal
  onOpen?: () => void
  onEvent: (event: AgentTraceEvent, eventId: string | null) => void
  onUnauthorized?: () => void
}

/**
 * Connects to `GET /api/agent/runs/:id/stream` using fetch streaming so we can
 * send `Authorization: Bearer`, `X-Judge-Code`, and explicit `Last-Event-ID`.
 */
export async function streamAgentTrace(
  options: StreamAgentTraceOptions,
): Promise<void> {
  const { runId, lastEventId, signal, onOpen, onEvent, onUnauthorized } = options
  const headers = new Headers({ Accept: 'text/event-stream' })
  const token = getToken()
  const judgeCode = getJudgeCode()

  if (token) headers.set('Authorization', `Bearer ${token}`)
  if (judgeCode) headers.set('X-Judge-Code', judgeCode)
  if (lastEventId) headers.set('Last-Event-ID', lastEventId)

  const url = `${API_BASE_URL}/api/agent/runs/${encodeURIComponent(runId)}/stream`
  const res = await fetch(url, { method: 'GET', headers, signal })

  if (res.status === 401) {
    notifyUnauthorized()
    onUnauthorized?.()
    throw new ApiError(
      401,
      'UNAUTHORIZED',
      'Sesi akun demo telah berakhir. Silakan masuk kembali.',
    )
  }

  if (!res.ok) {
    const code =
      res.status === 404
        ? 'NOT_FOUND'
        : res.status === 429
          ? 'RATE_LIMITED'
          : 'INTERNAL'
    throw new ApiError(
      res.status,
      code,
      `Gagal membuka stream jejak agen (HTTP ${res.status}).`,
    )
  }

  if (!res.body) {
    throw new Error('Browser tidak mendukung ReadableStream untuk SSE.')
  }

  onOpen?.()

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  try {
    while (true) {
      const { value, done } = await reader.read()
      if (done) break

      buffer += decoder.decode(value, { stream: true })
      const { frames, remainder } = extractSseFrames(buffer)
      buffer = remainder

      for (const frame of frames) {
        try {
          const parsed = JSON.parse(frame.data) as AgentTraceEvent
          if (typeof parsed.seq === 'number' && typeof parsed.summary === 'string') {
            onEvent(parsed, frame.id ?? String(parsed.seq))
          }
        } catch {
          // Abaikan frame non-JSON agar stream tetap berjalan.
        }
      }
    }
  } finally {
    reader.releaseLock()
  }
}
