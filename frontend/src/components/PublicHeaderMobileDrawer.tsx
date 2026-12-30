import type { CSSProperties } from 'react'
import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { ViewerAuthState } from '../lib/auth'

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
  onSectionClick: (sectionId: string) => void
  onClose: () => void
}

export function PublicHeaderMobileDrawer({
  menuOpen,
  isHome,
  activeSection,
  viewerState,
  primaryNavCta,
  sectionLinks,
  onSectionClick,
  onClose,
}: PublicHeaderMobileDrawerProps) {
  const drawerTabIndex = menuOpen ? 0 : -1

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
        id="mobile-nav-drawer"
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
          {viewerState === 'visitor' ? (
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
