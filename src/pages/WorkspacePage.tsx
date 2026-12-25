import { useNavigate } from 'react-router-dom'
import { clearToken } from '../lib/auth'

export function WorkspacePage() {
  const navigate = useNavigate()

  function handleLogout() {
    clearToken()
    navigate('/login', { replace: true })
  }

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
      <div className="max-w-md w-full rounded-2xl bg-slate-900 border border-slate-800 p-8 shadow-xl space-y-4 text-center">
        <h1 className="text-2xl font-bold text-white">Meja Kerja 3-Panel</h1>
        <p className="text-sm text-slate-400">Rute terproteksi /workspace.</p>
        <button
          type="button"
          onClick={handleLogout}
          className="rounded-lg border border-slate-700 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-800"
        >
          Keluar
        </button>
      </div>
    </main>
  )
}
