import { useEffect } from 'react'
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useNavigate,
} from 'react-router-dom'
import { AppLaunchSplash } from '@/components/AppLaunchSplash'
import { NotFoundPage } from '@/components/NotFoundPage'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import { ApprovalsPage } from '@/features/approvals/ApprovalsPage'
import { LoginPage } from '@/features/auth/LoginPage'
import { DashboardPage } from '@/features/dashboard/DashboardPage'
import { AppShell } from '@/features/dashboard/layout/AppShell'
import { LandingPage } from '@/features/landing/LandingPage'
import { TermsPage } from '@/features/legal/TermsPage'
import { OnboardingPage } from '@/features/onboarding/OnboardingPage'
import { OrdersPage } from '@/features/orders/OrdersPage'
import { PreviewPage } from '@/features/preview/PreviewPage'
import { ProfilePage } from '@/features/profile/ProfilePage'
import { ReportsPage } from '@/features/reports/ReportsPage'
import { StockBankPage } from '@/features/stock-bank/StockBankPage'
import { registerUnauthorizedHandler } from '@/lib/http'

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
      <Route path="/syarat-ketentuan" element={<TermsPage />} />
      <Route path="/preview" element={<PreviewPage />} />

      <Route element={<ProtectedRoute />}>
        <Route path="/onboarding" element={<OnboardingPage />} />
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
    <BrowserRouter>
      <AppLaunchSplash />
      <AppRoutes />
    </BrowserRouter>
  )
}

export default App
