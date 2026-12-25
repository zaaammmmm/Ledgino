import { useNavigate } from 'react-router-dom'
import { clearToken } from '../lib/auth'

export function WorkspacePage() {
  const navigate = useNavigate()

  function handleLogout() {
    clearToken()
    navigate('/login', { replace: true })
  }

  return (
    <main className="min-h-dvh bg-[#f5f5f4] text-[#0d2e30] flex items-center justify-center p-6">
      <div className="max-w-md w-full rounded-[25px] bg-white p-8 shadow-[0_8px_50px_rgba(0,0,0,0.05)] space-y-4 text-center">
        <h1 className="text-2xl font-bold text-[#0d2e30]">
          Meja Kerja 3-Panel
        </h1>
        <p className="text-sm text-[#4f6364]">Rute terproteksi /workspace.</p>
        <button
          type="button"
          onClick={handleLogout}
          className="pill-bounce min-h-11 cursor-pointer rounded-full bg-[#0d2e30] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#092123]"
        >
          Keluar
        </button>
      </div>
    </main>
  )
}
