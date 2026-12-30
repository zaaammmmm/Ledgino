import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { BrandMark } from '@/components/BrandMark'
import { AUTH_SLIDES } from '@/data/authSlides'
import { AuthClayDesk3D } from './AuthClayDesk3D'

export type AuthVisualMode = 'masuk' | 'daftar'

interface AuthVisualPanelProps {
  mode: AuthVisualMode
  onSwitchMode: (nextMode: AuthVisualMode) => void
  compact?: boolean
  className?: string
}

export function AuthVisualPanel({
  mode,
  onSwitchMode,
  compact = false,
  className = '',
}: AuthVisualPanelProps) {
  const [slideIndex, setSlideIndex] = useState(0)

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = window.setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % AUTH_SLIDES.length)
    }, 5200)
    return () => window.clearInterval(timer)
  }, [])

  const activeSlide = AUTH_SLIDES[slideIndex]
  const isRegister = mode === 'daftar'

  if (compact) {
    return (
      <aside
        aria-label="Visual meja kasir 3D Ledgino"
        className={`relative overflow-hidden rounded-[18px] border border-hairline bg-[#eef2f6] px-4 pt-3 pb-3 text-ink ${className}`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[10px] font-semibold tracking-[0.04em] text-ink-muted tabular-nums">
            {activeSlide.chip}
          </span>
          <div
            role="tablist"
            aria-label="Pilih sorotan fitur Ledgino"
            className="flex items-center gap-1"
          >
            {AUTH_SLIDES.map((slide, idx) => {
              const isCurrent = idx === slideIndex
              return (
                <button
                  key={slide.chip}
                  type="button"
                  role="tab"
                  aria-selected={isCurrent}
                  aria-label={`Sorotan ${idx + 1}: ${slide.chip}`}
                  onClick={() => setSlideIndex(idx)}
                  className="flex h-7 items-center px-0.5"
                >
                  <span
                    className={`block h-1.5 rounded-full transition-all duration-300 ${
                      isCurrent ? 'w-5 bg-ink' : 'w-1.5 bg-ink/25'
                    }`}
                  />
                </button>
              )
            })}
          </div>
        </div>

        <div className="-mx-2">
          <AuthClayDesk3D mode={mode} activeSlide={slideIndex} compact />
        </div>

        <div
          key={`compact-slide-${slideIndex}`}
          className="t-panel-swap flex items-baseline justify-between gap-2 border-t border-hairline pt-2.5"
        >
          <p className="truncate font-display text-sm font-bold tracking-[-0.02em] text-ink">
            {activeSlide.titleLine1}{' '}
            <span className="text-accent">{activeSlide.titleLine2}</span>
          </p>
          <span className="shrink-0 font-mono text-[10px] font-semibold text-ink-muted tabular-nums">
            {activeSlide.metric}
          </span>
        </div>
      </aside>
    )
  }

  return (
    <aside
      aria-label="Visual meja kasir 3D Ledgino"
      className={`relative flex h-full flex-col justify-between overflow-hidden rounded-[22px] border border-hairline bg-[#eef2f6] p-5 text-ink sm:p-7 lg:p-8 ${className}`}
    >
      {/* Top editorial bar: BrandMark + quiet mono index */}
      <div className="relative z-10 flex items-center justify-between gap-3">
        <Link
          to="/"
          aria-label="Ledgino — Beranda"
          className="inline-flex items-center no-underline"
        >
          <BrandMark tone="light" size="sm" />
        </Link>
        <span className="font-mono text-[11px] font-medium tracking-[0.04em] text-ink-muted tabular-nums">
          {activeSlide.chip}
        </span>
      </div>

      {/* Center: Real-time Three.js Isometric Matte-Clay Cashier & Ledger Diorama */}
      <div className="relative z-10 -mx-2 my-1">
        <AuthClayDesk3D mode={mode} activeSlide={slideIndex} />
      </div>

      {/* Bottom editorial caption + slide switcher + direct mode switch button */}
      <div className="relative z-10 space-y-4">
        <div key={`slide-${slideIndex}`} className="t-panel-swap space-y-1.5">
          <div className="flex items-baseline justify-between gap-3">
            <p className="font-display text-xl font-bold leading-[1.14] tracking-[-0.028em] text-ink sm:text-[1.55rem]">
              <span>{activeSlide.titleLine1}</span>{' '}
              <span className="text-accent">{activeSlide.titleLine2}</span>
            </p>
          </div>
          <p className="max-w-[40ch] text-xs sm:text-sm leading-relaxed text-ink-muted">
            {activeSlide.caption}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline pt-4">
          <div
            role="tablist"
            aria-label="Pilih sorotan fitur Ledgino"
            className="flex items-center gap-1.5"
          >
            {AUTH_SLIDES.map((slide, idx) => {
              const isCurrent = idx === slideIndex
              return (
                <button
                  key={slide.chip}
                  type="button"
                  role="tab"
                  aria-selected={isCurrent}
                  aria-label={`Sorotan ${idx + 1}: ${slide.chip}`}
                  onClick={() => setSlideIndex(idx)}
                  className="flex h-7 items-center px-0.5"
                >
                  <span
                    className={`block h-1.5 rounded-full transition-all duration-300 ${
                      isCurrent
                        ? 'w-7 bg-ink'
                        : 'w-1.5 bg-ink/25 hover:bg-ink/50'
                    }`}
                  />
                </button>
              )
            })}
          </div>

          <button
            type="button"
            onClick={() => onSwitchMode(isRegister ? 'masuk' : 'daftar')}
            className="t-press inline-flex min-h-10 items-center gap-2 rounded-full border border-hairline bg-surface px-4 text-xs font-semibold text-ink hover:border-ink whitespace-nowrap"
          >
            {isRegister ? (
              <>
                <ArrowLeft className="size-3.5" strokeWidth={2} aria-hidden="true" />
                <span>Masuk ke Akun</span>
              </>
            ) : (
              <>
                <span>Daftar Akun Baru</span>
                <ArrowRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      </div>
    </aside>
  )
}
