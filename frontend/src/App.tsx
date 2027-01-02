import { Component, Suspense, lazy, useEffect, type ReactNode } from 'react'
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from 'react-router-dom'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import { LandingPage } from '@/features/landing/LandingPage'
import { registerUnauthorizedHandler } from '@/lib/http'

const AppLaunchSplash = lazy(() =>
  import('@/components/AppLaunchSplash').then((m) => ({
    default: m.AppLaunchSplash,
  })),
)
const NotFoundPage = lazy(() =>
  import('@/components/NotFoundPage').then((m) => ({
    default: m.NotFoundPage,
  })),
)
const ApprovalsPage = lazy(() =>
  import('@/features/approvals/ApprovalsPage').then((m) => ({
    default: m.ApprovalsPage,
  })),
)
const LoginPage = lazy(() =>
  import('@/features/auth/LoginPage').then((m) => ({ default: m.LoginPage })),
)
const DashboardPage = lazy(() =>
  import('@/features/dashboard/DashboardPage').then((m) => ({
    default: m.DashboardPage,
  })),
)
const AppShell = lazy(() =>
  import('@/features/dashboard/layout/AppShell').then((m) => ({
    default: m.AppShell,
  })),
)
const TermsPage = lazy(() =>
  import('@/features/legal/TermsPage').then((m) => ({ default: m.TermsPage })),
)
const OnboardingPage = lazy(() =>
  import('@/features/onboarding/OnboardingPage').then((m) => ({
    default: m.OnboardingPage,
  })),
)
const OrdersPage = lazy(() =>
  import('@/features/orders/OrdersPage').then((m) => ({
    default: m.OrdersPage,
  })),
)
const PreviewPage = lazy(() =>
  import('@/features/preview/PreviewPage').then((m) => ({
    default: m.PreviewPage,
  })),
)
const ProfilePage = lazy(() =>
  import('@/features/profile/ProfilePage').then((m) => ({
    default: m.ProfilePage,
  })),
)
const ReportsPage = lazy(() =>
  import('@/features/reports/ReportsPage').then((m) => ({
    default: m.ReportsPage,
  })),
)
const StockBankPage = lazy(() =>
  import('@/features/stock-bank/StockBankPage').then((m) => ({
    default: m.StockBankPage,
  })),
)

class AppErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false }

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true }
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="flex min-h-dvh items-center justify-center bg-canvas px-4 text-ink">
          <div
            role="alert"
            className="max-w-md space-y-4 rounded-[20px] border border-hairline bg-surface p-6 text-center"
          >
            <h1 className="font-display text-lg font-bold text-ink">
              Terjadi Gangguan Tampilan
            </h1>
            <p className="text-sm leading-relaxed text-ink-muted">
              Halaman gagal dimuat karena kendala peramban atau penyimpanan lokal.
              Muat ulang halaman untuk melanjutkan.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex min-h-11 items-center justify-center rounded-full bg-ink px-5 text-sm font-semibold text-white"
            >
              Muat Ulang Halaman
            </button>
          </div>
        </main>
      )
    }
    return this.props.children
  }
}

function RouteFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-dvh items-center justify-center bg-canvas px-4 text-sm font-medium text-ink-muted"
    >
      Memuat halaman...
    </div>
  )
}

function AppRoutes() {
  const navigate = useNavigate()
  const { pathname, search } = useLocation()
  const showLaunchSplash =
    pathname !== '/preview' && new URLSearchParams(search).get('launch') === '1'

  useEffect(() => {
    registerUnauthorizedHandler(() => {
      navigate('/login', { replace: true, state: { sessionExpired: true } })
    })
  }, [navigate])

  return (
    <>
      {showLaunchSplash && (
        <Suspense fallback={null}>
          <AppLaunchSplash />
        </Suspense>
      )}
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<LoginPage />} />
          <Route path="/daftar" element={<Navigate to="/register" replace />} />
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
      </Suspense>
    </>
  )
}

function App() {
  return (
    <AppErrorBoundary>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AppErrorBoundary>
  )
}

export default App
