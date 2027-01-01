import { useCallback, useEffect, useState } from 'react'
import { AlertTriangle, HelpCircle, RefreshCw } from 'lucide-react'
import { Link, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { ONBOARDING_STORAGE_KEY } from '@/data/dashboard/onboardingTourSteps'
import { WorkspaceProvider } from '@/context/WorkspaceContext'
import { useWorkspace } from '@/hooks/useWorkspace'
import { usePullToRefresh } from '@/hooks/dashboard/usePullToRefresh'
import { isAuthenticated } from '@/lib/auth'
import {
  DEFAULT_UMKM_PROFILE,
  fetchUmkmProfileFromApi,
  isOnboardingPending,
  loadUmkmProfile,
  UMKM_PROFILE_UPDATED_EVENT,
  type UmkmSetupProfile,
} from '@/lib/umkmProfile'
import { BrandMark } from '@/components/BrandMark'
import { OnboardingTourModal } from '@/features/dashboard/onboarding/OnboardingTourModal'
import { DesktopNavRail, MobileBottomDock } from './AppNavBars'
import { NotificationBell } from './NotificationBell'

function AppShellInner() {
  const { pathname, state } = useLocation()
  const navigate = useNavigate()
  const navigateToTourRoute = useCallback(
    (route: string) => {
      navigate(route)
    },
    [navigate],
  )
  const {
    workspace,
    isLoading,
    isDemoAccount,
    actionMessage,
    judgeCode,
    saveJudgeCode,
    refreshWorkspace,
  } = useWorkspace()
  const [rateLimitJudgeCode, setRateLimitJudgeCode] = useState(judgeCode)

  const [umkmProfile, setUmkmProfile] = useState<UmkmSetupProfile | null>(() =>
    loadUmkmProfile(),
  )
  const shouldStartTourFromState = Boolean(
    (state as { startTour?: boolean } | null)?.startTour,
  )
  const [showOnboarding, setShowOnboarding] = useState<boolean>(() => {
    if (shouldStartTourFromState) return true
    try {
      return localStorage.getItem(ONBOARDING_STORAGE_KEY) !== '1'
    } catch {
      return false
    }
  })

  // Sync header profile live when updated from /onboarding, /profil, or backend GET /api/profile
  useEffect(() => {
    const onProfileUpdated = (e: Event) => {
      const detail = (e as CustomEvent<UmkmSetupProfile>).detail
      setUmkmProfile(detail ?? loadUmkmProfile())
    }
    window.addEventListener(UMKM_PROFILE_UPDATED_EVENT, onProfileUpdated)
    if (!isOnboardingPending() && isAuthenticated()) {
      void fetchUmkmProfileFromApi()
    }
    return () => {
      window.removeEventListener(UMKM_PROFILE_UPDATED_EVENT, onProfileUpdated)
    }
  }, [])

  const {
    pullDistance,
    isPulling,
    isPullRefreshing,
    pullReady,
    showPullIndicator,
  } = usePullToRefresh(refreshWorkspace)

  // Newly registered users must finish /onboarding before accessing dashboard
  if (isOnboardingPending()) {
    return <Navigate to="/onboarding" replace />
  }

  const pendingCount =
    workspace?.pending_approvals.filter((p) => p.approval_status === 'PENDING')
      .length ?? 0
  const highRiskCount =
    workspace?.pending_approvals.filter(
      (p) => p.approval_status === 'PENDING' && p.risk_level === 'HIGH',
    ).length ?? 0

  const displayBusinessName =
    umkmProfile?.businessName?.trim() ||
    (isDemoAccount ? DEFAULT_UMKM_PROFILE.businessName : 'Usaha Anda')
  const isEwalletConnected = Boolean(
    umkmProfile?.ewalletProvider && umkmProfile.ewalletNumber?.trim(),
  )
  const ewalletStatusLabel = isEwalletConnected
    ? `${umkmProfile?.ewalletProvider} Terhubung`
    : umkmProfile?.ewalletProvider
      ? `${umkmProfile.ewalletProvider} Belum Terhubung`
      : 'E-Wallet Belum Terhubung'

  return (
    <div className="min-h-dvh bg-canvas text-ink font-sans flex flex-col">
      {/* Hidden SVG Gooey Filter Definition for Mobile Floating Pill Blob */}
      <svg
        aria-hidden="true"
        className="pointer-events-none fixed h-0 w-0 overflow-hidden"
      >
        <defs>
          <filter id="ledgino-gooey-blob">
            <feGaussianBlur in="SourceGraphic" stdDeviation="7" result="blur" />
            <feColorMatrix
              in="blur"
              mode="matrix"
              values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -8"
              result="goo"
            />
            <feComposite in="SourceGraphic" in2="goo" operator="atop" />
          </filter>
        </defs>
      </svg>

      <DesktopNavRail
        pathname={pathname}
        pendingCount={pendingCount}
        highRiskCount={highRiskCount}
      />

      {/* Clean Wayfarer Top Header Bar */}
      <header className="sticky top-0 z-30 border-b border-hairline bg-canvas/92 backdrop-blur-md pt-[env(safe-area-inset-top,0px)]">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-2 px-4 py-2 sm:px-6 sm:py-3.5 lg:pl-28 lg:pr-8">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to="/dashboard"
              className="inline-flex min-h-12 items-center no-underline shrink-0"
            >
              <BrandMark tone="light" size="sm" />
            </Link>
            <span
              className="hidden sm:inline-block h-4 w-px bg-hairline shrink-0"
              aria-hidden="true"
            />
            <span className="hidden sm:inline-block truncate text-sm font-medium text-ink-muted">
              {displayBusinessName}
              {umkmProfile?.category ? ` · ${umkmProfile.category}` : ''}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span
              role="status"
              className={`hidden md:inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1 text-[11px] font-semibold tracking-[0.02em] ${
                isEwalletConnected
                  ? 'border-safe-border bg-safe-bg text-safe'
                  : 'border-risk-border bg-risk-bg text-risk'
              }`}
            >
              <span
                aria-hidden="true"
                className={`size-1.5 shrink-0 rounded-full ${
                  isEwalletConnected ? 'bg-safe' : 'bg-risk'
                }`}
              />
              {ewalletStatusLabel}
            </span>
            <NotificationBell />
            <button
              type="button"
              onClick={() => {
                if (pathname !== '/dashboard') {
                  navigate('/dashboard')
                }
                setShowOnboarding(true)
              }}
              aria-label="Buka panduan singkat"
              title="Panduan Singkat"
              className="t-press inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-full border border-hairline bg-surface px-3 text-xs sm:text-sm font-semibold text-ink hover:border-ink"
            >
              <HelpCircle
                className="size-4 shrink-0 text-accent"
                strokeWidth={2}
                aria-hidden="true"
              />
              <span className="hidden sm:inline">Panduan</span>
            </button>
            <button
              type="button"
              onClick={refreshWorkspace}
              disabled={isLoading}
              aria-label="Muat ulang data"
              className="t-press hidden lg:inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-hairline bg-surface px-4 text-sm font-semibold text-ink hover:border-ink disabled:opacity-60"
            >
              <RefreshCw
                className={`size-4 shrink-0 ${isLoading ? 'animate-spin' : ''}`}
                strokeWidth={1.8}
                aria-hidden="true"
              />
              <span>Perbarui</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile & Tablet Native Pull-to-Refresh Indicator (< 1024px) */}
      <div
        aria-live="polite"
        style={{ height: `${pullDistance}px` }}
        className={`lg:hidden flex items-center justify-center overflow-hidden ${
          isPulling
            ? ''
            : 'transition-[height] duration-240 ease-[cubic-bezier(0.22,1,0.36,1)]'
        }`}
      >
        {showPullIndicator && (
          <div className="inline-flex items-center gap-2 rounded-full border border-hairline bg-surface px-3.5 py-1.5 text-xs font-semibold text-ink shadow-[0_6px_18px_rgba(15,23,42,0.08)]">
            <RefreshCw
              style={
                !isPullRefreshing
                  ? {
                      transform: `rotate(${Math.min(360, pullDistance * 4.5)}deg)`,
                    }
                  : undefined
              }
              className={`size-3.5 shrink-0 ${
                isPullRefreshing
                  ? 'animate-spin text-accent'
                  : pullReady
                    ? 'text-accent'
                    : 'text-ink-muted'
              }`}
              strokeWidth={2.2}
              aria-hidden="true"
            />
            <span>
              {isPullRefreshing
                ? 'Memperbarui...'
                : pullReady
                  ? 'Lepas untuk perbarui'
                  : 'Tarik ke bawah'}
            </span>
          </div>
        )}
      </div>

      {/* Main Content Area */}
      <main
        key={pathname}
        className="t-page-enter mx-auto w-full max-w-6xl flex-1 px-4 py-4 pb-[calc(6.25rem+env(safe-area-inset-bottom,0px))] sm:px-6 sm:py-6 lg:pl-28 lg:pr-8 lg:py-8 lg:pb-12"
      >
        {actionMessage?.type === 'rate_limit' && (
          <div
            role="alert"
            aria-live="polite"
            className="mb-4 rounded-[14px] border border-wait-border bg-wait-bg px-4 py-3.5 text-sm text-wait space-y-3 text-left"
          >
            <p className="flex items-start gap-2 font-medium">
              <AlertTriangle
                className="mt-0.5 size-4 shrink-0"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span>{actionMessage.text}</span>
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="shell-rate-limit-judge-code" className="sr-only">
                Kode Akses Juri
              </label>
              <input
                id="shell-rate-limit-judge-code"
                type="password"
                value={rateLimitJudgeCode}
                onChange={(e) => setRateLimitJudgeCode(e.target.value)}
                placeholder="Masukkan JUDGE_ACCESS_CODE"
                className="min-h-11 flex-1 min-w-52 rounded-[10px] border border-input-border bg-surface px-3.5 py-2 text-sm text-ink"
              />
              <button
                type="button"
                onClick={() => {
                  saveJudgeCode(rateLimitJudgeCode)
                  refreshWorkspace()
                }}
                className="t-press min-h-11 rounded-[10px] bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-hover"
              >
                Simpan Kode Juri
              </button>
            </div>
          </div>
        )}
        <Outlet />
      </main>

      <MobileBottomDock
        pathname={pathname}
        pendingCount={pendingCount}
        highRiskCount={highRiskCount}
      />

      {/* Dashboard Cross-Page Coachmark Tour */}
      <OnboardingTourModal
        open={showOnboarding && !isLoading}
        currentPath={pathname}
        onNavigate={navigateToTourRoute}
        onClose={() => setShowOnboarding(false)}
      />
    </div>
  )
}

export function AppShell() {
  return (
    <WorkspaceProvider>
      <AppShellInner />
    </WorkspaceProvider>
  )
}
