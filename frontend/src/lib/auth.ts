import type { LogoutResponse } from '../types/api'
import { apiFetch } from './http'
import { clearOnboardingPending, clearUmkmProfile } from './umkmProfile'

const TOKEN_KEY = 'ledgino_token'
const EXPIRES_KEY = 'ledgino_token_expires_at'
const JUDGE_CODE_KEY = 'ledgino_judge_code'
const IS_DEMO_SESSION_KEY = 'ledgino_is_demo_session'
const ACCOUNT_CREATED_KEY = 'ledgino_account_created'
const UMKM_PROFILE_KEY = 'ledgino_umkm_profile_v1'
const DEMO_OWNER_EMAIL =
  (import.meta.env.VITE_DEMO_OWNER_EMAIL as string | undefined) ||
  'demo-juri@ledgino'

export type ViewerAuthState = 'authenticated' | 'returning' | 'visitor'

function safeSessionGet(key: string): string | null {
  try {
    return sessionStorage.getItem(key)
  } catch {
    return null
  }
}

function safeSessionSet(key: string, value: string): void {
  try {
    sessionStorage.setItem(key, value)
  } catch {
    // Ignore restricted storage or quota errors
  }
}

function safeSessionRemove(key: string): void {
  try {
    sessionStorage.removeItem(key)
  } catch {
    // Ignore restricted storage errors
  }
}

export function getToken(): string | null {
  const token = safeSessionGet(TOKEN_KEY)
  if (!token) return null

  const expiresAt = safeSessionGet(EXPIRES_KEY)
  if (expiresAt && Date.parse(expiresAt) <= Date.now()) {
    clearToken()
    return null
  }
  return token
}

export function setToken(token: string, expiresAt?: string): void {
  safeSessionSet(TOKEN_KEY, token)
  if (expiresAt) {
    safeSessionSet(EXPIRES_KEY, expiresAt)
  } else {
    safeSessionRemove(EXPIRES_KEY)
  }
}

export function clearToken(): void {
  safeSessionRemove(TOKEN_KEY)
  safeSessionRemove(EXPIRES_KEY)
  safeSessionRemove(IS_DEMO_SESSION_KEY)
}

export function setSessionAccountMode(isDemo: boolean): void {
  safeSessionSet(IS_DEMO_SESSION_KEY, isDemo ? 'true' : 'false')
}

export function isDemoSession(): boolean {
  const flag = safeSessionGet(IS_DEMO_SESSION_KEY)
  if (flag === 'true') return true
  if (flag === 'false') return false
  // Unauthenticated preview bypass (no token) defaults to demo mode; authenticated sessions default to non-demo unless marked.
  return !isAuthenticated()
}

export function isAuthenticated(): boolean {
  return getToken() !== null
}

export function markAccountCreated(): void {
  try {
    localStorage.setItem(ACCOUNT_CREATED_KEY, 'true')
  } catch {
    // Ignore storage quota errors
  }
}

export function hasCreatedAccount(): boolean {
  try {
    return (
      localStorage.getItem(ACCOUNT_CREATED_KEY) === 'true' ||
      localStorage.getItem(UMKM_PROFILE_KEY) !== null
    )
  } catch {
    return false
  }
}

export function getViewerAuthState(): ViewerAuthState {
  if (isAuthenticated()) return 'authenticated'
  if (hasCreatedAccount()) return 'returning'
  return 'visitor'
}

export function computeAuthGuardBypassed(
  isDev: boolean,
  guardFlag: string | undefined,
): boolean {
  return isDev && guardFlag !== 'true'
}

export function isAuthGuardBypassed(): boolean {
  return computeAuthGuardBypassed(
    import.meta.env.DEV,
    import.meta.env.VITE_ENABLE_AUTH_GUARD as string | undefined,
  )
}

export function getJudgeCode(): string | null {
  return safeSessionGet(JUDGE_CODE_KEY)
}

export function setJudgeCode(code: string): void {
  const trimmed = code.trim()
  if (trimmed) {
    safeSessionSet(JUDGE_CODE_KEY, trimmed)
  } else {
    safeSessionRemove(JUDGE_CODE_KEY)
  }
}

export function clearJudgeCode(): void {
  safeSessionRemove(JUDGE_CODE_KEY)
}

export function sanitizeRedirectPath(fromPath?: string): string {
  if (
    typeof fromPath === 'string' &&
    fromPath.startsWith('/') &&
    !fromPath.startsWith('//')
  ) {
    const cleanPath = fromPath.split(/[?#]/)[0]
    if (
      cleanPath !== '/login' &&
      cleanPath !== '/register' &&
      cleanPath !== '/daftar'
    ) {
      return fromPath
    }
  }
  return '/dashboard'
}

export async function logoutSession(): Promise<void> {
  if (isAuthenticated()) {
    await apiFetch<LogoutResponse>('/api/auth/logout', {
      method: 'POST',
    }).catch(() => undefined)
  }
  clearToken()
  clearJudgeCode()
  clearOnboardingPending()
  clearUmkmProfile()
}

export function getSessionEmail(): string | null {
  const token = getToken()
  if (!token) return null
  if (token === 'offline-demo-session') return DEMO_OWNER_EMAIL
  if (token === 'local-owner-session') return null

  const dotIdx = token.indexOf('.')
  if (dotIdx <= 0) return null

  try {
    const b64 = token.slice(0, dotIdx).replace(/-/g, '+').replace(/_/g, '/')
    const padded = b64.padEnd(Math.ceil(b64.length / 4) * 4, '=')
    const parsed = JSON.parse(atob(padded)) as { email?: unknown }
    return typeof parsed.email === 'string' ? parsed.email : null
  } catch {
    return null
  }
}

export function isJurySession(): boolean {
  if (getJudgeCode()) return true
  const demoFlag = safeSessionGet(IS_DEMO_SESSION_KEY)
  if (demoFlag === 'true') return true
  if (demoFlag === 'false') return false
  const token = getToken()
  if (token === 'offline-demo-session') return true
  if (token === 'local-owner-session') return false
  const email = getSessionEmail()
  if (!email) return false
  return email.trim().toLowerCase() === DEMO_OWNER_EMAIL.trim().toLowerCase()
}
