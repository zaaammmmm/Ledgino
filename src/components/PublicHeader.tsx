import { Link, useLocation } from 'react-router-dom'

export function PublicHeader() {
  const { pathname } = useLocation()

  const navItems = [
    { to: '/', label: 'Beranda' },
    { to: '/preview', label: 'Tinjauan' },
    { to: '/dashboard', label: 'Meja Kerja' },
  ]

  return (
    <header className="z-30 border-b border-navy/14 bg-surface sm:sticky sm:top-0">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link
          to="/"
          className="inline-flex min-h-11 items-center font-display text-xl font-bold tracking-[-0.025em] text-navy no-underline"
        >
          Ledgino
        </Link>

        <nav
          aria-label="Navigasi Utama"
          className="order-3 flex w-full items-center justify-center sm:order-2 sm:w-auto"
        >
          <div className="inline-flex items-center gap-1 rounded-full border border-navy/14 bg-canvas p-1">
            {navItems.map((item) => {
              const isActive = pathname === item.to
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  aria-current={isActive ? 'page' : undefined}
                  className={`inline-flex min-h-11 items-center justify-center rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-navy text-white'
                      : 'text-navy hover:bg-sky-tint'
                  }`}
                >
                  {item.label}
                </Link>
              )
            })}
          </div>
        </nav>

        <div className="order-2 flex items-center gap-2 sm:order-3">
          <Link
            to="/login"
            aria-current={pathname === '/login' ? 'page' : undefined}
            className="inline-flex min-h-11 items-center justify-center rounded-full bg-crimson px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-maroon"
          >
            Masuk Akun Demo
          </Link>
        </div>
      </div>
    </header>
  )
}
