import {
  Database,
  FileSpreadsheet,
  Inbox,
  LayoutGrid,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { WorkspaceProvider } from '../../context/WorkspaceContext'
import { useWorkspace } from '../../context/workspace-context'
import { BrandMark } from '../BrandMark'

interface NavItem {
  to: string
  label: string
  icon: typeof LayoutGrid
  badge?: number
  urgent?: boolean
}

function AppShellInner() {
  const { pathname } = useLocation()
  const { workspace, isLoading, refreshWorkspace } = useWorkspace()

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
      icon: LayoutGrid,
    },
    {
      to: '/pesanan',
      label: 'Pesanan',
      icon: Inbox,
    },
    {
      to: '/stok',
      label: 'Kuota & Bank',
      icon: Database,
    },
    {
      to: '/persetujuan',
      label: 'Perlu Dicek',
      icon: ShieldCheck,
      badge: pendingCount > 0 ? pendingCount : undefined,
      urgent: highRiskCount > 0,
    },
    {
      to: '/laporan',
      label: 'Laporan',
      icon: FileSpreadsheet,
    },
  ]

  return (
    <div className="min-h-dvh bg-canvas text-ink font-sans flex flex-col">
      {/* Desktop Floating Vertical Pill Rail (Hover to expand labels) */}
      <aside
        data-surface="dark"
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
                className="group/item relative flex items-center gap-3.5 rounded-full pr-4 transition-colors duration-200 hover:bg-white/8 no-underline"
              >
                <span
                  className={`relative flex size-12 shrink-0 items-center justify-center rounded-full transition-colors duration-200 ${activeCircleClass}`}
                >
                  <Icon className="size-5" strokeWidth={1.85} aria-hidden="true" />
                  {item.badge !== undefined && !isActive && (
                    <span
                      className={`absolute top-1.5 right-1.5 size-2.5 rounded-full ring-2 ring-night ${
                        item.urgent ? 'bg-risk' : 'bg-focus-dark'
                      }`}
                      aria-hidden="true"
                    />
                  )}
                </span>

                <span className="flex min-w-0 flex-1 items-center justify-between gap-2 opacity-0 -translate-x-1 transition-all duration-200 group-hover:opacity-100 group-hover:translate-x-0 group-focus-within:opacity-100 group-focus-within:translate-x-0 whitespace-nowrap">
                  <span
                    className={`text-sm tracking-[-0.01em] ${
                      isActive ? 'font-semibold text-white' : 'font-medium text-white/85'
                    }`}
                  >
                    {item.label}
                  </span>
                  {item.badge !== undefined && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                        item.urgent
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

      {/* Clean Wayfarer Top Header Bar */}
      <header className="sticky top-0 z-30 border-b border-hairline bg-canvas/90 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:pl-28 lg:pr-8">
          <div className="flex items-center gap-3.5">
            <Link
              to="/dashboard"
              className="inline-flex min-h-11 items-center no-underline"
            >
              <BrandMark tone="light" size="sm" />
            </Link>
            <span className="hidden sm:inline-block h-4 w-px bg-hairline" aria-hidden="true" />
            <span className="hidden sm:inline-block text-sm font-medium text-ink-muted">
              Dapur Kebuli Ibu Sari
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="hidden md:inline-block rounded-full border border-hairline bg-surface px-3 py-1 text-[11px] font-semibold tracking-[0.04em] text-ink-muted">
              DATA SINTETIS DEMO
            </span>
            <button
              type="button"
              onClick={refreshWorkspace}
              disabled={isLoading}
              aria-label="Muat ulang data"
              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-hairline bg-surface px-4 py-2 text-xs sm:text-sm font-semibold text-ink transition-colors hover:border-ink disabled:opacity-60"
            >
              <RefreshCw
                className={`size-4 shrink-0 ${isLoading ? 'animate-spin' : ''}`}
                strokeWidth={1.8}
                aria-hidden="true"
              />
              <span className="hidden sm:inline">Perbarui</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area (Generous Wayfarer breathing room on Alabaster) */}
      <main
        key={pathname}
        className="animate-page-enter mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-28 sm:px-6 lg:pl-28 lg:pr-8 lg:py-8 lg:pb-12"
      >
        <Outlet />
      </main>

      {/* Mobile & Tablet Floating Bottom Pill Dock (< 1024px) */}
      <nav
        data-surface="dark"
        aria-label="Navigasi Utama Ponsel"
        className="fixed bottom-4 left-1/2 z-40 -translate-x-1/2 lg:hidden flex items-center gap-1.5 rounded-full bg-night p-1.5 border border-white/10 shadow-[0_16px_40px_rgba(15,23,42,0.28)]"
      >
        {navItems.map((item) => {
          const Icon = item.icon
          const isActive = pathname === item.to
          return (
            <Link
              key={item.to}
              to={item.to}
              aria-current={isActive ? 'page' : undefined}
              aria-label={item.label}
              title={item.label}
              className={`relative flex size-12 items-center justify-center rounded-full transition-colors no-underline ${
                isActive && item.urgent
                  ? 'bg-risk text-white'
                  : isActive
                    ? 'bg-accent text-white'
                    : 'text-white/75 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon className="size-5" strokeWidth={1.85} aria-hidden="true" />
              {item.badge !== undefined && !isActive && (
                <span
                  className={`absolute top-1.5 right-1.5 size-2.5 rounded-full ring-2 ring-night ${
                    item.urgent ? 'bg-risk' : 'bg-focus-dark'
                  }`}
                  aria-hidden="true"
                />
              )}
            </Link>
          )
        })}
      </nav>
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
