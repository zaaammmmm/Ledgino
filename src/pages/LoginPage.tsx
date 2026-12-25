import { Link, Navigate } from 'react-router-dom'
import { isAuthenticated } from '../lib/auth'

export function LoginPage() {
  if (isAuthenticated()) {
    return <Navigate to="/workspace" replace />
  }

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
      <div className="max-w-md w-full rounded-2xl bg-slate-900 border border-slate-800 p-8 shadow-xl space-y-4 text-center">
        <h1 className="text-2xl font-bold text-white">Masuk ke Ledgino</h1>
        <p className="text-sm text-slate-400">Placeholder halaman /login (#7).</p>
        <div className="flex justify-center gap-4 text-sm">
          <Link to="/preview" className="text-emerald-400 hover:underline">
            Buka /preview
          </Link>
          <Link to="/" className="text-slate-400 hover:underline">
            Kembali ke Beranda
          </Link>
        </div>
      </div>
    </main>
  )
}
