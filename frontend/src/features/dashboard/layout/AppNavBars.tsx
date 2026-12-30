import {
  Database,
  FileSpreadsheet,
  Inbox,
  LayoutGrid,
  ShieldCheck,
  UserRound,
} from 'lucide-react'
import { Link } from 'react-router-dom'

interface NavItem {
  to: string
  label: string
  shortLabel: string
  icon: typeof LayoutGrid
  badge?: number
  urgent?: boolean
}

interface AppNavBarsProps {
  pathname: string
  pendingCount: number
  highRiskCount: number
}

function buildNavItems(pendingCount: number, highRiskCount: number): NavItem[] {
  return [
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
}

export function DesktopNavRail({
  pathname,
  pendingCount,
  highRiskCount,
}: AppNavBarsProps) {
  const navItems = buildNavItems(pendingCount, highRiskCount)

  return (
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
                    isActive
                      ? 'font-semibold text-white'
                      : 'font-medium text-white/85'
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
  )
}

export function MobileBottomDock({
  pathname,
  pendingCount,
  highRiskCount,
}: AppNavBarsProps) {
  const navItems = buildNavItems(pendingCount, highRiskCount)
  const activeNavIndex = Math.max(
    0,
    navItems.findIndex((item) => item.to === pathname),
  )
  const activeNavItem = navItems[activeNavIndex] ?? navItems[0]
  const activeBlobColor = activeNavItem.urgent ? 'bg-risk' : 'bg-accent'

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(0.75rem+env(safe-area-inset-bottom,0px))] z-40 px-4 sm:px-6 lg:hidden">
      <nav
        data-surface="dark"
        data-tour="nav-dock"
        aria-label="Navigasi Utama Ponsel"
        className="t-dock-pill pointer-events-auto relative mx-auto w-full max-w-[440px] rounded-full border border-white/14 bg-night/95 p-1.5 backdrop-blur-xl shadow-[0_18px_40px_rgba(15,23,42,0.34)]"
      >
        <div
          aria-hidden="true"
          className="t-gooey-stage pointer-events-none absolute inset-1.5 overflow-hidden rounded-full"
        >
          <span
            style={{
              width: `${100 / navItems.length}%`,
              transform: `translate3d(${activeNavIndex * 100}%, 0, 0)`,
            }}
            className={`t-gooey-lead absolute inset-y-0 left-0 rounded-full ${activeBlobColor}`}
          />
          <span
            style={{
              width: `${100 / navItems.length}%`,
              transform: `translate3d(${activeNavIndex * 100}%, 0, 0) scale(0.78)`,
            }}
            className={`t-gooey-trail absolute inset-y-0 left-0 rounded-full ${activeBlobColor}`}
          />
        </div>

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
                className={`t-dock-item relative flex min-h-12 min-w-0 flex-col items-center justify-center gap-0.5 rounded-full px-1 py-1.5 text-center no-underline ${
                  isActive ? 'text-white' : 'text-white/70 hover:text-white'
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
                      className={`absolute -top-1.5 -right-2.5 flex min-w-[16px] items-center justify-center rounded-full px-1 text-[10px] font-bold leading-4 tabular-nums ring-2 ${
                        isActive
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
                  className={`max-w-full truncate text-[10px] leading-tight tracking-[0.01em] ${
                    isActive
                      ? 'font-bold text-white'
                      : 'font-medium text-white/70'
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
  )
}
