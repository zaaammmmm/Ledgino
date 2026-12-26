import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { isAuthenticated, isAuthGuardBypassed } from '../lib/auth'

export function ProtectedRoute() {
  const location = useLocation()

  if (!isAuthGuardBypassed() && !isAuthenticated()) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  return <Outlet />
}
