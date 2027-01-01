import { useEffect, useRef, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { scrollToSection, scrollToTop } from '../hooks/useLenisScroll'
import { getViewerAuthState, logoutSession } from '../lib/auth'
import { BrandMark } from './BrandMark'
import { PublicHeaderAvatarMenu } from './PublicHeaderAvatarMenu'
import {
  PublicHeaderMobileDrawer,
  type PublicHeaderSectionLink,
} from './PublicHeaderMobileDrawer'

const SECTION_LINKS: readonly PublicHeaderSectionLink[] = [
  { num: '01', id: 'masalah', label: 'Masalah' },
  { num: '02', id: 'cara-kerja', label: 'Cara Kerja' },
  { num: '03', id: 'alur-verifikasi', label: 'Alur Verifikasi' },
]

export function PublicHeader() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const isHome = pathname === '/'
  const [activeSection, setActiveSection] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)
  const [hidden, setHidden] = useState(false)
  const [, setAuthTick] = useState(0)
  const scrollLockedRef = useRef(false)
  const scrollLockTimerRef = useRef<number | null>(null)
  const menuToggleBtnRef = useRef<HTMLButtonElement | null>(null)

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

  useEffect(() => {
    if (!isHome) return

    const syncActiveSection = () => {
      if (scrollLockedRef.current) return

      const threshold = window.innerHeight * 0.38
      let current = ''
      for (const item of SECTION_LINKS) {
        const el = document.getElementById(item.id)
        if (!el) continue
        const rect = el.getBoundingClientRect()
        if (rect.top <= threshold && rect.bottom > 120) {
          current = item.id
        }
      }
      setActiveSection(current)
    }

    const rafId = window.requestAnimationFrame(syncActiveSection)
    window.addEventListener('scroll', syncActiveSection, { passive: true })
    window.addEventListener('resize', syncActiveSection, { passive: true })

    return () => {
      window.cancelAnimationFrame(rafId)
      window.removeEventListener('scroll', syncActiveSection)
      window.removeEventListener('resize', syncActiveSection)
      if (scrollLockTimerRef.current !== null) {
        window.clearTimeout(scrollLockTimerRef.current)
      }
    }
  }, [isHome])

  useEffect(() => {
    if (!menuOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [menuOpen])

  function lockScrollSpy(durationMs: number) {
    scrollLockedRef.current = true
    if (scrollLockTimerRef.current !== null) {
      window.clearTimeout(scrollLockTimerRef.current)
    }
    scrollLockTimerRef.current = window.setTimeout(() => {
      scrollLockedRef.current = false
      scrollLockTimerRef.current = null
    }, durationMs)
  }

  function handleSectionClick(sectionId: string) {
    setMenuOpen(false)
    if (isHome) {
      setActiveSection(sectionId)
      lockScrollSpy(1150)
      scrollToSection(sectionId)
      return
    }
    navigate('/', { state: { scrollTo: sectionId } })
  }

  function handleBrandClick() {
    setMenuOpen(false)
    if (isHome) {
      setActiveSection('')
      lockScrollSpy(1050)
      scrollToTop()
    }
  }

  async function handleLogout() {
    await logoutSession()
    setMenuOpen(false)
    setAuthTick((n) => n + 1)
  }

  const isHeaderHidden = hidden && !menuOpen
  const viewerState = getViewerAuthState()
  const primaryNavCta =
    viewerState === 'returning'
      ? { to: '/login', label: 'Masuk' }
      : { to: '/login?mode=daftar', label: 'Daftar' }

  return (
    <>
      <header
        className={`sticky top-0 z-50 border-b border-hairline bg-canvas/92 backdrop-blur-md transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isHeaderHidden ? '-translate-y-full' : 'translate-y-0'
        }`}
      >
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <nav
            aria-label="Navigasi Utama"
            className="grid h-16 grid-cols-6 items-center gap-3 lg:h-[72px] lg:grid-cols-12"
          >
            <div className="col-span-4 lg:col-span-3">
              <Link
                to="/"
                onClick={handleBrandClick}
                className="inline-flex min-h-11 items-center no-underline"
              >
                <BrandMark tone="light" size="sm" />
              </Link>
            </div>

            <div className="nav-links-group hidden lg:col-span-6 lg:flex lg:items-center lg:justify-center lg:gap-1.5">
              {SECTION_LINKS.map((item) => {
                const isActive = isHome && activeSection === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-active={isActive ? 'true' : undefined}
                    aria-current={isActive ? 'location' : undefined}
                    onClick={() => handleSectionClick(item.id)}
                    className={`nav-link-box t-press min-h-10 px-4 text-sm font-medium ${
                      isActive ? 'font-semibold text-ink' : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    <span>{item.label}</span>
                  </button>
                )
              })}
            </div>

            <div className="hidden lg:col-span-3 lg:flex lg:items-center lg:justify-end lg:gap-2">
              {viewerState === 'authenticated' ? (
                <PublicHeaderAvatarMenu onLogout={handleLogout} />
              ) : (
                <>
                  {viewerState === 'visitor' && (
                    <Link
                      to="/login"
                      aria-current={pathname === '/login' ? 'page' : undefined}
                      className="nav-link-box t-press inline-flex min-h-10 items-center px-4 text-sm font-medium text-ink-muted no-underline hover:text-ink"
                    >
                      <span>Masuk</span>
                    </Link>
                  )}
                  <Link
                    to={primaryNavCta.to}
                    aria-current={pathname === primaryNavCta.to ? 'page' : undefined}
                    className="nav-btn-wipe t-press inline-flex min-h-11 items-center justify-between gap-2 rounded-full bg-ink px-5 text-sm font-semibold text-white no-underline"
                  >
                    <span className="whitespace-nowrap">{primaryNavCta.label}</span>
                    <ArrowRight
                      className="nav-btn-arrow size-4 shrink-0"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                  </Link>
                </>
              )}
            </div>

            <div className="col-span-2 flex justify-end lg:hidden">
              <button
                ref={menuToggleBtnRef}
                type="button"
                aria-expanded={menuOpen}
                aria-controls="mobile-nav-drawer"
                aria-label={menuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
                onClick={() => setMenuOpen((prev) => !prev)}
                className="t-press inline-grid size-11 place-content-center gap-[5px] rounded-full bg-ink text-white"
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

      <PublicHeaderMobileDrawer
        menuOpen={menuOpen}
        isHome={isHome}
        activeSection={activeSection}
        viewerState={viewerState}
        primaryNavCta={primaryNavCta}
        sectionLinks={SECTION_LINKS}
        triggerRef={menuToggleBtnRef}
        onSectionClick={handleSectionClick}
        onLogout={() => void handleLogout()}
        onClose={() => setMenuOpen(false)}
      />
    </>
  )
}
