import { Link, useLocation } from 'react-router-dom'
import { useWorkspace } from '../../context/workspace-context'

export function CheckOrdersSubNav() {
  const { pathname } = useLocation()
  const { workspace } = useWorkspace()

  const pendingCount =
    workspace?.pending_approvals.filter((p) => p.approval_status === 'PENDING')
      .length ?? 0
  const chatsCount = workspace?.chats.length ?? 0

  return (
    <nav
      aria-label="Sub-menu Cek dan Pesanan"
      className="grid grid-cols-2 gap-1.5 rounded-[14px] border border-hairline bg-surface p-1.5"
    >
      <Link
        to="/persetujuan"
        aria-current={pathname === '/persetujuan' ? 'page' : undefined}
        className={`flex min-h-12 items-center justify-center gap-2 rounded-[10px] px-3 py-2 text-sm font-semibold no-underline transition-colors ${
          pathname === '/persetujuan'
            ? 'bg-accent text-white'
            : 'text-ink-muted hover:bg-subtle hover:text-ink'
        }`}
      >
        <span>Perlu Dicek</span>
        <span
          className={`rounded-full px-2 py-0.5 text-xs font-bold tabular-nums ${
            pathname === '/persetujuan'
              ? 'bg-white/20 text-white'
              : pendingCount > 0
                ? 'bg-risk text-white'
                : 'bg-subtle text-ink-muted'
          }`}
        >
          {pendingCount}
        </span>
      </Link>

      <Link
        to="/pesanan"
        aria-current={pathname === '/pesanan' ? 'page' : undefined}
        className={`flex min-h-12 items-center justify-center gap-2 rounded-[10px] px-3 py-2 text-sm font-semibold no-underline transition-colors ${
          pathname === '/pesanan'
            ? 'bg-accent text-white'
            : 'text-ink-muted hover:bg-subtle hover:text-ink'
        }`}
      >
        <span>Semua Pesanan</span>
        <span
          className={`rounded-full px-2 py-0.5 text-xs font-bold tabular-nums ${
            pathname === '/pesanan'
              ? 'bg-white/20 text-white'
              : 'bg-subtle text-ink-muted'
          }`}
        >
          {chatsCount}
        </span>
      </Link>
    </nav>
  )
}
