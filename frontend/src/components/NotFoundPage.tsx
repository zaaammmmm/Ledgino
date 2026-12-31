import { useEffect } from 'react'
import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { isAuthenticated } from '@/lib/auth'
import { BrandMark } from './BrandMark'
import { NotFoundIsoVisual } from './NotFoundIsoVisual'

export function NotFoundPage() {
  const authenticated = isAuthenticated()
  const primaryRoute = authenticated
    ? { path: '/dashboard', label: 'Kembali ke Dashboard' }
    : { path: '/', label: 'Kembali ke Beranda' }

  useEffect(() => {
    document.title = 'Halaman Tidak Ditemukan | Ledgino'
    return () => {
      document.title = 'Ledgino'
    }
  }, [])

  return (
    <div className="landing-font-unified relative flex min-h-dvh flex-col bg-canvas text-ink">
      <header className="mx-auto flex w-full max-w-6xl items-center px-5 pt-[calc(1.25rem+env(safe-area-inset-top,0px))] pb-2 sm:px-8 sm:pt-8">
        <Link
          to={primaryRoute.path}
          aria-label="Ledgino — Beranda"
          className="inline-flex min-h-11 items-center no-underline"
        >
          <BrandMark tone="light" size="sm" />
        </Link>
      </header>

      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center px-5 pb-[calc(3rem+env(safe-area-inset-bottom,0px))] text-center sm:px-8">
        <section
          aria-labelledby="not-found-heading"
          className="flex w-full flex-col items-center"
        >
          <NotFoundIsoVisual />

          <div className="mt-4 space-y-2.5">
            <h1
              id="not-found-heading"
              className="font-display text-3xl sm:text-[2.4rem] font-bold leading-[1.12] tracking-[-0.03em] text-ink"
            >
              Halaman tidak ditemukan.
            </h1>
            <p className="mx-auto max-w-[40ch] text-sm sm:text-base leading-relaxed text-ink-muted">
              Tautan yang Anda buka tidak tersedia di Ledgino.
            </p>
          </div>

          <div className="pt-7">
            <Link
              to={primaryRoute.path}
              className="nav-btn-wipe t-press inline-flex min-h-12 items-center gap-2.5 rounded-full bg-ink px-6 text-sm font-semibold text-white no-underline"
            >
              <span>{primaryRoute.label}</span>
              <ArrowRight
                className="nav-btn-arrow size-4 shrink-0"
                strokeWidth={2}
                aria-hidden="true"
              />
            </Link>
          </div>
        </section>
      </main>
    </div>
  )
}
