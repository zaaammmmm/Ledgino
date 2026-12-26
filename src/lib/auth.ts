const TOKEN_KEY = 'ledgino_token'
const EXPIRES_KEY = 'ledgino_token_expires_at'
const JUDGE_CODE_KEY = 'ledgino_judge_code'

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
}

export function isAuthenticated(): boolean {
  return getToken() !== null
}

// ponytail: dev-only auth guard bypass for UI debugging; auto-disabled in production builds (set VITE_ENABLE_AUTH_GUARD=true to test guard in dev)
export function isAuthGuardBypassed(): boolean {
  return (
    import.meta.env.DEV &&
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
