import { Link } from 'react-router-dom'

export function LandingPage() {
  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
      <div className="max-w-lg w-full rounded-2xl bg-slate-900 border border-slate-800 p-8 shadow-xl text-center space-y-5">
        <h1 className="text-3xl font-bold tracking-tight text-white">Ledgino</h1>
        <p className="text-sm text-slate-400">
          Meja Kerja Rekonsiliasi Mutasi &amp; Alokasi Kuota Pre-Order UMKM Kuliner.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link
            to="/login"
            className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-500"
          >
            Masuk
          </Link>
          <Link
            to="/preview"
            className="rounded-lg border border-slate-700 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-800"
          >
            Tinjauan Baca-Saja
          </Link>
        </div>
      </div>
    </main>
  )
}
