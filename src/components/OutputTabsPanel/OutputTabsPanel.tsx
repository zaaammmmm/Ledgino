import { useMemo, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import type {
  ExecutedOrderAudit,
  IncomingChatSummary,
  KitchenTicket,
} from '../../types/api'
import { AuditLogTab } from './AuditLogTab'
import { IascPdfTab } from './IascPdfTab'
import { KitchenTicketsTab } from './KitchenTicketsTab'
import { OutboxLogTab } from './OutboxLogTab'

export type OutputTabId = 'tickets' | 'outbox' | 'iasc' | 'audit'
const TAB_ORDER: OutputTabId[] = ['tickets', 'outbox', 'iasc', 'audit']

export interface OutputTabsPanelProps {
  tickets: KitchenTicket[]
  auditLogs: ExecutedOrderAudit[]
  chats: IncomingChatSummary[]
  onRefreshWorkspace?: () => void
}

export function OutputTabsPanel({
  tickets,
  auditLogs,
  chats,
  onRefreshWorkspace,
}: OutputTabsPanelProps) {
  const [activeTab, setActiveTab] = useState<OutputTabId>('tickets')
  const tabRefs = useRef<Record<OutputTabId, HTMLButtonElement | null>>({
    tickets: null,
    outbox: null,
    iasc: null,
    audit: null,
  })

  const chatsById = useMemo(
    () => new Map(chats.map((chat) => [chat.id, chat])),
    [chats],
  )
  const iascReadyCount = useMemo(
    () => auditLogs.filter((log) => log.iasc_pdf_ready).length,
    [auditLogs],
  )

  const tabs: Array<{ id: OutputTabId; label: string; count: number }> = [
    { id: 'tickets', label: 'Tiket Masak', count: tickets.length },
    { id: 'outbox', label: 'Pesan Terkirim', count: auditLogs.length },
    { id: 'iasc', label: 'Bukti PDF', count: iascReadyCount },
    { id: 'audit', label: 'Riwayat', count: auditLogs.length },
  ]

  function handleTabKeyDown(
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) {
    let nextIndex: number | null = null
    if (event.key === 'ArrowRight') {
      nextIndex = (index + 1) % TAB_ORDER.length
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (index - 1 + TAB_ORDER.length) % TAB_ORDER.length
    } else if (event.key === 'Home') {
      nextIndex = 0
    } else if (event.key === 'End') {
      nextIndex = TAB_ORDER.length - 1
    }

    if (nextIndex !== null) {
      event.preventDefault()
      const nextId = TAB_ORDER[nextIndex]
      setActiveTab(nextId)
      tabRefs.current[nextId]?.focus()
    }
  }

  return (
    <section
      aria-label="Tab Luaran Operasional"
      className="rounded-[14px] border border-hairline bg-surface p-5 sm:p-6 space-y-5"
    >
      <div
        role="tablist"
        aria-label="Kategori Laporan"
        className="flex flex-wrap gap-2 border-b border-hairline pb-4"
      >
        {tabs.map((tab, index) => {
          const isActive = activeTab === tab.id
          return (
            <button
              key={tab.id}
              ref={(el) => {
                tabRefs.current[tab.id] = el
              }}
              type="button"
              role="tab"
              tabIndex={isActive ? 0 : -1}
              aria-selected={isActive}
              aria-controls={`output-tabpanel-${tab.id}`}
              id={`output-tab-${tab.id}`}
              onClick={() => setActiveTab(tab.id)}
              onKeyDown={(e) => handleTabKeyDown(e, index)}
              className={`inline-flex min-h-11 items-center gap-2 rounded-[10px] border px-4 py-2 text-sm font-semibold transition-colors duration-150 ${
                isActive
                  ? 'border-accent bg-accent text-white'
                  : 'border-hairline bg-canvas text-ink-muted hover:bg-subtle hover:text-ink'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-2 py-0.5 font-mono text-xs tabular-nums ${
                  isActive
                    ? 'bg-white/20 text-white'
                    : 'bg-surface text-ink-muted'
                }`}
              >
                {tab.count}
              </span>
            </button>
          )
        })}
      </div>

      <div
        key={activeTab}
        role="tabpanel"
        id={`output-tabpanel-${activeTab}`}
        aria-labelledby={`output-tab-${activeTab}`}
        className="animate-page-enter"
      >
        {activeTab === 'tickets' && <KitchenTicketsTab tickets={tickets} />}
        {activeTab === 'outbox' && (
          <OutboxLogTab
            auditLogs={auditLogs}
            chatsById={chatsById}
            onRefreshWorkspace={onRefreshWorkspace}
          />
        )}
        {activeTab === 'iasc' && (
          <IascPdfTab auditLogs={auditLogs} chatsById={chatsById} />
        )}
        {activeTab === 'audit' && (
          <AuditLogTab auditLogs={auditLogs} chatsById={chatsById} />
        )}
      </div>
    </section>
  )
}
