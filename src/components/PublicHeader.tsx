import { Link, useLocation } from 'react-router-dom'
import { BrandMark } from './BrandMark'

export function PublicHeader() {
  const { pathname } = useLocation()
  const isHome = pathname === '/'

  const sectionLinks = [
    { hash: '#masalah', label: 'Masalah' },
    { hash: '#cara-kerja', label: 'Cara Kerja' },
    { hash: '#alur-verifikasi', label: 'Alur Verifikasi' },
  ]

  return (
    <header className="z-30 border-b border-hairline bg-surface/95 backdrop-blur-xs sm:sticky sm:top-0">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link
          to="/"
          className="inline-flex min-h-11 items-center no-underline"
        >
          <BrandMark tone="light" />
        </Link>

        <nav
          aria-label="Navigasi Utama"
          className="order-3 flex w-full flex-wrap items-center justify-center gap-1 sm:order-2 sm:w-auto"
        >
          {sectionLinks.map((item) =>
            isHome ? (
              <a
                key={item.hash}
                href={item.hash}
                className="inline-flex min-h-11 items-center justify-center rounded-[10px] px-3.5 py-2 text-sm font-medium text-ink-muted transition-colors duration-150 hover:bg-subtle hover:text-ink"
              >
                {item.label}
              </a>
            ) : (
              <Link
                key={item.hash}
                to={`/${item.hash}`}
                className="inline-flex min-h-11 items-center justify-center rounded-[10px] px-3.5 py-2 text-sm font-medium text-ink-muted transition-colors duration-150 hover:bg-subtle hover:text-ink"
              >
                {item.label}
              </Link>
            ),
          )}

          <Link
            to="/preview"
            aria-current={pathname === '/preview' ? 'page' : undefined}
            className={`inline-flex min-h-11 items-center justify-center rounded-[10px] px-3.5 py-2 text-sm font-medium transition-colors duration-150 ${
              pathname === '/preview'
                ? 'bg-accent-soft font-semibold text-ink'
                : 'text-ink-muted hover:bg-subtle hover:text-ink'
            }`}
          >
            Tinjauan
          </Link>
        </nav>

        <div className="order-2 flex items-center gap-2 sm:order-3">
          <Link
            to="/login"
            aria-current={pathname === '/login' ? 'page' : undefined}
            className="inline-flex min-h-11 items-center justify-center rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white transition-all duration-200 hover:-translate-y-px hover:bg-ink-hover"
          >
            Coba Akun Demo
          </Link>
        </div>
      </div>
    </header>
  )
}
