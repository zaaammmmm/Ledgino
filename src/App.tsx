import { useEffect } from 'react'
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useNavigate,
} from 'react-router-dom'
import { TooltipProvider } from '@/components/ui/tooltip'
import { DevCommentOverlay } from './components/DevCommentOverlay'
import { AppShell } from './components/Layout/AppShell'
import { ProtectedRoute } from './components/ProtectedRoute'
import { registerUnauthorizedHandler } from './lib/http'
import { ApprovalsPage } from './pages/ApprovalsPage'
import { DashboardPage } from './pages/DashboardPage'
import { LandingPage } from './pages/LandingPage'
import { LoginPage } from './pages/LoginPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { OrdersPage } from './pages/OrdersPage'
import { PreviewPage } from './pages/PreviewPage'
import { ProfilePage } from './pages/ProfilePage'
import { ReportsPage } from './pages/ReportsPage'
import { StockBankPage } from './pages/StockBankPage'

function AppRoutes() {
  const navigate = useNavigate()

  useEffect(() => {
    registerUnauthorizedHandler(() => {
      navigate('/login', { replace: true, state: { sessionExpired: true } })
    })
  }, [navigate])

  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/preview" element={<PreviewPage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<AppShell />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/pesanan" element={<OrdersPage />} />
          <Route path="/persetujuan" element={<ApprovalsPage />} />
          <Route path="/stok" element={<StockBankPage />} />
          <Route path="/laporan" element={<ReportsPage />} />
          <Route path="/profil" element={<ProfilePage />} />
        </Route>
      </Route>

      <Route path="/workspace" element={<Navigate to="/dashboard" replace />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}

function App() {
  return (
    <TooltipProvider>
      <BrowserRouter>
        <AppRoutes />
        {import.meta.env.DEV && <DevCommentOverlay />}
      </BrowserRouter>
    </TooltipProvider>
  )
}

export default App
