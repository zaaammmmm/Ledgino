import { useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  CheckCheck,
  CheckCircle2,
  ShieldAlert,
  Wallet,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useWorkspace } from '../../context/workspace-context'
import {
  formatIdr,
  formatShortTime,
  formatSlotLabel,
} from '../DashboardBento/helpers'

const READ_STORAGE_KEY = 'ledgino_read_notif_ids_v1'

type NotifTone = 'risk' | 'wait' | 'safe' | 'info'

interface NotificationItem {
  id: string
  tone: NotifTone
  title: string
  detail: string
  timeLabel: string
  to: string
}

function loadReadIds(): Set<string> {
  try {
    const raw = localStorage.getItem(READ_STORAGE_KEY)
    if (!raw) return new Set()
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? new Set(parsed as string[]) : new Set()
  } catch {
    return new Set()
  }
}

function saveReadIds(ids: Set<string>): void {
  try {
    localStorage.setItem(READ_STORAGE_KEY, JSON.stringify(Array.from(ids)))
  } catch {
    // Ignore storage quota errors
  }
}

function cleanDisplayName(raw: string): string {
  return raw.replace(/\[.*?\]/g, '').trim()
}

export function NotificationBell() {
  const navigate = useNavigate()
  const { workspace } = useWorkspace()
  const [open, setOpen] = useState(false)
  const [readIds, setReadIds] = useState<Set<string>>(() => loadReadIds())
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onPointerDown = (e: PointerEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const items = useMemo<NotificationItem[]>(() => {
    if (!workspace) return []
    const chatsById = new Map(workspace.chats.map((c) => [c.id, c]))
    const list: NotificationItem[] = []

    for (const apr of workspace.pending_approvals) {
      if (apr.approval_status !== 'PENDING') continue
      const chat = chatsById.get(apr.chat_id)
      const name = cleanDisplayName(chat?.sender_display_name ?? 'Pelanggan')
      const amount = chat?.extracted_receipt_cache?.claimed_amount_idr
      if (apr.risk_level === 'HIGH') {
        list.push({
          id: `apr-${apr.id}`,
          tone: 'risk',
          title: `Struk ${name} ditahan`,
          detail: amount
            ? `${formatIdr(amount)} belum cocok mutasi e-wallet`
            : 'Perlu verifikasi manual sebelum memotong stok',
          timeLabel: formatShortTime(apr.created_at),
          to: '/persetujuan',
        })
      } else {
        list.push({
          id: `apr-${apr.id}`,
          tone: 'safe',
          title: `Pesanan ${name} siap dimasak`,
          detail: amount
            ? `${formatIdr(amount)} cocok e-wallet · menunggu persetujuan`
            : 'Mutasi cocok · menunggu konfirmasi Anda',
          timeLabel: formatShortTime(apr.created_at),
          to: '/persetujuan',
        })
      }
    }

    for (const st of workspace.stocks) {
      if (st.quota_remaining <= 2) {
        list.push({
          id: `low-${st.id}-${st.quota_remaining}`,
          tone: 'wait',
          title: `Stok ${formatSlotLabel(st.po_slot)} menipis`,
          detail: `Sisa ${st.quota_remaining} dari ${st.quota_total} (${st.menu_name})`,
          timeLabel: formatShortTime(st.updated_at),
          to: '/stok',
        })
      }
    }

    for (const m of workspace.mutations.slice(0, 2)) {
      const ewallet = cleanDisplayName(m.sender_bank_name)
      list.push({
        id: `mut-${m.id}`,
        tone: 'info',
        title: `Mutasi ${ewallet} +${formatIdr(m.amount_idr)}`,
        detail:
          m.claimed_by_chat_id !== null
            ? 'Terpakai dan cocok dengan pesanan masuk'
            : 'Tertahan menunggu pencocokan pesanan',
        timeLabel: formatShortTime(m.mutation_time),
        to: '/stok',
      })
    }

    return list
  }, [workspace])

  const unreadItems = items.filter((item) => !readIds.has(item.id))
  const unreadCount = unreadItems.length
  const hasUrgentUnread = unreadItems.some((item) => item.tone === 'risk')

  function markAllRead() {
    const next = new Set(readIds)
    for (const item of items) next.add(item.id)
    setReadIds(next)
    saveReadIds(next)
  }

  function handleSelectItem(item: NotificationItem) {
    if (!readIds.has(item.id)) {
      const next = new Set(readIds)
      next.add(item.id)
      setReadIds(next)
      saveReadIds(next)
    }
    setOpen(false)
    navigate(item.to)
  }

  function renderToneIcon(tone: NotifTone) {
    switch (tone) {
      case 'risk':
        return (
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full border border-risk-border bg-risk-bg text-risk">
            <ShieldAlert className="size-4" strokeWidth={2} aria-hidden="true" />
          </span>
        )
      case 'wait':
        return (
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full border border-wait-border bg-wait-bg text-wait">
            <AlertTriangle className="size-4" strokeWidth={2} aria-hidden="true" />
          </span>
        )
      case 'safe':
        return (
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full border border-safe-border bg-safe-bg text-safe">
            <CheckCircle2 className="size-4" strokeWidth={2} aria-hidden="true" />
          </span>
        )
      default:
        return (
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full border border-accent/25 bg-accent-soft text-accent">
            <Wallet className="size-4" strokeWidth={2} aria-hidden="true" />
          </span>
        )
    }
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-label={
          unreadCount > 0
            ? `Buka notifikasi (${unreadCount} belum dibaca)`
            : 'Buka notifikasi'
        }
        aria-haspopup="dialog"
        aria-expanded={open}
        title="Notifikasi"
        onClick={() => setOpen((prev) => !prev)}
        className={`t-press relative inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border ${
          open
            ? 'border-ink bg-ink text-white'
            : 'border-hairline bg-surface text-ink hover:border-ink'
        }`}
      >
        <Bell className="size-[18px] shrink-0" strokeWidth={2} aria-hidden="true" />
        {unreadCount > 0 && (
          <span
            className={`absolute -top-1 -right-1 flex min-w-[18px] items-center justify-center rounded-full px-1 text-[10px] font-bold leading-[18px] text-white ring-2 ring-canvas tabular-nums ${
              hasUrgentUnread ? 'bg-risk' : 'bg-accent'
            }`}
          >
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Daftar Notifikasi"
          style={{ '--t-origin': 'top right' } as CSSProperties}
          className="t-origin-menu fixed inset-x-3 top-[calc(4.25rem+env(safe-area-inset-top,0px))] z-50 overflow-hidden rounded-[20px] border border-hairline bg-surface text-left shadow-[0_20px_50px_rgba(15,23,42,0.2)] sm:absolute sm:inset-x-auto sm:right-0 sm:top-[calc(100%+8px)] sm:w-[360px]"
        >
          <div className="flex items-center justify-between gap-2 border-b border-hairline px-4 py-3.5">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-ink">Notifikasi</h2>
              {unreadCount > 0 && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold text-white tabular-nums ${
                    hasUrgentUnread ? 'bg-risk' : 'bg-accent'
                  }`}
                >
                  {unreadCount} baru
                </span>
              )}
            </div>

            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                className="t-press inline-flex min-h-8 items-center gap-1 rounded-full px-2.5 text-[11px] font-semibold text-accent hover:bg-accent-soft/60"
              >
                <CheckCheck className="size-3.5" aria-hidden="true" />
                <span>Tandai dibaca</span>
              </button>
            )}
          </div>

          {items.length === 0 ? (
            <div className="px-4 py-8 text-center space-y-1">
              <p className="text-sm font-bold text-ink">Semua sudah tenang</p>
              <p className="text-xs text-ink-muted">
                Belum ada pemberitahuan baru hari ini.
              </p>
            </div>
          ) : (
            <ul className="max-h-[60dvh] sm:max-h-[360px] divide-y divide-hairline overflow-y-auto">
              {items.map((item, idx) => {
                const isUnread = !readIds.has(item.id)
                return (
                  <li
                    key={item.id}
                    style={{ '--stagger-i': Math.min(idx, 6) } as CSSProperties}
                    className="t-stagger-item"
                  >
                    <button
                      type="button"
                      onClick={() => handleSelectItem(item)}
                      className={`t-press flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors ${
                        isUnread
                          ? 'bg-canvas/70 hover:bg-canvas'
                          : 'bg-surface hover:bg-canvas/45'
                      }`}
                    >
                      {renderToneIcon(item.tone)}

                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-start justify-between gap-2">
                          <p className="truncate text-xs sm:text-sm font-bold text-ink leading-snug">
                            {item.title}
                          </p>
                          {item.timeLabel && (
                            <span className="shrink-0 text-[10px] font-semibold text-ink-muted tabular-nums">
                              {item.timeLabel}
                            </span>
                          )}
                        </div>
                        <p className="text-xs font-medium text-ink-muted leading-relaxed">
                          {item.detail}
                        </p>
                      </div>

                      <div className="flex flex-col items-end justify-between self-stretch py-0.5 shrink-0">
                        {isUnread ? (
                          <span
                            aria-hidden="true"
                            className={`size-2 rounded-full ${
                              item.tone === 'risk' ? 'bg-risk' : 'bg-accent'
                            }`}
                          />
                        ) : (
                          <span className="size-2" aria-hidden="true" />
                        )}
                        <ArrowRight
                          className="size-3.5 text-ink-muted"
                          aria-hidden="true"
                        />
                      </div>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}
