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
    <div className="min-h-dvh bg-canvas text-navy flex flex-col">
      <header className="bg-navy text-white">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 flex-wrap items-center gap-2.5">
            <span className="font-display text-base font-bold tracking-[-0.02em] text-cream">
              Ledgino
            </span>
            <span aria-hidden="true" className="text-white/40">
              /
            </span>
            <h1 className="text-base sm:text-lg font-bold tracking-[-0.02em] text-white">
              Dapur Kebuli Ibu Sari
            </h1>
            <span className="rounded bg-cream px-2.5 py-0.5 text-[11px] font-semibold text-navy">
              [AKUN DEMO SINTETIS]
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 tabular-nums">
            <span className="rounded bg-white/15 px-3 py-1 text-xs font-semibold text-white">
              Langkah: {latestRun?.steps_taken ?? 0} / 6
            </span>
            <span className="rounded bg-white/15 px-3 py-1 text-xs font-semibold text-white">
              Token: {(latestRun?.total_tokens ?? 0).toLocaleString('id-ID')}
            </span>
            <button
              type="button"
              onClick={handleReload}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-white/15 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/25"
            >
              <RefreshCw className="size-3.5" aria-hidden="true" />
              Muat Ulang
            </button>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-crimson px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-maroon"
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
        <div className="grid w-full grid-cols-3 gap-1.5 rounded-full border border-navy/15 bg-white p-1.5">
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
              className={`min-h-11 rounded-full px-3 py-2 text-xs sm:text-sm font-semibold transition-colors ${
                activePanel === id
                  ? 'bg-navy text-white'
                  : 'text-navy hover:bg-sky-tint'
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
            className="rounded-[12px] border border-navy/15 bg-white px-4 py-2.5 text-xs font-medium text-navy-muted"
          >
            Memuat data meja kerja...
          </div>
        )}

        {!isLoading && errorMessage && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-maroon bg-danger-tint px-5 py-3.5 text-sm text-maroon"
          >
            <p className="flex items-start gap-2">
              <AlertTriangle
                className="mt-0.5 size-4 shrink-0"
                aria-hidden="true"
              />
              <span>{errorMessage}</span>
            </p>
            <button
              type="button"
              onClick={handleReload}
              className="min-h-11 rounded-[12px] bg-maroon px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-maroon-dark"
            >
              Coba Lagi
            </button>
          </div>
        )}

        <div className="grid flex-1 grid-cols-1 gap-6 xl:grid-cols-[30fr_34fr_36fr]">
          <section
            aria-label="Panel Kiri Sumber Data Operasional"
            className={`rounded-[24px] border border-navy/15 bg-cream p-5 space-y-2 ${
              activePanel === 'left' ? 'block' : 'hidden xl:block'
            }`}
          >
            <h2 className="text-base font-bold text-navy">
              Inbox, Mutasi &amp; Stok Dapur
            </h2>
            <p className="text-sm text-navy-muted">
              Slot Panel Kiri. Ringkasan saat ini:{' '}
              <span className="font-semibold tabular-nums text-navy">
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
            className={`rounded-[24px] border border-navy/15 bg-white p-5 space-y-2 ${
              activePanel === 'right' ? 'block' : 'hidden xl:block'
            }`}
          >
            <h2 className="text-base font-bold text-navy">
              Gerbang HITL &amp; 4 Tab Luaran
            </h2>
            <p className="text-sm text-navy-muted">
              Slot Panel Kanan (#21). Menunggu persetujuan:{' '}
              <span className="font-semibold tabular-nums text-navy">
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
