import { useEffect } from 'react'
import { OutputTabsPanel } from '../components/OutputTabsPanel/OutputTabsPanel'
import { useWorkspace } from '../context/workspace-context'

export function ReportsPage() {
  const { workspace, isLoading, errorMessage, refreshWorkspace } =
    useWorkspace()

  useEffect(() => {
    document.title = 'Rekap | Ledgino'
    return () => {
      document.title = 'Ledgino'
    }
  }, [])

  return (
    <div className="space-y-5">
      <header className="space-y-1">
        <h1 className="text-[clamp(1.5rem,2.2vw,1.875rem)] font-bold leading-tight tracking-[-0.02em] text-ink">
          Rekap Dapur &amp; Riwayat
        </h1>
        <p className="text-sm text-ink-muted">
          Bon siap masak, balasan pesan ke pembeli, berkas bukti PDF, dan
          catatan keputusan Anda.
        </p>
      </header>

      {isLoading && !workspace && (
        <div
          aria-live="polite"
          className="rounded-[14px] border border-hairline bg-surface px-4 py-3 text-sm text-ink-muted"
        >
          Memuat rekap dapur...
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-risk-border bg-risk-bg px-4 py-3.5 text-sm text-risk"
        >
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={refreshWorkspace}
            className="min-h-11 rounded-[10px] bg-risk px-4 py-2 text-xs font-semibold text-white hover:bg-risk-hover"
          >
            Muat Ulang
          </button>
        </div>
      )}

      <OutputTabsPanel
        tickets={workspace?.kitchen_tickets ?? []}
        auditLogs={workspace?.audit_logs ?? []}
        chats={workspace?.chats ?? []}
        onRefreshWorkspace={refreshWorkspace}
      />
    </div>
  )
}
