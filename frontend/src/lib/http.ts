import type { ApiErrorCode, ApiErrorEnvelope } from '../types/api'
import {
  clearToken,
  getJudgeCode,
  getToken,
  isAuthGuardBypassed,
} from './auth'

export function resolveApiBaseUrl(
  raw: string | undefined,
  isProd: boolean,
): string {
  const trimmed = raw?.trim()
  if (!trimmed) {
    if (isProd) {
      throw new Error('VITE_API_BASE_URL wajib dikonfigurasi pada build produksi.')
    }
    return 'http://localhost:8080'
  }
  return trimmed.replace(/\/+$/, '')
}

export const API_BASE_URL = resolveApiBaseUrl(
  import.meta.env.VITE_API_BASE_URL as string | undefined,
  import.meta.env.PROD,
)

export function sanitizeDownloadFilename(name: string): string {
  const cleaned = name
    .replace(/[\r\n\0]/g, '')
    .replace(/[/\\]+/g, '_')
    .replace(/\.{2,}/g, '_')
    .replace(/^[._]+/, '')
    .trim()
  return cleaned || 'download.pdf'
}

export function parseContentDispositionFilename(
  disposition: string,
): string | null {
  const extMatch = /filename\*\s*=\s*(?:UTF-8''|utf-8'')([^;\r\n]+)/i.exec(
    disposition,
  )
  if (extMatch?.[1]) {
    try {
      return sanitizeDownloadFilename(decodeURIComponent(extMatch[1].trim()))
    } catch {
      return sanitizeDownloadFilename(extMatch[1].trim())
    }
  }
  const plainMatch = /filename\s*=\s*"?([^";\r\n]+)"?/i.exec(disposition)
  if (plainMatch?.[1]) {
    return sanitizeDownloadFilename(plainMatch[1])
  }
  return null
}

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
    let message =
      res.status === 429
        ? 'Terlalu banyak permintaan. Coba lagi nanti atau gunakan Kode Akses Juri.'
        : `Gagal mengunduh berkas (HTTP ${res.status}).`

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
  return {
    blob: await res.blob(),
    filename: parseContentDispositionFilename(disposition),
  }
}
