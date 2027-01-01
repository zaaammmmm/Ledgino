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
import { useDialogFocus } from '@/hooks/useDialogFocus'
import { useWorkspace } from '@/hooks/useWorkspace'
import {
  buildWorkspaceNotifications,
  loadReadNotificationIds,
  saveReadNotificationIds,
  type NotificationItem,
  type NotifTone,
} from '@/lib/dashboard/notifications'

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
          <AlertTriangle
            className="size-4"
            strokeWidth={2}
            aria-hidden="true"
          />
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

export function NotificationBell() {
  const navigate = useNavigate()
  const { workspace, ensureSlices } = useWorkspace()
  const [open, setOpen] = useState(false)
  const [readIds, setReadIds] = useState<Set<string>>(() =>
    loadReadNotificationIds(),
  )
  const containerRef = useRef<HTMLDivElement>(null)
  const dialogRef = useRef<HTMLDivElement>(null)

  useDialogFocus(open, dialogRef, () => setOpen(false))

  useEffect(() => {
    if (!open) return
    void ensureSlices(['approvals', 'chats', 'stocks', 'mutations'])
    const onPointerDown = (e: PointerEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
    }
  }, [open, ensureSlices])

  const items = useMemo<NotificationItem[]>(
    () => buildWorkspaceNotifications(workspace),
    [workspace],
  )

  const unreadItems = items.filter((item) => !readIds.has(item.id))
  const unreadCount = unreadItems.length
  const hasUrgentUnread = unreadItems.some((item) => item.tone === 'risk')

  function markAllRead() {
    const next = new Set(readIds)
    for (const item of items) next.add(item.id)
    setReadIds(next)
    saveReadNotificationIds(next)
  }

  function handleSelectItem(item: NotificationItem) {
    if (!readIds.has(item.id)) {
      const next = new Set(readIds)
      next.add(item.id)
      setReadIds(next)
      saveReadNotificationIds(next)
    }
    setOpen(false)
    navigate(item.to)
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
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          tabIndex={-1}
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
                className="t-press inline-flex min-h-11 items-center gap-1 rounded-full px-3 text-xs font-semibold text-accent hover:bg-accent-soft/60"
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
