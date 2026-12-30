import { useMemo, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import {
  ChefHat,
  FileWarning,
  History,
  MessageSquareCheck,
} from 'lucide-react'
import type {
  ExecutedOrderAudit,
  IncomingChatSummary,
  KitchenTicket,
} from '@/types/api'
import { AuditLogTab } from './AuditLogTab'
import { IascPdfTab } from './IascPdfTab'
import { KitchenTicketsTab } from './KitchenTicketsTab'
import { OutboxLogTab } from './OutboxLogTab'
import { OriginSelect } from '@/components/ui/OriginSelect'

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

  const tabs: Array<{
    id: OutputTabId
    label: string
    count: number
    icon: typeof ChefHat
    dotClass: string
    iconChipClass: string
  }> = [
    {
      id: 'tickets',
      label: 'Tiket Masak',
      count: tickets.length,
      icon: ChefHat,
      dotClass: 'bg-wait',
      iconChipClass: 'border-wait-border bg-wait-bg text-wait',
    },
    {
      id: 'outbox',
      label: 'Pesan Terkirim',
      count: auditLogs.length,
      icon: MessageSquareCheck,
      dotClass: 'bg-accent',
      iconChipClass: 'border-accent/25 bg-accent-soft text-accent',
    },
    {
      id: 'iasc',
      label: 'Bukti PDF',
      count: iascReadyCount,
      icon: FileWarning,
      dotClass: 'bg-risk',
      iconChipClass: 'border-risk-border bg-risk-bg text-risk',
    },
    {
      id: 'audit',
      label: 'Jejak Putusan',
      count: auditLogs.length,
      icon: History,
      dotClass: 'bg-safe',
      iconChipClass: 'border-safe-border bg-safe-bg text-safe',
    },
  ]

  const currentTabMeta = tabs.find((t) => t.id === activeTab) ?? tabs[0]
  const CurrentIcon = currentTabMeta.icon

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
      className="rounded-[20px] sm:rounded-[22px] border border-hairline bg-surface text-left"
    >
      {/* Mobile Header + Origin-Anchored Category Menu (< 640px: Zero Horizontal Scroll) */}
      <div className="flex items-center justify-between gap-2 border-b border-hairline p-4 sm:hidden">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            aria-hidden="true"
            className={`flex size-9 shrink-0 items-center justify-center rounded-[10px] border ${currentTabMeta.iconChipClass}`}
          >
            <CurrentIcon className="size-4" strokeWidth={2} />
          </span>
          <div className="min-w-0">
            <h2 className="truncate text-sm font-bold text-ink">
              {currentTabMeta.label}
            </h2>
            <p className="text-[11px] font-medium text-ink-muted tabular-nums">
              {currentTabMeta.count} data tercatat
            </p>
          </div>
        </div>

        <OriginSelect<OutputTabId>
          ariaLabel="Pilih kategori laporan"
          value={activeTab}
          onChange={setActiveTab}
          align="right"
          className="shrink-0"
          options={tabs.map((tab) => ({
            value: tab.id,
            label: tab.label,
            count: tab.count,
            dotClass: tab.dotClass,
          }))}
        />
      </div>

      {/* Tablet & Desktop 4-Column Equal Segmented Bar (sm+: Zero Overflow Scroll) */}
      <div
        role="tablist"
        aria-label="Kategori Laporan"
        className="hidden sm:grid grid-cols-4 border-b border-hairline rounded-t-[22px] bg-canvas/55 p-1.5 gap-1.5"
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
              className={`t-press inline-flex min-h-11 items-center justify-center gap-2 rounded-[14px] px-3 text-xs md:text-sm font-semibold whitespace-nowrap ${
                isActive
                  ? 'bg-surface text-ink shadow-[0_2px_8px_rgba(15,23,42,0.08)] border border-hairline'
                  : 'text-ink-muted hover:text-ink hover:bg-surface/60 border border-transparent'
              }`}
            >
              <span
                className={`size-2 shrink-0 rounded-full ${tab.dotClass}`}
                aria-hidden="true"
              />
              <span className="truncate">{tab.label}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                  isActive
                    ? 'bg-ink text-white'
                    : 'bg-surface text-ink-muted border border-hairline'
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
        className="t-panel-swap p-4 sm:p-6"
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
