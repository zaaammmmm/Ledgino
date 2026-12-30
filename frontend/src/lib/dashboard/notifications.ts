import type { WorkspaceStateResponse } from '@/types/api'
import { formatIdr, formatShortTime, formatSlotLabel } from '@/lib/formatters'

const READ_STORAGE_KEY = 'ledgino_read_notif_ids_v1'

export type NotifTone = 'risk' | 'wait' | 'safe' | 'info'

export interface NotificationItem {
  id: string
  tone: NotifTone
  title: string
  detail: string
  timeLabel: string
  to: string
}

export function loadReadNotificationIds(): Set<string> {
  try {
    const raw = localStorage.getItem(READ_STORAGE_KEY)
    if (!raw) return new Set()
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? new Set(parsed as string[]) : new Set()
  } catch {
    return new Set()
  }
}

export function saveReadNotificationIds(ids: Set<string>): void {
  try {
    localStorage.setItem(READ_STORAGE_KEY, JSON.stringify(Array.from(ids)))
  } catch {
    // Ignore storage quota errors
  }
}

function cleanDisplayName(raw: string): string {
  return raw.replace(/\[.*?\]/g, '').trim()
}

export function buildWorkspaceNotifications(
  workspace: WorkspaceStateResponse | null,
): NotificationItem[] {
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
}
