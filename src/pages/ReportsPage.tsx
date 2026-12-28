import { useEffect, useMemo, useState } from 'react'
import {
  ChefHat,
  FileWarning,
  History,
  MessageSquareCheck,
} from 'lucide-react'
import {
  OutputTabsPanel,
  type OutputTabId,
} from '../components/OutputTabsPanel/OutputTabsPanel'
import { useWorkspace } from '../context/workspace-context'

export function ReportsPage() {
  const { workspace, isLoading, errorMessage, refreshWorkspace } =
    useWorkspace()
  const [activeTab, setActiveTab] = useState<OutputTabId>('tickets')

  useEffect(() => {
    document.title = 'Laporan & Rekap | Ledgino'
    return () => {
      document.title = 'Ledgino'
    }
  }, [])

  const tickets = useMemo(
    () => workspace?.kitchen_tickets ?? [],
    [workspace?.kitchen_tickets],
  )
  const auditLogs = useMemo(
    () => workspace?.audit_logs ?? [],
    [workspace?.audit_logs],
  )
  const chats = useMemo(() => workspace?.chats ?? [], [workspace?.chats])

  const stats = useMemo(() => {
    const totalBoxes = tickets.reduce((s, t) => s + t.confirmed_qty, 0)
    const failedOutbox = auditLogs.filter(
      (a) => a.outbound_delivery_status === 'FAILED',
    ).length
    const iascReady = auditLogs.filter((a) => a.iasc_pdf_ready).length
    const editedByHuman = auditLogs.filter(
      (a) => a.decision_type === 'APPROVED_WITH_EDIT',
    ).length
    return { totalBoxes, failedOutbox, iascReady, editedByHuman }
  }, [tickets, auditLogs])

  const summaryCards: Array<{
    tab: OutputTabId
    title: string
    value: string
    sub: string
    icon: typeof ChefHat
    alert?: boolean
  }> = [
    {
      tab: 'tickets',
      title: 'Tiket Siap Masak',
      value: `${tickets.length} tiket`,
      sub: `${stats.totalBoxes} total box masuk dapur`,
      icon: ChefHat,
    },
    {
      tab: 'outbox',
      title: 'Pesan Terkirim',
      value: `${auditLogs.length} pesan`,
      sub:
        stats.failedOutbox > 0
          ? `${stats.failedOutbox} gagal kirim · perlu ulang`
          : 'Semua balasan tercatat rapi',
      icon: MessageSquareCheck,
      alert: stats.failedOutbox > 0,
    },
    {
      tab: 'iasc',
      title: 'Bukti PDF Siap Lapor',
      value: `${stats.iascReady} berkas`,
      sub:
        stats.iascReady > 0
          ? 'Siap diunduh untuk pelaporan'
          : 'Belum ada laporan penipuan',
      icon: FileWarning,
      alert: stats.iascReady > 0,
    },
    {
      tab: 'audit',
      title: 'Jejak Keputusan',
      value: `${auditLogs.length} riwayat`,
      sub:
        stats.editedByHuman > 0
          ? `${stats.editedByHuman} disesuaikan pemilik`
          : 'Semua tercatat transparan',
      icon: History,
    },
  ]

  return (
    <div className="space-y-6 text-left">
      {/* 1. Page Header */}
      <header className="space-y-1.5 border-b border-hairline pb-6">
        <h1 className="font-sans text-[clamp(1.85rem,3.4vw,2.65rem)] font-bold leading-[1.06] tracking-[-0.03em] text-ink text-balance">
          Rekap Dapur &amp; Berkas Bukti.
        </h1>
        <p className="max-w-[54ch] text-sm sm:text-base font-medium text-ink-muted leading-relaxed">
          Ketuk salah satu ringkasan di bawah untuk membuka bon masak, pesan terkirim, atau unduh bukti PDF.
        </p>
      </header>

      {/* 2. Tactile Clickable Summary Jump Strip */}
      <section
        aria-label="Ringkasan Cepat Rekap"
        className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4"
      >
        {summaryCards.map((card) => {
          const Icon = card.icon
          const isSelected = activeTab === card.tab
          return (
            <button
              key={card.tab}
              type="button"
              onClick={() => setActiveTab(card.tab)}
              className={`flex flex-col justify-between gap-3 rounded-[20px] border p-5 text-left transition-all active:translate-y-[1px] ${
                card.alert
                  ? isSelected
                    ? 'border-risk bg-risk-bg shadow-[0_3px_0_rgba(150,56,62,0.2)]'
                    : 'border-risk-border bg-risk-bg/70 hover:border-risk'
                  : isSelected
                    ? 'border-ink bg-surface shadow-[0_3px_0_rgba(15,23,42,0.14)]'
                    : 'border-hairline bg-surface hover:border-ink/35'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`text-xs font-semibold ${
                    card.alert ? 'text-risk' : 'text-ink-muted'
                  }`}
                >
                  {card.title}
                </span>
                <Icon
                  className={`size-4 shrink-0 ${
                    card.alert
                      ? 'text-risk'
                      : isSelected
                        ? 'text-accent'
                        : 'text-ink-muted'
                  }`}
                  strokeWidth={1.85}
                  aria-hidden="true"
                />
              </div>

              <div>
                <p
                  className={`font-sans text-2xl font-bold tracking-[-0.02em] tabular-nums ${
                    card.alert ? 'text-risk' : 'text-ink'
                  }`}
                >
                  {card.value}
                </p>
                <p className="mt-0.5 text-xs font-medium text-ink-muted">
                  {card.sub}
                </p>
              </div>
            </button>
          )
        })}
      </section>

      {isLoading && !workspace && (
        <div
          aria-live="polite"
          className="rounded-[18px] border border-hairline bg-surface px-5 py-4 text-sm text-ink-muted"
        >
          Memuat rekap dapur...
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-[18px] border border-risk-border bg-risk-bg px-5 py-4 text-sm text-risk"
        >
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={refreshWorkspace}
            className="min-h-11 w-full sm:w-auto rounded-full bg-ink px-5 py-2 text-xs font-semibold text-white shadow-[0_2px_0_rgba(2,6,23,0.3)] active:translate-y-[1px] active:shadow-none transition-all whitespace-nowrap"
          >
            Muat Ulang
          </button>
        </div>
      )}

      {/* 3. Controlled Output Tabs Panel */}
      <OutputTabsPanel
        tickets={tickets}
        auditLogs={auditLogs}
        chats={chats}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onRefreshWorkspace={refreshWorkspace}
      />
    </div>
  )
}
