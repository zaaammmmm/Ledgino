import type { ApiErrorCode, ApiErrorEnvelope } from '../types/api'
import {
  clearToken,
  getJudgeCode,
  getToken,
  isAuthGuardBypassed,
} from './auth'

const API_BASE_URL = (
  (import.meta.env.VITE_API_BASE_URL as string | undefined) ??
  'http://localhost:8080'
).replace(/\/+$/, '')

export class ApiError extends Error {
  readonly status: number
  readonly code: ApiErrorCode

  constructor(status: number, code: ApiErrorCode, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

type UnauthorizedHandler = () => void
let onUnauthorized: UnauthorizedHandler | null = null

export function registerUnauthorizedHandler(handler: UnauthorizedHandler): void {
  onUnauthorized = handler
}

export function notifyUnauthorized(): void {
  clearToken()
  if (!isAuthGuardBypassed()) {
    onUnauthorized?.()
  }
}

export async function apiFetch<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const headers = new Headers(init.headers)
  const token = getToken()
  const judgeCode = getJudgeCode()

  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`)
  }
  if (judgeCode && !headers.has('X-Judge-Code')) {
    headers.set('X-Judge-Code', judgeCode)
  }
  if (init.body && !(init.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers,
  })

  if (
    res.status === 401 &&
    path !== '/api/auth/login' &&
    path !== '/api/auth/register'
  ) {
    notifyUnauthorized()
  }

  if (!res.ok) {
    let code: ApiErrorCode =
      res.status === 401
        ? 'UNAUTHORIZED'
        : res.status === 429
          ? 'RATE_LIMITED'
          : 'INTERNAL'
    let message =
      res.status === 429
        ? 'Terlalu banyak permintaan. Coba lagi nanti atau gunakan Kode Akses Juri.'
        : `Permintaan gagal (${res.status}).`

    try {
      const data = (await res.json()) as Partial<ApiErrorEnvelope>
      if (data.error?.code) code = data.error.code
      if (data.error?.message) message = data.error.message
    } catch {
      // Abaikan body non-JSON dan gunakan pesan default.
    }

    throw new ApiError(res.status, code, message)
  }

  if (res.status === 204) {
    return undefined as T
  }

  return (await res.json()) as T
}

export function buildSseUrl(path: string): string {
  const url = new URL(`${API_BASE_URL}${path}`)
  const token = getToken()
  if (token) {
    url.searchParams.set('token', token)
  }
  return url.toString()
}

export async function apiFetchBlob(
  path: string,
  init: RequestInit = {},
): Promise<{ blob: Blob; filename: string | null }> {
  const headers = new Headers(init.headers)
  const token = getToken()
  const judgeCode = getJudgeCode()

  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`)
  }
  if (judgeCode && !headers.has('X-Judge-Code')) {
    headers.set('X-Judge-Code', judgeCode)
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers,
  })

  if (res.status === 401) {
    notifyUnauthorized()
  }

  if (!res.ok) {
    let code: ApiErrorCode =
      res.status === 401
        ? 'UNAUTHORIZED'
        : res.status === 404
          ? 'NOT_FOUND'
          : res.status === 429
            ? 'RATE_LIMITED'
            : 'INTERNAL'
    let message = `Gagal mengunduh berkas (HTTP ${res.status}).`

    try {
      const data = (await res.json()) as Partial<ApiErrorEnvelope>
      if (data.error?.code) code = data.error.code
      if (data.error?.message) message = data.error.message
    } catch {
      // Abaikan body non-JSON dan pakai pesan default.
    }

    throw new ApiError(res.status, code, message)
  }

  const disposition = res.headers.get('Content-Disposition') ?? ''
  const match = /filename="?([^";]+)"?/i.exec(disposition)
  return {
    blob: await res.blob(),
    filename: match?.[1] ?? null,
  }
}
