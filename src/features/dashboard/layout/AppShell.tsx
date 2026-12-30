import { useCallback, useEffect, useState } from 'react'
import { HelpCircle, RefreshCw } from 'lucide-react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { WorkspaceProvider } from '@/context/WorkspaceContext'
import { useWorkspace } from '@/hooks/useWorkspace'
import { usePullToRefresh } from '@/hooks/dashboard/usePullToRefresh'
import {
  DEFAULT_UMKM_PROFILE,
  hasSavedUmkmProfile,
  loadUmkmProfile,
  OPEN_UMKM_SETUP_EVENT,
  saveUmkmProfile,
  UMKM_PROFILE_UPDATED_EVENT,
  type UmkmSetupProfile,
} from '@/lib/umkmProfile'
import { BrandMark } from '@/components/BrandMark'
import { OnboardingTourModal } from '@/features/dashboard/onboarding/OnboardingTourModal'
import { UmkmSetupModal } from '@/features/dashboard/onboarding/UmkmSetupModal'
import { DesktopNavRail, MobileBottomDock } from './AppNavBars'
import { NotificationBell } from './NotificationBell'

function AppShellInner() {
  const { pathname, search } = useLocation()
  const navigate = useNavigate()
  const navigateToTourRoute = useCallback(
    (route: string) => {
      navigate(route)
    },
    [navigate],
  )
  const { workspace, isLoading, refreshWorkspace } = useWorkspace()

  const [umkmProfile, setUmkmProfile] = useState<UmkmSetupProfile | null>(() =>
    loadUmkmProfile(),
  )
  const [showUmkmSetup, setShowUmkmSetup] = useState<boolean>(
    () =>
      !hasSavedUmkmProfile() ||
      new URLSearchParams(search).get('setup') === '1',
  )
  const [showOnboarding, setShowOnboarding] = useState<boolean>(() => {
    try {
      return localStorage.getItem('ledgino_coachmark_seen_v1') !== '1'
    } catch {
      return false
    }
  })

  // Sync header profile live on save & support opening the first-login wizard on demand
  useEffect(() => {
    const onProfileUpdated = (e: Event) => {
      const detail = (e as CustomEvent<UmkmSetupProfile>).detail
      setUmkmProfile(detail ?? loadUmkmProfile())
    }
    const onOpenSetup = () => {
      setShowUmkmSetup(true)
    }
    window.addEventListener(UMKM_PROFILE_UPDATED_EVENT, onProfileUpdated)
    window.addEventListener(OPEN_UMKM_SETUP_EVENT, onOpenSetup)
    return () => {
      window.removeEventListener(UMKM_PROFILE_UPDATED_EVENT, onProfileUpdated)
      window.removeEventListener(OPEN_UMKM_SETUP_EVENT, onOpenSetup)
    }
  }, [])

  const {
    pullDistance,
    isPulling,
    isPullRefreshing,
    pullReady,
    showPullIndicator,
  } = usePullToRefresh(refreshWorkspace)

  const pendingCount =
    workspace?.pending_approvals.filter((p) => p.approval_status === 'PENDING')
      .length ?? 0
  const highRiskCount =
    workspace?.pending_approvals.filter(
      (p) => p.approval_status === 'PENDING' && p.risk_level === 'HIGH',
    ).length ?? 0

  const displayBusinessName =
    umkmProfile?.businessName || DEFAULT_UMKM_PROFILE.businessName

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
            <span className="hidden md:inline-block rounded-full border border-hairline bg-surface px-3 py-1 text-[11px] font-semibold tracking-[0.04em] text-ink-muted">
              {umkmProfile?.ewalletProvider
                ? `${umkmProfile.ewalletProvider} Terhubung`
                : 'DATA SINTETIS DEMO'}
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
        <Outlet />
      </main>

      <MobileBottomDock
        pathname={pathname}
        pendingCount={pendingCount}
        highRiskCount={highRiskCount}
      />

      {/* Post-Login First-Time Step-by-Step UMKM Wizard */}
      <UmkmSetupModal
        key={showUmkmSetup ? 'setup-open' : 'setup-closed'}
        open={showUmkmSetup}
        initialProfile={umkmProfile}
        onSave={(profile) => {
          setUmkmProfile(profile)
          setShowUmkmSetup(false)
          if (
            pathname !== '/dashboard' ||
            new URLSearchParams(search).get('setup') === '1'
          ) {
            navigate('/dashboard', { replace: true })
          }
          setShowOnboarding(true)
        }}
        onSkip={() => {
          if (!hasSavedUmkmProfile()) {
            saveUmkmProfile(DEFAULT_UMKM_PROFILE)
          }
          if (!umkmProfile) {
            setUmkmProfile(DEFAULT_UMKM_PROFILE)
          }
          setShowUmkmSetup(false)
          if (new URLSearchParams(search).get('setup') === '1') {
            navigate(pathname, { replace: true })
          }
        }}
      />

      {/* First-Login Static Cross-Page Coachmark Tour */}
      <OnboardingTourModal
        open={!showUmkmSetup && showOnboarding && !isLoading}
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
