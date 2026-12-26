import { Link, useLocation } from 'react-router-dom'

export function PublicHeader() {
  const { pathname } = useLocation()

  const navItems = [
    { to: '/', label: 'Beranda' },
    { to: '/preview', label: 'Tinjauan' },
    { to: '/dashboard', label: 'Meja Kerja' },
  ]

  return (
    <header className="z-30 border-b border-[#0C324A]/12 bg-white sm:sticky sm:top-0">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link
          to="/"
          className="inline-flex min-h-11 items-center gap-2.5 text-[#0C324A] no-underline"
        >
          <span
            aria-hidden="true"
            className="inline-flex size-9 items-center justify-center rounded-[10px] bg-[#0C324A] text-[#FEF1D5]"
          >
            <svg viewBox="0 0 20 20" className="size-5" fill="none">
              <path
                d="M4.5 5.5H15.5M4.5 10H11.5M4.5 14.5H9.5M12.5 14L14.2 15.7L17 12.2"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <span className="font-display text-lg font-bold tracking-[-0.02em]">
            Ledgino
          </span>
        </Link>

        <nav
          aria-label="Navigasi Utama"
          className="order-3 flex w-full items-center justify-center sm:order-2 sm:w-auto"
        >
          <div className="inline-flex items-center gap-1 rounded-full border border-[#0C324A]/12 bg-[#F8F9FA] p-1">
            {navItems.map((item) => {
              const isActive = pathname === item.to
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  aria-current={isActive ? 'page' : undefined}
                  className={`inline-flex min-h-10 items-center justify-center rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#0C324A] text-white'
                      : 'text-[#0C324A] hover:bg-[#EBF3F8]'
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
            className="inline-flex min-h-11 items-center justify-center rounded-full bg-[#C11720] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#7A070B]"
          >
            Masuk Akun Demo
          </Link>
        </div>
      </div>
    </header>
  )
}
