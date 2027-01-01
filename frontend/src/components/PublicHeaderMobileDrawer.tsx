import { useEffect, useRef, type CSSProperties, type RefObject } from 'react'
import { ArrowRight, LayoutGrid, LogOut, UserRound } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { ViewerAuthState } from '../lib/auth'
import {
  DEFAULT_UMKM_PROFILE,
  getBusinessInitials,
  loadUmkmProfile,
} from '../lib/umkmProfile'

export interface PublicHeaderSectionLink {
  readonly num: string
  readonly id: string
  readonly label: string
}

interface PublicHeaderMobileDrawerProps {
  menuOpen: boolean
  isHome: boolean
  activeSection: string
  viewerState: ViewerAuthState
  primaryNavCta: { to: string; label: string }
  sectionLinks: readonly PublicHeaderSectionLink[]
  triggerRef: RefObject<HTMLButtonElement | null>
  onSectionClick: (sectionId: string) => void
  onLogout: () => void
  onClose: () => void
}

export function PublicHeaderMobileDrawer({
  menuOpen,
  isHome,
  activeSection,
  viewerState,
  primaryNavCta,
  sectionLinks,
  triggerRef,
  onSectionClick,
  onLogout,
  onClose,
}: PublicHeaderMobileDrawerProps) {
  const drawerTabIndex = menuOpen ? 0 : -1
  const asideRef = useRef<HTMLElement | null>(null)
  const wasOpenRef = useRef(false)
  const profile = loadUmkmProfile() ?? DEFAULT_UMKM_PROFILE
  const initials = getBusinessInitials(profile.businessName)

  useEffect(() => {
    const aside = asideRef.current
    if (!menuOpen) {
      if (wasOpenRef.current) {
        wasOpenRef.current = false
        triggerRef.current?.focus()
      }
      return
    }
    wasOpenRef.current = true
    if (!aside) return

    const getFocusable = () =>
      Array.from(
        aside.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      )

    const rafId = window.requestAnimationFrame(() => {
      getFocusable()[0]?.focus()
    })

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return
      const focusable = getFocusable()
      if (focusable.length === 0) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }

    aside.addEventListener('keydown', onKeyDown)
    return () => {
      window.cancelAnimationFrame(rafId)
      aside.removeEventListener('keydown', onKeyDown)
    }
  }, [menuOpen, triggerRef])

  return (
    <div
      data-open={menuOpen ? 'true' : 'false'}
      aria-hidden={!menuOpen}
      className={`sm-mobile-root fixed inset-x-0 top-[65px] bottom-0 z-40 overflow-hidden lg:hidden ${
        menuOpen ? 'pointer-events-auto' : 'pointer-events-none'
      }`}
    >
      <div
        aria-hidden="true"
        className="sm-prelayer sm-prelayer-1 absolute inset-0 bg-night"
      />
      <div
        aria-hidden="true"
        className="sm-prelayer sm-prelayer-2 absolute inset-0 bg-accent"
      />

      <aside
        ref={asideRef}
        id="mobile-nav-drawer"
        role={menuOpen ? 'dialog' : undefined}
        aria-modal={menuOpen ? true : undefined}
        aria-label="Menu navigasi mobile"
        className="sm-panel absolute inset-0 flex flex-col justify-between overflow-y-auto bg-canvas px-4 pt-4 pb-6"
      >
        <div className="divide-y divide-hairline overflow-hidden rounded-[20px] border border-hairline bg-surface px-4">
          {sectionLinks.map((item, idx) => {
            const isActive = isHome && activeSection === item.id
            const rowStyle = { '--sm-i': idx } as CSSProperties
            return (
              <button
                key={item.id}
                type="button"
                tabIndex={drawerTabIndex}
                aria-current={isActive ? 'location' : undefined}
                onClick={() => onSectionClick(item.id)}
                className={`flex w-full items-baseline gap-4 py-4 text-left transition-colors hover:text-accent ${
                  isActive ? 'text-accent' : 'text-ink'
                }`}
              >
                <span
                  className="sm-item-num font-mono text-xs text-ink-muted tabular-nums"
                  style={rowStyle}
                >
                  {item.num}
                </span>
                <span className="sm-item-mask">
                  <span
                    className="sm-item-label font-display text-lg font-semibold tracking-[-0.015em]"
                    style={rowStyle}
                  >
                    {item.label}
                  </span>
                </span>
              </button>
            )
          })}
        </div>

        <div className="sm-drawer-actions pt-6">
          {viewerState === 'authenticated' ? (
            <div className="space-y-2 rounded-[20px] border border-hairline bg-surface p-3">
              <div className="flex items-center gap-3 border-b border-hairline px-1 pb-3">
                <span className="inline-flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-ink text-xs font-bold text-white">
                  {profile.avatarUrl ? (
                    <img
                      src={profile.avatarUrl}
                      alt={profile.businessName}
                      className="size-full object-cover"
                    />
                  ) : (
                    initials
                  )}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-ink">
                    {profile.businessName}
                  </p>
                  <p className="truncate text-[11px] font-medium text-ink-muted">
                    {profile.category}
                  </p>
                </div>
              </div>
              <Link
                to="/dashboard"
                tabIndex={drawerTabIndex}
                onClick={onClose}
                className="flex min-h-11 items-center gap-2.5 rounded-[12px] px-2.5 text-sm font-medium text-ink no-underline hover:bg-canvas"
              >
                <LayoutGrid className="size-4 text-ink-muted" aria-hidden="true" />
                <span>Buka Dashboard</span>
              </Link>
              <Link
                to="/profil"
                tabIndex={drawerTabIndex}
                onClick={onClose}
                className="flex min-h-11 items-center gap-2.5 rounded-[12px] px-2.5 text-sm font-medium text-ink no-underline hover:bg-canvas"
              >
                <UserRound className="size-4 text-ink-muted" aria-hidden="true" />
                <span>Profil Usaha</span>
              </Link>
              <button
                type="button"
                tabIndex={drawerTabIndex}
                onClick={onLogout}
                className="flex min-h-11 w-full items-center gap-2.5 rounded-[12px] px-2.5 text-left text-sm font-medium text-risk hover:bg-risk-bg"
              >
                <LogOut className="size-4" aria-hidden="true" />
                <span>Keluar</span>
              </button>
            </div>
          ) : viewerState === 'visitor' ? (
            <div className="grid grid-cols-2 gap-2.5">
              <Link
                to="/login"
                tabIndex={drawerTabIndex}
                onClick={onClose}
                className="nav-btn-wipe nav-btn-wipe-soft t-press inline-flex min-h-12 items-center justify-center rounded-full border border-hairline bg-surface px-4 text-sm font-semibold text-ink no-underline"
              >
                <span>Masuk</span>
              </Link>
              <Link
                to="/login?mode=daftar"
                tabIndex={drawerTabIndex}
                onClick={onClose}
                className="nav-btn-wipe t-press inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-ink px-4 text-sm font-semibold text-white no-underline"
              >
                <span>Daftar</span>
                <ArrowRight
                  className="nav-btn-arrow size-4"
                  strokeWidth={2}
                  aria-hidden="true"
                />
              </Link>
            </div>
          ) : (
            <Link
              to={primaryNavCta.to}
              tabIndex={drawerTabIndex}
              onClick={onClose}
              className="nav-btn-wipe t-press inline-flex min-h-12 w-full items-center justify-between gap-2 rounded-full bg-ink px-5 text-sm font-semibold text-white no-underline"
            >
              <span>{primaryNavCta.label}</span>
              <ArrowRight
                className="nav-btn-arrow size-4"
                strokeWidth={2}
                aria-hidden="true"
              />
            </Link>
          )}
        </div>
      </aside>
    </div>
  )
}
