import { Link, useLocation } from 'react-router-dom'

export function PublicHeader() {
  const { pathname } = useLocation()

  return (
    <header className="sticky top-0 z-20 border-b-2 border-double border-[#78716C]/70 bg-[#FAF8F5]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link
          to="/"
          className="inline-flex min-h-11 items-center gap-2.5 text-[#1C1917] no-underline"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 28 28"
            className="size-7 shrink-0 text-[#166534]"
            fill="none"
          >
            <rect
              x="2"
              y="3"
              width="24"
              height="22"
              rx="3"
              stroke="currentColor"
              strokeWidth="2"
            />
            <path
              d="M7 9.5H21M7 13.5H16M7 18.5H13M16.5 18.5L18.5 20.5L22 16.5"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span className="text-lg font-extrabold tracking-tight">Ledgino</span>
        </Link>

        <nav
          aria-label="Navigasi Publik"
          className="flex flex-wrap items-center gap-2"
        >
          <Link
            to="/preview"
            aria-current={pathname === '/preview' ? 'page' : undefined}
            className={`inline-flex min-h-11 items-center justify-center rounded px-3.5 py-2 text-sm font-semibold transition-colors ${
              pathname === '/preview'
                ? 'border border-[#1C1917] bg-[#1C1917] text-white'
                : 'border border-[#78716C] bg-white text-[#1C1917] hover:bg-[#F3EFE8]'
            }`}
          >
            Tinjauan Baca-Saja
          </Link>
          <Link
            to="/login"
            aria-current={pathname === '/login' ? 'page' : undefined}
            className={`inline-flex min-h-11 items-center justify-center rounded px-4 py-2 text-sm font-semibold transition-colors ${
              pathname === '/login'
                ? 'bg-[#14532D] text-white ring-2 ring-[#166534] ring-offset-2 ring-offset-[#FAF8F5]'
                : 'bg-[#166534] text-white hover:bg-[#14532D]'
            }`}
          >
            Masuk Meja Kerja
          </Link>
        </nav>
      </div>
    </header>
  )
}
