import { useEffect } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { getToken, isAuthenticated, isAuthGuardBypassed } from '../lib/auth'
import { apiFetch } from '../lib/http'
import type { SessionResponse } from '../types/api'

let verifiedToken: string | null = null

export function ProtectedRoute() {
  const location = useLocation()
  const bypassed = isAuthGuardBypassed()
  const token = getToken()

  useEffect(() => {
    if (!token) {
      verifiedToken = null
      return
    }
    if (bypassed || verifiedToken === token) return

    let cancelled = false
    apiFetch<SessionResponse>('/api/auth/session')
      .then(() => {
        if (!cancelled) verifiedToken = token
      })
      .catch(() => {
        // 401 is handled centrally by apiFetch -> notifyUnauthorized().
      })

    return () => {
      cancelled = true
    }
  }, [bypassed, token])

  if (!bypassed && !isAuthenticated()) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  return <Outlet />
}
