import { Link } from 'react-router-dom'

export function PreviewPage() {
  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
      <div className="max-w-md w-full rounded-2xl bg-slate-900 border border-slate-800 p-8 shadow-xl space-y-4 text-center">
        <h1 className="text-2xl font-bold text-white">Tinjauan Baca-Saja</h1>
        <p className="text-sm text-slate-400">Placeholder halaman /preview (#12).</p>
        <Link
          to="/login"
          className="inline-block rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-500"
        >
          Masuk dengan Akun Demo Juri
        </Link>
      </div>
    </main>
  )
}
