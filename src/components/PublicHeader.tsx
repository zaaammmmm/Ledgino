import { useEffect, useState } from 'react'
import type { CSSProperties } from 'react'
import { ArrowRight } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'

const SECTION_LINKS = [
  { num: '01', hash: '#masalah', label: 'Masalah' },
  { num: '02', hash: '#cara-kerja', label: 'Cara Kerja' },
  { num: '03', hash: '#alur-verifikasi', label: 'Alur Verifikasi' },
] as const

export function PublicHeader() {
  const { pathname, hash } = useLocation()
  const isHome = pathname === '/'
  const [menuOpen, setMenuOpen] = useState(false)
  const [hidden, setHidden] = useState(false)

  // Auto-hide header on scroll down, reveal on scroll up (aifordevs.org pattern)
  useEffect(() => {
    let lastY = window.scrollY
    const onScroll = () => {
      const y = window.scrollY
      if (y <= 72) {
        setHidden(false)
      } else if (y > lastY + 8) {
        setHidden(true)
      } else if (y < lastY - 8) {
        setHidden(false)
      }
      lastY = y
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Close mobile drawer on Escape
  useEffect(() => {
    if (!menuOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [menuOpen])

  const isHeaderHidden = hidden && !menuOpen
  const drawerTabIndex = menuOpen ? 0 : -1

  return (
    <>
      <header
        className={`sticky top-0 z-50 border-b border-hairline bg-surface transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isHeaderHidden ? '-translate-y-full' : 'translate-y-0'
        }`}
      >
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <nav
            aria-label="Navigasi Utama"
            className="grid h-16 grid-cols-6 items-center gap-3 lg:h-[72px] lg:grid-cols-12"
          >
            {/* Brand: sharp square prompt-style ledger emblem + crisp wordmark */}
            <div className="col-span-4 lg:col-span-3">
              <Link
                to="/"
                onClick={() => setMenuOpen(false)}
                className="inline-flex min-h-11 items-center gap-2.5 no-underline"
              >
                <span
                  aria-hidden="true"
                  className="inline-flex h-[26px] w-[32px] shrink-0 items-center justify-center gap-1 bg-ink px-1.5"
                >
                  <span className="wayfarer-star size-3 bg-white" />
                  <span className="nav-brand-caret h-3.5 w-1 bg-[#38bdf8]" />
                </span>
                <span className="font-display text-[17px] font-medium tracking-[-0.02em] text-ink whitespace-nowrap">
                  Ledgino
                </span>
              </Link>
            </div>

            {/* Desktop Center Nav: sharp rectangular links with left-to-right fill wipe + sibling dim */}
            <div className="nav-links-group hidden lg:col-span-6 lg:flex lg:items-center lg:gap-1">
              {SECTION_LINKS.map((item) => {
                const isActive = isHome && hash === item.hash
                return isHome ? (
                  <a
                    key={item.hash}
                    href={item.hash}
                    data-active={isActive ? 'true' : undefined}
                    className="nav-link-box"
                  >
                    {item.label}
                  </a>
                ) : (
                  <Link
                    key={item.hash}
                    to={`/${item.hash}`}
                    data-active={isActive ? 'true' : undefined}
                    className="nav-link-box"
                  >
                    {item.label}
                  </Link>
                )
              })}

              <Link
                to="/preview"
                aria-current={pathname === '/preview' ? 'page' : undefined}
                data-active={pathname === '/preview' ? 'true' : undefined}
                className="nav-link-box"
              >
                Simulasi
              </Link>
            </div>

            {/* Desktop Right Actions: crisp sharp-cornered button with wipe hover */}
            <div className="hidden lg:col-span-3 lg:flex lg:items-center lg:justify-end lg:gap-2">
              <Link
                to="/login"
                aria-current={pathname === '/login' ? 'page' : undefined}
                className="nav-btn-wipe nav-btn-wipe-dark group inline-flex h-9 items-center justify-between gap-2.5 bg-ink px-3.5 text-[13px] font-medium tracking-[0.01em] text-white"
              >
                <span className="relative z-10 whitespace-nowrap">
                  Daftar Akun
                </span>
                <ArrowRight
                  className="nav-btn-arrow relative z-10 size-3.5 shrink-0"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </Link>
            </div>

            {/* Mobile Menu Toggle: sharp 56x40 dark rectangle */}
            <div className="col-span-2 flex justify-end lg:hidden">
              <button
                type="button"
                aria-expanded={menuOpen}
                aria-controls="mobile-nav-drawer"
                aria-label={menuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
                onClick={() => setMenuOpen((prev) => !prev)}
                className="inline-grid h-10 w-14 place-content-center gap-[5px] bg-ink text-white"
              >
                <span
                  aria-hidden="true"
                  className={`block h-[2px] w-[18px] bg-white transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    menuOpen ? 'translate-y-[7px] rotate-45' : ''
                  }`}
                />
                <span
                  aria-hidden="true"
                  className={`block h-[2px] w-[18px] bg-white transition-opacity duration-200 ${
                    menuOpen ? 'opacity-0' : 'opacity-100'
                  }`}
                />
                <span
                  aria-hidden="true"
                  className={`block h-[2px] w-[18px] bg-white transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    menuOpen ? '-translate-y-[7px] -rotate-45' : ''
                  }`}
                />
              </button>
            </div>
          </nav>
        </div>
      </header>

      {/* Mobile Staggered Menu Drawer (2 underlay pre-layers + masked rotated label stagger) */}
      <div
        data-open={menuOpen ? 'true' : 'false'}
        aria-hidden={!menuOpen}
        className={`sm-mobile-root fixed inset-x-0 top-[65px] bottom-0 z-40 overflow-hidden lg:hidden ${
          menuOpen ? 'pointer-events-auto' : 'pointer-events-none'
        }`}
      >
        {/* Staggered underlay layers (Ledgino night ink -> trust blue accent) */}
        <div
          aria-hidden="true"
          className="sm-prelayer sm-prelayer-1 absolute inset-0 bg-night"
        />
        <div
          aria-hidden="true"
          className="sm-prelayer sm-prelayer-2 absolute inset-0 bg-accent"
        />

        {/* Main crisp white panel */}
        <aside
          id="mobile-nav-drawer"
          className="sm-panel absolute inset-0 flex flex-col justify-between overflow-y-auto bg-surface px-4 pt-2 pb-6"
        >
          <div className="divide-y divide-hairline border-b border-hairline">
            {SECTION_LINKS.map((item, idx) => {
              const rowStyle = { '--sm-i': idx } as CSSProperties
              const inner = (
                <>
                  <span
                    className="sm-item-num font-mono text-xs text-ink-muted tabular-nums"
                    style={rowStyle}
                  >
                    {item.num}
                  </span>
                  <span className="sm-item-mask">
                    <span
                      className="sm-item-label font-display text-xl font-normal tracking-[-0.015em]"
                      style={rowStyle}
                    >
                      {item.label}
                    </span>
                  </span>
                </>
              )

              return isHome ? (
                <a
                  key={item.hash}
                  href={item.hash}
                  tabIndex={drawerTabIndex}
                  onClick={() => setMenuOpen(false)}
                  className="flex items-baseline gap-4 py-4 text-ink no-underline transition-colors hover:text-accent"
                >
                  {inner}
                </a>
              ) : (
                <Link
                  key={item.hash}
                  to={`/${item.hash}`}
                  tabIndex={drawerTabIndex}
                  onClick={() => setMenuOpen(false)}
                  className="flex items-baseline gap-4 py-4 text-ink no-underline transition-colors hover:text-accent"
                >
                  {inner}
                </Link>
              )
            })}

            <Link
              to="/preview"
              tabIndex={drawerTabIndex}
              onClick={() => setMenuOpen(false)}
              className="flex items-baseline gap-4 py-4 text-ink no-underline transition-colors hover:text-accent"
            >
              <span
                className="sm-item-num font-mono text-xs text-ink-muted tabular-nums"
                style={{ '--sm-i': 3 } as CSSProperties}
              >
                04
              </span>
              <span className="sm-item-mask">
                <span
                  className={`sm-item-label font-display text-xl font-normal tracking-[-0.015em] ${
                    pathname === '/preview' ? 'bg-accent-soft px-2 font-medium' : ''
                  }`}
                  style={{ '--sm-i': 3 } as CSSProperties}
                >
                  Simulasi
                </span>
              </span>
            </Link>
          </div>

          <div className="sm-drawer-actions grid grid-cols-2 gap-2 pt-6">
            <Link
              to="/preview"
              tabIndex={drawerTabIndex}
              onClick={() => setMenuOpen(false)}
              className="inline-flex h-11 items-center justify-center border border-hairline bg-subtle px-3 text-sm font-medium text-ink"
            >
              Lihat Simulasi
            </Link>
            <Link
              to="/login"
              tabIndex={drawerTabIndex}
              onClick={() => setMenuOpen(false)}
              className="inline-flex h-11 items-center justify-between gap-2 bg-ink px-3.5 text-sm font-medium text-white"
            >
              <span>Daftar Akun</span>
              <ArrowRight className="size-4" strokeWidth={1.75} aria-hidden="true" />
            </Link>
          </div>
        </aside>
      </div>
    </>
  )
}
