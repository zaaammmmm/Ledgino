import { useEffect, useMemo, useState } from 'react'
import type { CSSProperties } from 'react'
import {
  ChefHat,
  FileWarning,
  History,
  MessageSquareCheck,
} from 'lucide-react'
import {
  OutputTabsPanel,
  type OutputFilterId,
} from './output-tabs/OutputTabsPanel'
import { CountUpNumber } from '@/components/ui/CountUpNumber'
import { ReportsSkeleton } from '@/components/ui/SectionSkeletons'
import { useWorkspace } from '@/hooks/useWorkspace'

export function ReportsPage() {
  const { workspace, isLoading, errorMessage, refreshWorkspace } =
    useWorkspace()
  const [activeFilter, setActiveFilter] = useState<OutputFilterId>('all')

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
    tab: Exclude<OutputFilterId, 'all'>
    title: string
    count: number
    unit: string
    sub: string
    icon: typeof ChefHat
    badgeClass: string
    activeBorderClass: string
    activeBgClass: string
    valueClass: string
  }> = [
    {
      tab: 'tickets',
      title: 'Tiket Masak',
      count: tickets.length,
      unit: 'tiket',
      sub: `${stats.totalBoxes} box masuk dapur`,
      icon: ChefHat,
      badgeClass: 'border-wait-border bg-wait-bg text-wait',
      activeBorderClass: 'border-wait',
      activeBgClass: 'bg-wait-bg/45',
      valueClass: 'text-ink',
    },
    {
      tab: 'outbox',
      title: 'Pesan Terkirim',
      count: auditLogs.length,
      unit: 'pesan',
      sub:
        stats.failedOutbox > 0
          ? `${stats.failedOutbox} gagal kirim`
          : 'Semua balasan tercatat',
      icon: MessageSquareCheck,
      badgeClass:
        stats.failedOutbox > 0
          ? 'border-risk-border bg-risk-bg text-risk'
          : 'border-accent/25 bg-accent-soft text-accent',
      activeBorderClass:
        stats.failedOutbox > 0 ? 'border-risk' : 'border-accent',
      activeBgClass:
        stats.failedOutbox > 0 ? 'bg-risk-bg/50' : 'bg-accent-soft/35',
      valueClass: stats.failedOutbox > 0 ? 'text-risk' : 'text-ink',
    },
    {
      tab: 'iasc',
      title: 'Bukti PDF',
      count: stats.iascReady,
      unit: 'berkas',
      sub:
        stats.iascReady > 0 ? 'Siap diunduh' : 'Belum ada laporan',
      icon: FileWarning,
      badgeClass: 'border-risk-border bg-risk-bg text-risk',
      activeBorderClass: 'border-risk',
      activeBgClass: 'bg-risk-bg/50',
      valueClass: stats.iascReady > 0 ? 'text-risk' : 'text-ink',
    },
    {
      tab: 'audit',
      title: 'Jejak Putusan',
      count: auditLogs.length,
      unit: 'riwayat',
      sub:
        stats.editedByHuman > 0
          ? `${stats.editedByHuman} diubah pemilik`
          : 'Tercatat transparan',
      icon: History,
      badgeClass: 'border-safe-border bg-safe-bg text-safe',
      activeBorderClass: 'border-safe',
      activeBgClass: 'bg-safe-bg/45',
      valueClass: 'text-ink',
    },
  ]

  return (
    <div className="space-y-4 lg:space-y-6 text-left">
      {/* 1. Page Header */}
      <header className="space-y-1 border-b border-hairline pb-4 lg:pb-6">
        <h1 className="font-sans text-[clamp(1.65rem,3.4vw,2.65rem)] font-bold leading-[1.08] tracking-[-0.03em] text-ink text-balance">
          Rekap Dapur &amp; Berkas Bukti.
        </h1>
        <p className="max-w-[54ch] text-xs sm:text-base font-medium text-ink-muted leading-relaxed">
          Saring rekap di bawah untuk melihat tiket masak, pesan terkirim, bukti PDF, atau jejak putusan.
        </p>
      </header>

      {isLoading ? (
        <ReportsSkeleton />
      ) : (
        <>
      {/* 2. Distinct Color-Coded Section Cards (2x2 thumb grid on mobile, 4-col on desktop) */}
      <section
        data-tour="reports-summary"
        aria-label="Ringkasan Cepat Rekap"
        className="grid grid-cols-2 gap-2 sm:gap-4 lg:grid-cols-4"
      >
        {summaryCards.map((card, idx) => {
          const Icon = card.icon
          const isSelected = activeFilter === card.tab
          return (
            <button
              key={card.tab}
              type="button"
              aria-pressed={isSelected}
              onClick={() =>
                setActiveFilter((prev) => (prev === card.tab ? 'all' : card.tab))
              }
              style={{ '--stagger-i': idx } as CSSProperties}
              className={`t-stagger-item t-press flex flex-col justify-between gap-3 rounded-[18px] sm:rounded-[20px] border p-4 text-left ${
                isSelected
                  ? `${card.activeBorderClass} ${card.activeBgClass} shadow-[0_3px_0_rgba(15,23,42,0.1)]`
                  : 'border-hairline bg-surface hover:border-ink/30'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  aria-hidden="true"
                  className={`flex size-9 shrink-0 items-center justify-center rounded-[12px] border ${card.badgeClass}`}
                >
                  <Icon className="size-4" strokeWidth={2} />
                </span>
                {isSelected && (
                  <span className="rounded-full bg-ink px-2 py-0.5 text-[10px] font-bold text-white">
                    Difilter
                  </span>
                )}
              </div>

              <div className="space-y-0.5">
                <span className="block truncate text-xs font-bold text-ink">
                  {card.title}
                </span>
                <p
                  className={`font-sans text-xl sm:text-2xl font-bold leading-tight tracking-[-0.02em] tabular-nums ${card.valueClass}`}
                >
                  <CountUpNumber value={card.count} />{' '}
                  <span className="text-xs sm:text-sm font-semibold text-ink-muted">
                    {card.unit}
                  </span>
                </p>
                <p className="truncate text-[11px] font-medium text-ink-muted">
                  {card.sub}
                </p>
              </div>
            </button>
          )
        })}
      </section>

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

      {/* 3. Controlled Output Filter Panel */}
      <OutputTabsPanel
        tickets={tickets}
        auditLogs={auditLogs}
        chats={chats}
        activeTab={activeFilter}
        onTabChange={setActiveFilter}
        onRefreshWorkspace={refreshWorkspace}
      />
        </>
      )}
    </div>
  )
}
