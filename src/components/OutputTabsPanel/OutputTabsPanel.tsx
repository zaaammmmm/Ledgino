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
    { id: 'tickets', label: 'Tiket Dapur', count: tickets.length },
    { id: 'outbox', label: 'Outbox', count: auditLogs.length },
    { id: 'iasc', label: 'PDF IASC', count: iascReadyCount },
    { id: 'audit', label: 'Audit Log', count: auditLogs.length },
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
      aria-labelledby="output-tabs-heading"
      className="rounded-[22px] border border-navy/14 bg-surface p-4 sm:p-5 space-y-4"
    >
      <header className="space-y-3 border-b border-navy/12 pb-3">
        <h2
          id="output-tabs-heading"
          className="text-base font-bold text-navy"
        >
          Luaran Operasional &amp; Audit
        </h2>

        <div
          role="tablist"
          aria-label="Tab Luaran Operasional"
          className="flex flex-wrap gap-1.5"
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
                className={`inline-flex min-h-11 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition-colors ${
                  isActive
                    ? 'bg-navy text-white'
                    : 'border border-navy/18 bg-canvas text-navy hover:bg-sky-tint'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`rounded px-1.5 py-0.5 font-mono text-[11px] tabular-nums ${
                    isActive
                      ? 'bg-white/20 text-cream'
                      : 'bg-surface text-navy-muted'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            )
          })}
        </div>
      </header>

      <div
        role="tabpanel"
        id={`output-tabpanel-${activeTab}`}
        aria-labelledby={`output-tab-${activeTab}`}
        className="max-h-[48dvh] overflow-y-auto overscroll-contain pr-1 [scrollbar-gutter:stable]"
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
