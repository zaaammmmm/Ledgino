import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Database,
  FileSpreadsheet,
  HelpCircle,
  Inbox,
  LayoutGrid,
  RefreshCw,
  ShieldCheck,
  UserRound,
} from 'lucide-react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { WorkspaceProvider } from '@/context/WorkspaceContext'
import { useWorkspace } from '@/context/workspace-context'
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
import { NotificationBell } from './NotificationBell'

interface NavItem {
  to: string
  label: string
  shortLabel: string
  icon: typeof LayoutGrid
  badge?: number
  urgent?: boolean
}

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

  // Mobile/Tablet native Pull-to-Refresh state (< 1024px)
  const [pullDistance, setPullDistance] = useState(0)
  const [isPulling, setIsPulling] = useState(false)
  const [isPullRefreshing, setIsPullRefreshing] = useState(false)
  const touchStartYRef = useRef<number | null>(null)
  const pullDistanceRef = useRef(0)
  const refreshTimerRef = useRef<number | null>(null)

  const PULL_THRESHOLD = 64
  const MAX_PULL = 88

  useEffect(() => {
    const onTouchStart = (e: TouchEvent) => {
      if (window.innerWidth >= 1024 || isPullRefreshing) return
      if (window.scrollY > 2 || e.touches.length !== 1) {
        touchStartYRef.current = null
        return
      }
      const target = e.target as HTMLElement | null
      if (target?.closest('[role="dialog"], textarea, input, select')) {
        touchStartYRef.current = null
        return
      }
      touchStartYRef.current = e.touches[0].clientY
      pullDistanceRef.current = 0
    }

    const onTouchMove = (e: TouchEvent) => {
      const startY = touchStartYRef.current
      if (startY === null || window.innerWidth >= 1024 || isPullRefreshing) {
        return
      }
      if (window.scrollY > 2) {
        touchStartYRef.current = null
        pullDistanceRef.current = 0
        setIsPulling(false)
        setPullDistance(0)
        return
      }

      const rawDelta = e.touches[0].clientY - startY
      if (rawDelta <= 4) {
        if (pullDistanceRef.current > 0) {
          pullDistanceRef.current = 0
          setPullDistance(0)
          setIsPulling(false)
        }
        return
      }

      // Rubber-band damped resistance so pulling feels weighted, not linear
      const damped = Math.min(MAX_PULL, Math.round(Math.pow(rawDelta, 0.86) * 1.45))
      if (damped > 6) {
        e.preventDefault()
      }
      pullDistanceRef.current = damped
      setIsPulling(true)
      setPullDistance(damped)
    }

    const finishPull = () => {
      const pulled = pullDistanceRef.current
      touchStartYRef.current = null
      pullDistanceRef.current = 0
      setIsPulling(false)

      if (pulled >= PULL_THRESHOLD) {
        setIsPullRefreshing(true)
        setPullDistance(56)
        refreshWorkspace()
        if (refreshTimerRef.current !== null) {
          window.clearTimeout(refreshTimerRef.current)
        }
        refreshTimerRef.current = window.setTimeout(() => {
          setIsPullRefreshing(false)
          setPullDistance(0)
          refreshTimerRef.current = null
        }, 520)
      } else {
        setPullDistance(0)
      }
    }

    window.addEventListener('touchstart', onTouchStart, { passive: true })
    window.addEventListener('touchmove', onTouchMove, { passive: false })
    window.addEventListener('touchend', finishPull, { passive: true })
    window.addEventListener('touchcancel', finishPull, { passive: true })

    return () => {
      window.removeEventListener('touchstart', onTouchStart)
      window.removeEventListener('touchmove', onTouchMove)
      window.removeEventListener('touchend', finishPull)
      window.removeEventListener('touchcancel', finishPull)
      if (refreshTimerRef.current !== null) {
        window.clearTimeout(refreshTimerRef.current)
      }
    }
  }, [isPullRefreshing, refreshWorkspace])

  const pullReady = pullDistance >= PULL_THRESHOLD
  const showPullIndicator = pullDistance > 8 || isPullRefreshing

  const pendingCount =
    workspace?.pending_approvals.filter((p) => p.approval_status === 'PENDING')
      .length ?? 0
  const highRiskCount =
    workspace?.pending_approvals.filter(
      (p) => p.approval_status === 'PENDING' && p.risk_level === 'HIGH',
    ).length ?? 0

  const navItems: NavItem[] = [
    {
      to: '/dashboard',
      label: 'Dashboard',
      shortLabel: 'Beranda',
      icon: LayoutGrid,
    },
    {
      to: '/pesanan',
      label: 'Pesanan',
      shortLabel: 'Pesanan',
      icon: Inbox,
    },
    {
      to: '/stok',
      label: 'Stok & E-Wallet',
      shortLabel: 'Stok',
      icon: Database,
    },
    {
      to: '/persetujuan',
      label: 'Perlu Dicek',
      shortLabel: 'Cek',
      icon: ShieldCheck,
      badge: pendingCount > 0 ? pendingCount : undefined,
      urgent: highRiskCount > 0,
    },
    {
      to: '/laporan',
      label: 'Laporan',
      shortLabel: 'Rekap',
      icon: FileSpreadsheet,
    },
    {
      to: '/profil',
      label: 'Profil Usaha',
      shortLabel: 'Profil',
      icon: UserRound,
    },
  ]

  const activeNavIndex = Math.max(
    0,
    navItems.findIndex((item) => item.to === pathname),
  )
  const activeNavItem = navItems[activeNavIndex] ?? navItems[0]
  const activeBlobColor = activeNavItem.urgent ? 'bg-risk' : 'bg-accent'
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

      {/* Desktop Floating Vertical Pill Rail (Hover to expand labels) */}
      <aside
        data-surface="dark"
        data-tour="nav-dock"
        aria-label="Navigasi Utama"
        className="group fixed left-5 top-1/2 z-40 hidden -translate-y-1/2 lg:flex flex-col gap-2 w-[68px] hover:w-[216px] focus-within:w-[216px] rounded-[34px] bg-night p-2.5 text-on-night border border-white/10 shadow-[0_20px_50px_rgba(15,23,42,0.22)] transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] overflow-hidden"
      >
        <nav aria-label="Menu Operasional" className="flex flex-col gap-2 w-full">
          {navItems.map((item) => {
            const Icon = item.icon
            const isActive = pathname === item.to
            const activeCircleClass =
              isActive && item.urgent
                ? 'bg-risk text-white'
                : isActive
                  ? 'bg-accent text-white'
                  : 'text-white/75 group-hover/item:bg-white/10 group-hover/item:text-white'

            return (
              <Link
                key={item.to}
                to={item.to}
                aria-current={isActive ? 'page' : undefined}
                aria-label={item.label}
                className="group/item t-press relative flex items-center gap-3.5 rounded-full pr-4 hover:bg-white/8 no-underline"
              >
                <span
                  className={`relative flex size-12 shrink-0 items-center justify-center rounded-full transition-colors duration-200 ${activeCircleClass}`}
                >
                  <Icon className="size-5" strokeWidth={1.85} aria-hidden="true" />
                  {item.badge !== undefined && !isActive && (
                    <span
                      className={`absolute top-1.5 right-1.5 size-2.5 rounded-full ring-2 ring-night ${item.urgent ? 'bg-risk' : 'bg-focus-dark'
                        }`}
                      aria-hidden="true"
                    />
                  )}
                </span>

                <span className="flex min-w-0 flex-1 items-center justify-between gap-2 opacity-0 -translate-x-1 transition-all duration-200 group-hover:opacity-100 group-hover:translate-x-0 group-focus-within:opacity-100 group-focus-within:translate-x-0 whitespace-nowrap">
                  <span
                    className={`text-sm tracking-[-0.01em] ${isActive ? 'font-semibold text-white' : 'font-medium text-white/85'
                      }`}
                  >
                    {item.label}
                  </span>
                  {item.badge !== undefined && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${item.urgent
                        ? 'bg-risk text-white'
                        : 'bg-white/15 text-white'
                        }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </span>
              </Link>
            )
          })}
        </nav>
      </aside>

      {/* Clean Wayfarer Top Header Bar (16px mobile padding = margin scale) */}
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
              <HelpCircle className="size-4 shrink-0 text-accent" strokeWidth={2} aria-hidden="true" />
              <span className="hidden sm:inline">Panduan</span>
            </button>
            {/* Desktop Refresh Button (Mobile & Tablet <1024px use native Pull-to-Refresh) */}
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

      {/* Mobile & Tablet Native Pull-to-Refresh Indicator (< 1024px, height-driven so position:fixed stays viewport-bound) */}
      <div
        aria-live="polite"
        style={{ height: `${pullDistance}px` }}
        className={`lg:hidden flex items-center justify-center overflow-hidden ${isPulling
          ? ''
          : 'transition-[height] duration-240 ease-[cubic-bezier(0.22,1,0.36,1)]'
          }`}
      >
        {showPullIndicator && (
          <div className="inline-flex items-center gap-2 rounded-full border border-hairline bg-surface px-3.5 py-1.5 text-xs font-semibold text-ink shadow-[0_6px_18px_rgba(15,23,42,0.08)]">
            <RefreshCw
              style={
                !isPullRefreshing
                  ? { transform: `rotate(${Math.min(360, pullDistance * 4.5)}deg)` }
                  : undefined
              }
              className={`size-3.5 shrink-0 ${isPullRefreshing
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

      {/* Main Content Area (16px mobile padding matching 16px section rhythm + safe-area dock clearance) */}
      <main
        key={pathname}
        className="t-page-enter mx-auto w-full max-w-6xl flex-1 px-4 py-4 pb-[calc(6.25rem+env(safe-area-inset-bottom,0px))] sm:px-6 sm:py-6 lg:pl-28 lg:pr-8 lg:py-8 lg:pb-12"
      >
        <Outlet />
      </main>

      {/* Mobile & Tablet Gooey Blob Floating Pill Bottom Navbar (< 1024px) */}
      <div className="pointer-events-none fixed inset-x-0 bottom-[calc(0.75rem+env(safe-area-inset-bottom,0px))] z-40 px-4 sm:px-6 lg:hidden">
        <nav
          data-surface="dark"
          data-tour="nav-dock"
          aria-label="Navigasi Utama Ponsel"
          className="t-dock-pill pointer-events-auto relative mx-auto w-full max-w-[440px] rounded-full border border-white/14 bg-night/95 p-1.5 backdrop-blur-xl shadow-[0_18px_40px_rgba(15,23,42,0.34)]"
        >
          {/* Back Layer: Liquid Gooey Blob Indicator (SVG Filtered, Zero Text Blur) */}
          <div
            aria-hidden="true"
            className="t-gooey-stage pointer-events-none absolute inset-1.5 overflow-hidden rounded-full"
          >
            {/* Leading Blob Pill */}
            <span
              style={{
                width: `${100 / navItems.length}%`,
                transform: `translate3d(${activeNavIndex * 100}%, 0, 0)`,
              }}
              className={`t-gooey-lead absolute inset-y-0 left-0 rounded-full ${activeBlobColor}`}
            />
            {/* Trailing Liquid Droplet (Creates stretch & merge gooey bridge on switch) */}
            <span
              style={{
                width: `${100 / navItems.length}%`,
                transform: `translate3d(${activeNavIndex * 100}%, 0, 0) scale(0.78)`,
              }}
              className={`t-gooey-trail absolute inset-y-0 left-0 rounded-full ${activeBlobColor}`}
            />
          </div>

          {/* Front Layer: Razor-Sharp Icons, Labels & Badges */}
          <div className="relative z-10 grid grid-cols-6 items-center">
            {navItems.map((item) => {
              const Icon = item.icon
              const isActive = pathname === item.to

              return (
                <Link
                  key={item.to}
                  to={item.to}
                  aria-current={isActive ? 'page' : undefined}
                  aria-label={item.label}
                  className={`t-dock-item relative flex min-h-12 min-w-0 flex-col items-center justify-center gap-0.5 rounded-full px-1 py-1.5 text-center no-underline ${isActive ? 'text-white' : 'text-white/70 hover:text-white'
                    }`}
                >
                  <span className="relative flex items-center justify-center">
                    <Icon
                      className="size-[19px] shrink-0"
                      strokeWidth={isActive ? 2.2 : 1.8}
                      aria-hidden="true"
                    />
                    {item.badge !== undefined && (
                      <span
                        className={`absolute -top-1.5 -right-2.5 flex min-w-[16px] items-center justify-center rounded-full px-1 text-[10px] font-bold leading-4 tabular-nums ring-2 ${isActive
                          ? 'bg-white text-ink ring-transparent'
                          : item.urgent
                            ? 'bg-risk text-white ring-night'
                            : 'bg-focus-dark text-ink ring-night'
                          }`}
                      >
                        {item.badge > 9 ? '9+' : item.badge}
                      </span>
                    )}
                  </span>
                  <span
                    className={`max-w-full truncate text-[10px] leading-tight tracking-[0.01em] ${isActive ? 'font-bold text-white' : 'font-medium text-white/70'
                      }`}
                  >
                    {item.shortLabel}
                  </span>
                </Link>
              )
            })}
          </div>
        </nav>
      </div>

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

      {/* First-Login Static Cross-Page Coachmark Tour (Dashboard -> Pesanan -> Stok -> Perlu Dicek -> Laporan -> Profil) */}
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
