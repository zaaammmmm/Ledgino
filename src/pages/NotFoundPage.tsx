import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { PublicHeader } from '../components/PublicHeader'

export function NotFoundPage() {
  useEffect(() => {
    document.title = 'Halaman Tidak Ditemukan | Ledgino'
    return () => {
      document.title = 'Ledgino'
    }
  }, [])

  return (
    <div className="min-h-dvh bg-canvas text-ink flex flex-col">
      <PublicHeader />

      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center px-4 py-16 text-center space-y-5">
        <span className="rounded-[6px] border border-hairline bg-surface px-3 py-1 font-mono text-xs font-semibold text-ink-muted">
          404
        </span>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-ink">
          Halaman tidak ditemukan
        </h1>
        <p className="text-base text-ink-muted leading-relaxed">
          Tautan yang Anda buka tidak tersedia pada rute Ledgino. Kembali ke
          beranda publik atau lanjutkan ke Beranda Operasional.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            to="/"
            className="inline-flex min-h-12 items-center justify-center rounded-[10px] border border-input-border bg-surface px-5 py-2.5 text-sm font-semibold text-ink hover:bg-subtle"
          >
            Kembali ke Beranda Publik
          </Link>
          <Link
            to="/dashboard"
            className="inline-flex min-h-12 items-center justify-center rounded-[10px] bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover"
          >
            Buka Beranda Aplikasi
          </Link>
        </div>
      </main>
    </div>
  )
}
