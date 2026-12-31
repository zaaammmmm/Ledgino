const TOKEN_KEY = 'ledgino_token'
const EXPIRES_KEY = 'ledgino_token_expires_at'
const JUDGE_CODE_KEY = 'ledgino_judge_code'
const IS_DEMO_SESSION_KEY = 'ledgino_is_demo_session'
const ACCOUNT_CREATED_KEY = 'ledgino_account_created'
const UMKM_PROFILE_KEY = 'ledgino_umkm_profile_v1'

export type ViewerAuthState = 'authenticated' | 'returning' | 'visitor'

export function getToken(): string | null {
  const token = sessionStorage.getItem(TOKEN_KEY)
  if (!token) return null

  const expiresAt = sessionStorage.getItem(EXPIRES_KEY)
  if (expiresAt && Date.parse(expiresAt) <= Date.now()) {
    clearToken()
    return null
  }
  return token
}

export function setToken(token: string, expiresAt?: string): void {
  sessionStorage.setItem(TOKEN_KEY, token)
  if (expiresAt) {
    sessionStorage.setItem(EXPIRES_KEY, expiresAt)
  } else {
    sessionStorage.removeItem(EXPIRES_KEY)
  }
}

export function clearToken(): void {
  sessionStorage.removeItem(TOKEN_KEY)
  sessionStorage.removeItem(EXPIRES_KEY)
  sessionStorage.removeItem(IS_DEMO_SESSION_KEY)
}

export function setSessionAccountMode(isDemo: boolean): void {
  sessionStorage.setItem(IS_DEMO_SESSION_KEY, isDemo ? 'true' : 'false')
}

export function isDemoSession(): boolean {
  const flag = sessionStorage.getItem(IS_DEMO_SESSION_KEY)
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

// ponytail: temporary auth guard bypass for dashboard preview without backend; restore `import.meta.env.DEV &&` or set VITE_ENABLE_AUTH_GUARD=true before production release
export function isAuthGuardBypassed(): boolean {
  return (
    (import.meta.env.VITE_ENABLE_AUTH_GUARD as string | undefined) !== 'true'
  )
}

export function getJudgeCode(): string | null {
  return sessionStorage.getItem(JUDGE_CODE_KEY)
}

export function setJudgeCode(code: string): void {
  const trimmed = code.trim()
  if (trimmed) {
    sessionStorage.setItem(JUDGE_CODE_KEY, trimmed)
  } else {
    sessionStorage.removeItem(JUDGE_CODE_KEY)
  }
}

export function clearJudgeCode(): void {
  sessionStorage.removeItem(JUDGE_CODE_KEY)
}
