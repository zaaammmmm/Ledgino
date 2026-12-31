import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { LayoutGrid, LogOut, UserRound } from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  DEFAULT_UMKM_PROFILE,
  getBusinessInitials,
  loadUmkmProfile,
} from '@/lib/umkmProfile'

interface PublicHeaderAvatarMenuProps {
  onLogout: () => void
}

export function PublicHeaderAvatarMenu({
  onLogout,
}: PublicHeaderAvatarMenuProps) {
  const [isOpen, setIsOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const profile = loadUmkmProfile() ?? DEFAULT_UMKM_PROFILE
  const initials = getBusinessInitials(profile.businessName)

  useEffect(() => {
    if (!isOpen) return

    function handlePointerDown(e: MouseEvent) {
      if (!rootRef.current?.contains(e.target as Node)) {
        setIsOpen(false)
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setIsOpen(false)
    }

    document.addEventListener('mousedown', handlePointerDown)
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen])

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-label={`Menu akun ${profile.businessName}`}
        onClick={() => setIsOpen((prev) => !prev)}
        className={`t-press inline-flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-ink text-xs font-bold tracking-tight text-white transition-all ${
          isOpen
            ? 'ring-2 ring-accent ring-offset-2 ring-offset-canvas'
            : 'hover:ring-2 hover:ring-ink/25 hover:ring-offset-2 hover:ring-offset-canvas'
        }`}
      >
        {profile.avatarUrl ? (
          <img
            src={profile.avatarUrl}
            alt={profile.businessName}
            className="size-full object-cover"
          />
        ) : (
          <span aria-hidden="true">{initials}</span>
        )}
      </button>

      {isOpen && (
        <div
          role="menu"
          style={{ '--t-origin': 'top right' } as CSSProperties}
          className="t-origin-menu absolute top-[calc(100%+10px)] right-0 z-50 w-56 overflow-hidden rounded-[18px] border border-hairline bg-surface p-1.5 shadow-[0_18px_38px_rgba(15,23,42,0.14)]"
        >
          <div className="border-b border-hairline px-3 py-2.5">
            <p className="truncate text-sm font-bold text-ink">
              {profile.businessName}
            </p>
            <p className="truncate text-[11px] font-medium text-ink-muted">
              {profile.category}
            </p>
          </div>

          <div className="pt-1">
            <Link
              to="/dashboard"
              role="menuitem"
              onClick={() => setIsOpen(false)}
              className="flex min-h-10 items-center gap-2.5 rounded-[12px] px-3 text-sm font-medium text-ink no-underline transition-colors hover:bg-canvas"
            >
              <LayoutGrid
                className="size-4 text-ink-muted"
                strokeWidth={2}
                aria-hidden="true"
              />
              <span>Buka Dashboard</span>
            </Link>
            <Link
              to="/profil"
              role="menuitem"
              onClick={() => setIsOpen(false)}
              className="flex min-h-10 items-center gap-2.5 rounded-[12px] px-3 text-sm font-medium text-ink no-underline transition-colors hover:bg-canvas"
            >
              <UserRound
                className="size-4 text-ink-muted"
                strokeWidth={2}
                aria-hidden="true"
              />
              <span>Profil Usaha</span>
            </Link>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setIsOpen(false)
                onLogout()
              }}
              className="flex min-h-10 w-full items-center gap-2.5 rounded-[12px] px-3 text-left text-sm font-medium text-risk transition-colors hover:bg-risk-bg"
            >
              <LogOut className="size-4" strokeWidth={2} aria-hidden="true" />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
