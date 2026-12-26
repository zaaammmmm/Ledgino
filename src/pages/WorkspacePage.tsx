import { useEffect, useState } from 'react'
import { AlertTriangle, LogOut, PanelLeft, RefreshCw } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { AgentTracePanel } from '../components/AgentTracePanel/AgentTracePanel'
import { OutputTabsPanel } from '../components/OutputTabsPanel/OutputTabsPanel'
import { QuotaGaugeCard } from '../components/Workspace/QuotaGaugeCard'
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
  const [tabletDrawerOpen, setTabletDrawerOpen] = useState(false)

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
  const chatsCount = workspace?.chats.length ?? 0
  const auditCount = workspace?.audit_logs.length ?? 0
  const stocks = workspace?.stocks ?? []

  return (
    <div className="min-h-dvh bg-canvas text-navy flex">
      {/* Floating dark vertical rail (Desktop >= 1200px) */}
      <aside
        data-surface="dark"
        aria-label="Navigasi Samping Meja Kerja"
        className="hidden xl:flex xl:flex-col xl:justify-between sticky top-4 m-4 mr-0 h-[calc(100dvh-2rem)] w-48 shrink-0 rounded-[24px] bg-navy p-4 text-white"
      >
        <div className="space-y-6">
          <Link
            to="/"
            className="inline-flex min-h-11 items-center px-2 font-display text-lg font-bold tracking-[-0.02em] text-cream no-underline"
          >
            Ledgino
          </Link>

          <nav aria-label="Rute Aplikasi" className="space-y-1.5">
            <Link
              to="/dashboard"
              aria-current="page"
              className="flex min-h-11 items-center rounded-full bg-cream px-4 py-2 text-sm font-semibold text-navy"
            >
              Meja Kerja
            </Link>
            <Link
              to="/preview"
              className="flex min-h-11 items-center rounded-full px-4 py-2 text-sm font-medium text-white/90 transition-colors hover:bg-navy-soft"
            >
              Tinjauan Publik
            </Link>
            <Link
              to="/"
              className="flex min-h-11 items-center rounded-full px-4 py-2 text-sm font-medium text-white/90 transition-colors hover:bg-navy-soft"
            >
              Beranda
            </Link>
          </nav>
        </div>

        <button
          type="button"
          onClick={() => void handleLogout()}
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-crimson px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-maroon"
        >
          <LogOut className="size-4" aria-hidden="true" />
          Keluar
        </button>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header
          data-surface="dark"
          className="bg-navy text-white xl:mx-6 xl:mt-4 xl:rounded-[22px]"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex min-w-0 flex-wrap items-center gap-2.5">
              <span className="font-display text-base font-bold text-cream xl:hidden">
                Ledgino
              </span>
              <h1 className="text-base sm:text-lg font-bold tracking-[-0.02em] text-white">
                Dapur Kebuli Ibu Sari
              </h1>
              <span className="rounded bg-cream px-2.5 py-0.5 text-[11px] font-semibold text-navy">
                [AKUN DEMO SINTETIS]
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 tabular-nums">
              <button
                type="button"
                aria-expanded={tabletDrawerOpen}
                aria-controls="left-source-panel"
                onClick={() => setTabletDrawerOpen((prev) => !prev)}
                className="hidden md:inline-flex xl:hidden min-h-11 items-center gap-1.5 rounded-full bg-white/15 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/25"
              >
                <PanelLeft className="size-3.5" aria-hidden="true" />
                {tabletDrawerOpen ? 'Tutup Inbox & Stok' : 'Buka Inbox & Stok'}
              </button>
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
                className="inline-flex xl:hidden min-h-11 items-center gap-1.5 rounded-full bg-crimson px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-maroon"
              >
                <LogOut className="size-3.5" aria-hidden="true" />
                Keluar
              </button>
            </div>
          </div>
        </header>

        {/* Mobile segmented panel switcher (< 768px) */}
        <nav
          aria-label="Pemilih Panel Meja Kerja"
          className="px-4 pt-4 md:hidden"
        >
          <div className="grid w-full grid-cols-3 gap-1.5 rounded-full border border-navy/14 bg-surface p-1.5">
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
                className={`min-h-11 rounded-full px-2.5 py-2 text-xs font-semibold transition-colors ${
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

        <main className="flex flex-1 flex-col gap-5 p-4 sm:p-6">
          {isLoading && (
            <div
              aria-live="polite"
              className="rounded-[12px] border border-navy/14 bg-surface px-4 py-2.5 text-xs font-medium text-navy-muted"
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

          {/* Corbel KPI Contrast Row + Quota Gauge */}
          <section
            aria-label="Ringkasan Metrik Meja Kerja"
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5"
          >
            <div className="rounded-[22px] bg-navy p-4 sm:p-5 text-white tabular-nums">
              <p className="text-xs font-medium text-cream/85">
                Langkah &amp; Token Agen
              </p>
              <p className="mt-1.5 font-display text-2xl font-bold text-white">
                {latestRun?.steps_taken ?? 0} / 6
              </p>
              <p className="mt-1 text-xs text-cream/80">
                {(latestRun?.total_tokens ?? 0).toLocaleString('id-ID')} token
              </p>
            </div>

            <div className="rounded-[22px] border border-navy/14 bg-surface p-4 sm:p-5 tabular-nums">
              <p className="text-xs font-medium text-navy-muted">
                Antrean Inbox Masuk
              </p>
              <p className="mt-1.5 font-display text-2xl font-bold text-navy">
                {chatsCount}
              </p>
              <p className="mt-1 text-xs text-navy-muted">
                {stocks.length} slot stok aktif
              </p>
            </div>

            <div className="rounded-[22px] border border-navy/14 bg-cream p-4 sm:p-5 tabular-nums">
              <p className="text-xs font-medium text-navy-muted">
                Menunggu Persetujuan HITL
              </p>
              <p className="mt-1.5 font-display text-2xl font-bold text-navy">
                {pendingCount}
              </p>
              <p className="mt-1 text-xs text-navy-muted">
                Perlu konfirmasi pemilik
              </p>
            </div>

            <div className="rounded-[22px] border border-navy/14 bg-surface p-4 sm:p-5 tabular-nums">
              <p className="text-xs font-medium text-navy-muted">
                Keputusan Teraudit
              </p>
              <p className="mt-1.5 font-display text-2xl font-bold text-navy">
                {auditCount}
              </p>
              <p className="mt-1 text-xs text-navy-muted">
                Terekam di executed_orders_audit
              </p>
            </div>

            <div className="sm:col-span-2 lg:col-span-1">
              <QuotaGaugeCard stocks={stocks} />
            </div>
          </section>

          {/* Tablet collapsible left drawer */}
          {tabletDrawerOpen && (
            <section
              id="left-source-panel"
              aria-label="Laci Panel Kiri Inbox dan Stok"
              className="hidden md:block xl:hidden rounded-[22px] border border-navy/14 bg-cream p-5 space-y-2"
            >
              <h2 className="text-base font-bold text-navy">
                Inbox, Mutasi &amp; Stok Dapur
              </h2>
              <p className="text-sm text-navy-muted">
                Ringkasan sumber data saat ini:{' '}
                <span className="font-semibold tabular-nums text-navy">
                  {chatsCount} chat · {stocks.length} stok
                </span>
                .
              </p>
            </section>
          )}

          {/* 3-Panel Grid: 1-col mobile, 2-col tablet, 3-col desktop */}
          <div className="grid flex-1 grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-[30fr_34fr_36fr]">
            <section
              aria-label="Panel Kiri Sumber Data Operasional"
              className={`rounded-[22px] border border-navy/14 bg-cream p-5 space-y-2 ${
                activePanel === 'left' ? 'block md:hidden xl:block' : 'hidden xl:block'
              }`}
            >
              <h2 className="text-base font-bold text-navy">
                Inbox, Mutasi &amp; Stok Dapur
              </h2>
              <p className="text-sm text-navy-muted">
                Slot Panel Kiri. Ringkasan saat ini:{' '}
                <span className="font-semibold tabular-nums text-navy">
                  {chatsCount} chat · {stocks.length} stok
                </span>
                .
              </p>
            </section>

            <div
              className={`min-w-0 ${
                activePanel === 'center' ? 'block' : 'hidden md:block'
              }`}
            >
              <AgentTracePanel
                key={latestRun?.id ?? 'no-run'}
                run={latestRun}
                onReloadWorkspace={handleReload}
              />
            </div>

            <div
              className={`min-w-0 space-y-5 ${
                activePanel === 'right' ? 'block' : 'hidden md:block'
              }`}
            >
              <section
                aria-label="Panel Kanan Atas Gerbang Persetujuan HITL"
                className="rounded-[22px] border border-navy/14 bg-surface p-4 sm:p-5 space-y-1.5"
              >
                <h2 className="text-base font-bold text-navy">
                  Gerbang Persetujuan Manusia (HITL)
                </h2>
                <p className="text-xs leading-relaxed text-navy-muted">
                  Menunggu persetujuan:{' '}
                  <span className="font-semibold tabular-nums text-navy">
                    {pendingCount} item
                  </span>
                  . Tidak ada keputusan yang menunggu persetujuan jika agen
                  belum dijalankan.
                </p>
              </section>

              <OutputTabsPanel
                tickets={workspace?.kitchen_tickets ?? []}
                auditLogs={workspace?.audit_logs ?? []}
                chats={workspace?.chats ?? []}
                onRefreshWorkspace={handleReload}
              />
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}
