import { useState } from 'react'
import {
  ClipboardCheck,
  FileSpreadsheet,
  Home,
  LogOut,
  Menu,
  RefreshCw,
  Wallet,
  X,
} from 'lucide-react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { WorkspaceProvider } from '../../context/WorkspaceContext'
import { useWorkspace } from '../../context/workspace-context'
import { clearToken } from '../../lib/auth'
import { apiFetch } from '../../lib/http'
import { BrandMark } from '../BrandMark'

interface NavItem {
  to: string
  matchPaths: string[]
  label: string
  icon: typeof Home
  badge?: number
  urgent?: boolean
}

function AppShellInner() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { workspace, isLoading, refreshWorkspace } = useWorkspace()
  const [tabletMenuOpen, setTabletMenuOpen] = useState(false)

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
      matchPaths: ['/dashboard'],
      label: 'Beranda',
      icon: Home,
    },
    {
      to: pendingCount > 0 ? '/persetujuan' : '/pesanan',
      matchPaths: ['/persetujuan', '/pesanan'],
      label: 'Cek & Pesan',
      icon: ClipboardCheck,
      badge: pendingCount > 0 ? pendingCount : undefined,
      urgent: highRiskCount > 0,
    },
    {
      to: '/stok',
      matchPaths: ['/stok'],
      label: 'Kuota & Uang',
      icon: Wallet,
    },
    {
      to: '/laporan',
      matchPaths: ['/laporan'],
      label: 'Rekap',
      icon: FileSpreadsheet,
    },
  ]

  async function handleLogout(confirmFirst = false) {
    if (confirmFirst && !window.confirm('Keluar dari akun Dapur Ibu Sari?')) {
      return
    }
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' })
    } catch {
      // Tetap bersihkan sesi lokal jika server tidak terjangkau.
    } finally {
      clearToken()
      navigate('/login', { replace: true })
    }
  }

  return (
    <div className="min-h-dvh bg-canvas text-ink flex flex-col lg:flex-row">
      {/* Desktop persistent left sidebar (>= 1024px, 240px, 4 unified menus) */}
      <aside
        data-surface="dark"
        aria-label="Navigasi Utama Aplikasi"
        className="hidden lg:flex lg:flex-col lg:justify-between sticky top-0 h-dvh w-60 shrink-0 bg-night px-4 py-5 text-on-night"
      >
        <div className="space-y-6">
          <div className="px-2 space-y-1">
            <Link to="/" className="inline-flex min-h-11 items-center no-underline">
              <BrandMark tone="dark" />
            </Link>
            <p className="text-xs text-white/75">Dapur Kebuli Ibu Sari</p>
          </div>

          <nav aria-label="Menu Operasional" className="space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon
              const isActive = item.matchPaths.includes(pathname)
              return (
                <Link
                  key={item.label}
                  to={item.to}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex min-h-12 items-center justify-between gap-2 rounded-[12px] px-3.5 py-2.5 text-sm font-medium transition-colors duration-200 ${
                    isActive
                      ? 'bg-white/12 font-semibold text-on-night'
                      : 'text-on-night-muted hover:bg-white/8 hover:text-on-night'
                  }`}
                >
                  <span className="inline-flex items-center gap-3">
                    <Icon
                      className={`size-5 shrink-0 ${isActive ? 'text-focus-dark' : ''}`}
                      strokeWidth={1.8}
                      aria-hidden="true"
                    />
                    <span>{item.label}</span>
                  </span>
                  {item.badge !== undefined && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums ${
                        item.urgent
                          ? 'bg-risk text-white'
                          : 'bg-white/20 text-white'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </Link>
              )
            })}
          </nav>
        </div>

        <div className="space-y-2 border-t border-white/12 pt-4">
          <Link
            to="/preview"
            className="flex min-h-11 items-center rounded-[10px] px-3.5 py-2 text-xs font-medium text-white/75 transition-colors hover:bg-white/10 hover:text-white"
          >
            Tinjauan Publik (/preview)
          </Link>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="flex min-h-12 w-full items-center gap-2.5 rounded-[10px] border border-white/15 bg-white/8 px-3.5 py-2 text-sm font-semibold text-white transition-colors duration-150 hover:bg-white/15"
          >
            <LogOut className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>Keluar</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile & Tablet Top App Bar (< 1024px) */}
        <header
          data-surface="dark"
          className="sticky top-0 z-30 flex items-center justify-between gap-3 bg-night px-4 py-3 text-on-night lg:hidden"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              aria-expanded={tabletMenuOpen}
              aria-controls="tablet-nav-drawer"
              aria-label={tabletMenuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
              onClick={() => setTabletMenuOpen((prev) => !prev)}
              className="hidden md:inline-flex min-h-11 min-w-11 items-center justify-center rounded-[10px] bg-white/10 text-white transition-colors hover:bg-white/20"
            >
              {tabletMenuOpen ? (
                <X className="size-5" strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <Menu className="size-5" strokeWidth={1.75} aria-hidden="true" />
              )}
            </button>
            <Link to="/dashboard" className="inline-flex min-h-11 items-center no-underline">
              <BrandMark tone="dark" size="sm" />
            </Link>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={refreshWorkspace}
              disabled={isLoading}
              aria-label="Muat ulang data"
              className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-[10px] bg-white/12 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/20 disabled:opacity-60"
            >
              <RefreshCw
                className={`size-4 shrink-0 ${isLoading ? 'animate-spin' : ''}`}
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span className="hidden sm:inline">Muat Ulang</span>
            </button>
            <button
              type="button"
              onClick={() => void handleLogout(true)}
              aria-label="Keluar dari akun"
              className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-[10px] border border-white/20 bg-white/8 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/20"
            >
              <LogOut className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        </header>

        {/* Tablet collapsible drawer (768px - 1023px) */}
        {tabletMenuOpen && (
          <nav
            id="tablet-nav-drawer"
            data-surface="dark"
            aria-label="Menu Navigasi Tablet"
            className="hidden md:block lg:hidden border-b border-white/12 bg-night px-4 pb-4 text-on-night"
          >
            <div className="grid grid-cols-2 gap-2">
              {navItems.map((item) => {
                const Icon = item.icon
                const isActive = item.matchPaths.includes(pathname)
                return (
                  <Link
                    key={item.label}
                    to={item.to}
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => setTabletMenuOpen(false)}
                    className={`flex min-h-12 items-center justify-between rounded-[10px] px-3.5 py-2.5 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-accent font-semibold text-white'
                        : 'bg-white/8 text-white/85 hover:bg-white/15'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2">
                      <Icon className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                      <span>{item.label}</span>
                    </span>
                    {item.badge !== undefined && (
                      <span className="rounded-full bg-white/20 px-2 py-0.5 text-xs font-semibold tabular-nums">
                        {item.badge}
                      </span>
                    )}
                  </Link>
                )
              })}
            </div>
          </nav>
        )}

        {/* Desktop top sub-bar */}
        <div className="hidden lg:flex items-center justify-between gap-4 border-b border-hairline bg-surface px-8 py-3">
          <div className="flex items-center gap-2.5">
            <span className="text-sm font-semibold text-ink">
              Dapur Kebuli Ibu Sari
            </span>
            <span className="rounded-[6px] border border-hairline bg-subtle px-2 py-0.5 text-xs font-semibold text-ink-muted">
              [DATA SINTETIS DEMO]
            </span>
          </div>
          <button
            type="button"
            onClick={refreshWorkspace}
            disabled={isLoading}
            className="inline-flex min-h-11 items-center gap-2 rounded-[10px] border border-input-border bg-surface px-3.5 py-2 text-sm font-medium text-ink transition-colors duration-150 hover:bg-subtle disabled:opacity-60"
          >
            <RefreshCw
              className={`size-4 shrink-0 ${isLoading ? 'animate-spin' : ''}`}
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span>Muat Ulang</span>
          </button>
        </div>

        {/* Mobile-first focused content column (clean phone feel, tidy on desktop) */}
        <main
          key={pathname}
          className="animate-page-enter mx-auto w-full max-w-5xl flex-1 px-4 py-5 pb-24 sm:px-6 md:pb-8 lg:px-8 lg:py-7"
        >
          <Outlet />
        </main>
      </div>

      {/* Mobile-First 4 Large Bottom Tabs (< 768px) */}
      <nav
        aria-label="Navigasi Utama Ponsel"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-hairline bg-surface md:hidden"
      >
        <div className="grid grid-cols-4">
          {navItems.map((item) => {
            const Icon = item.icon
            const isActive = item.matchPaths.includes(pathname)
            return (
              <Link
                key={item.label}
                to={item.to}
                aria-current={isActive ? 'page' : undefined}
                className={`relative flex min-h-16 flex-col items-center justify-center gap-1 px-1 py-2 text-xs font-semibold transition-colors ${
                  isActive ? 'text-accent' : 'text-ink-muted hover:text-ink'
                }`}
              >
                <span
                  className={`relative inline-flex items-center justify-center rounded-full px-3 py-1 transition-colors ${
                    isActive ? 'bg-accent-soft text-accent' : ''
                  }`}
                >
                  <Icon className="size-5" strokeWidth={1.9} aria-hidden="true" />
                  {item.badge !== undefined && (
                    <span
                      className={`absolute -top-1 -right-0.5 min-w-5 rounded-full px-1.5 text-center text-[11px] leading-5 font-bold tabular-nums text-white ${
                        item.urgent ? 'bg-risk' : 'bg-accent'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </span>
                <span className="truncate max-w-full">{item.label}</span>
              </Link>
            )
          })}
        </div>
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
