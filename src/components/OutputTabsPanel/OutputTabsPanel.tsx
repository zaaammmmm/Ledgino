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
  activeTab?: OutputTabId
  onTabChange?: (tab: OutputTabId) => void
  onRefreshWorkspace?: () => void
}

export function OutputTabsPanel({
  tickets,
  auditLogs,
  chats,
  activeTab: controlledTab,
  onTabChange,
  onRefreshWorkspace,
}: OutputTabsPanelProps) {
  const [internalTab, setInternalTab] = useState<OutputTabId>('tickets')
  const activeTab = controlledTab ?? internalTab
  const setActiveTab = (tab: OutputTabId) => {
    setInternalTab(tab)
    onTabChange?.(tab)
  }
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
      className="rounded-[22px] border border-hairline bg-surface overflow-hidden text-left"
    >
      <div
        role="tablist"
        aria-label="Kategori Laporan"
        className="flex items-center gap-5 sm:gap-7 overflow-x-auto border-b border-hairline px-5 pt-4 sm:px-6"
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
              className={`relative inline-flex min-h-11 shrink-0 items-center gap-2 pb-3.5 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                isActive ? 'text-ink' : 'text-ink-muted hover:text-ink'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                  tab.id === 'iasc' && tab.count > 0
                    ? 'bg-risk-bg text-risk'
                    : isActive
                      ? 'bg-ink text-white'
                      : 'bg-canvas text-ink-muted'
                }`}
              >
                {tab.count}
              </span>
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-[2.5px] rounded-full bg-accent"
                />
              )}
            </button>
          )
        })}
      </div>

      <div
        key={activeTab}
        role="tabpanel"
        id={`output-tabpanel-${activeTab}`}
        aria-labelledby={`output-tab-${activeTab}`}
        className="animate-page-enter p-5 sm:p-6"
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
