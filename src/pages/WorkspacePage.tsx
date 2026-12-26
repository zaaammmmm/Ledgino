import { useEffect, useState } from 'react'
import { AlertTriangle, LogOut, RefreshCw } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { AgentTracePanel } from '../components/AgentTracePanel/AgentTracePanel'
import { clearToken } from '../lib/auth'
import { apiFetch } from '../lib/http'
import type { WorkspaceStateResponse } from '../types/api'

type MobilePanel = 'left' | 'center' | 'right'

export function WorkspacePage() {
  const navigate = useNavigate()
  const [workspace, setWorkspace] = useState<WorkspaceStateResponse | null>(
    null,
  )
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [activePanel, setActivePanel] = useState<MobilePanel>('center')

  function handleReload() {
    setIsLoading(true)
    setErrorMessage(null)
    setReloadKey((k) => k + 1)
  }

  async function handleLogout() {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' })
    } catch {
      // Tetap bersihkan sesi lokal walau server offline.
    } finally {
      clearToken()
      navigate('/login', { replace: true })
    }
  }

  useEffect(() => {
    document.title = 'Meja Kerja | Ledgino'
    let cancelled = false

    apiFetch<WorkspaceStateResponse>('/api/workspace/state')
      .then((data) => {
        if (cancelled) return
        setWorkspace(data)
      })
      .catch((err: unknown) => {
        if (cancelled) return
        setErrorMessage(
          err instanceof Error
            ? `Gagal memuat data meja kerja (${err.message}).`
            : 'Gagal memuat data meja kerja dari server.',
        )
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })

    return () => {
      cancelled = true
      document.title = 'Ledgino'
    }
  }, [reloadKey])

  const latestRun = workspace?.latest_run ?? null
  const pendingCount = workspace?.pending_approvals.length ?? 0

  return (
    <div className="min-h-dvh bg-[#f5f5f4] text-[#0d2e30] flex flex-col">
      <header className="border-b border-[#627778]/20 bg-white">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 flex-wrap items-center gap-2.5">
            <span
              aria-hidden="true"
              className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-[#00b72b] text-[#0d2e30] font-bold text-sm"
            >
              L
            </span>
            <h1 className="text-base sm:text-lg font-bold tracking-[-0.02em] text-[#0d2e30]">
              Dapur Kebuli Ibu Sari
            </h1>
            <span className="rounded-full bg-[#e6e6e3] px-3 py-0.5 font-mono text-[11px] font-semibold text-[#0d2e30]">
              [AKUN DEMO SINTETIS]
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-[#f5f5f4] px-3 py-1 font-mono text-xs font-semibold tabular-nums text-[#0d2e30]">
              Langkah: {latestRun?.steps_taken ?? 0} / 6
            </span>
            <span className="rounded-full bg-[#f5f5f4] px-3 py-1 font-mono text-xs font-semibold tabular-nums text-[#0d2e30]">
              Token: {(latestRun?.total_tokens ?? 0).toLocaleString('id-ID')}
            </span>
            <button
              type="button"
              onClick={handleReload}
              className="pill-bounce inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full bg-[#e6e6e3] px-4 py-2 text-xs font-semibold text-[#0d2e30] hover:bg-[#dadbda]"
            >
              <RefreshCw className="size-3.5" aria-hidden="true" />
              Muat Ulang
            </button>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="pill-bounce inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full bg-[#0d2e30] px-4 py-2 text-xs font-semibold text-white hover:bg-[#092123]"
            >
              <LogOut className="size-3.5" aria-hidden="true" />
              Keluar
            </button>
          </div>
        </div>
      </header>

      <nav
        aria-label="Pemilih Panel Meja Kerja"
        className="mx-auto flex w-full max-w-[1600px] px-4 pt-4 xl:hidden"
      >
        <div className="grid w-full grid-cols-3 gap-1.5 rounded-full bg-[#e4e6e5] p-1.5">
          {(
            [
              ['left', 'Inbox & Stok'],
              ['center', 'Jejak Agen'],
              ['right', `Persetujuan (${pendingCount})`],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-pressed={activePanel === id}
              onClick={() => setActivePanel(id)}
              className={`min-h-11 cursor-pointer rounded-full px-3 py-2 text-xs sm:text-sm font-semibold transition-colors ${
                activePanel === id
                  ? 'bg-[#0d2e30] text-white'
                  : 'text-[#0d2e30] hover:bg-white/70'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </nav>

      <main className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col gap-4 p-4 sm:p-6">
        {isLoading && (
          <div
            aria-live="polite"
            className="rounded-full bg-white px-5 py-2.5 text-xs font-medium text-[#4f6364]"
          >
            Memuat data meja kerja...
          </div>
        )}

        {!isLoading && errorMessage && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] bg-[#fef2f2] px-5 py-3.5 text-sm text-[#991b1b]"
          >
            <p className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>{errorMessage}</span>
            </p>
            <button
              type="button"
              onClick={handleReload}
              className="pill-bounce min-h-11 cursor-pointer rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#991b1b] ring-1 ring-inset ring-[#991b1b]/30 hover:bg-[#fee2e2]"
            >
              Coba Lagi
            </button>
          </div>
        )}

        <div className="grid flex-1 grid-cols-1 gap-5 xl:grid-cols-[30fr_34fr_36fr]">
          <section
            aria-label="Panel Kiri Sumber Data Operasional"
            className={`rounded-[25px] bg-white p-5 space-y-2 ${
              activePanel === 'left' ? 'block' : 'hidden xl:block'
            }`}
          >
            <h2 className="text-base font-bold text-[#0d2e30]">
              Inbox, Mutasi &amp; Stok Dapur
            </h2>
            <p className="text-sm text-[#4f6364]">
              Slot Panel Kiri. Ringkasan saat ini:{' '}
              <span className="font-mono tabular-nums text-[#0d2e30]">
                {workspace?.chats.length ?? 0} chat ·{' '}
                {workspace?.stocks.length ?? 0} stok
              </span>
              .
            </p>
          </section>

          <div
            className={`min-w-0 ${
              activePanel === 'center' ? 'block' : 'hidden xl:block'
            }`}
          >
            <AgentTracePanel
              key={latestRun?.id ?? 'no-run'}
              run={latestRun}
              onReloadWorkspace={handleReload}
            />
          </div>

          <section
            aria-label="Panel Kanan Keputusan dan Luaran"
            className={`rounded-[25px] bg-white p-5 space-y-2 ${
              activePanel === 'right' ? 'block' : 'hidden xl:block'
            }`}
          >
            <h2 className="text-base font-bold text-[#0d2e30]">
              Gerbang HITL &amp; 4 Tab Luaran
            </h2>
            <p className="text-sm text-[#4f6364]">
              Slot Panel Kanan (#21). Menunggu persetujuan:{' '}
              <span className="font-mono tabular-nums text-[#0d2e30]">
                {pendingCount} item · {workspace?.audit_logs.length ?? 0} audit
              </span>
              .
            </p>
          </section>
        </div>
      </main>
    </div>
  )
}
