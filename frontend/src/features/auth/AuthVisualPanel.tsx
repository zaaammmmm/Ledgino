import { useEffect, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import { Link } from 'react-router-dom'
import { BrandMark } from '@/components/BrandMark'
import { AUTH_SLIDES } from '@/data/authSlides'
import { AuthClayDesk3D } from './AuthClayDesk3D'

export type AuthVisualMode = 'masuk' | 'daftar'

interface AuthVisualPanelProps {
  mode: AuthVisualMode
  compact?: boolean
  className?: string
}

// Calm photography cyclorama sweep: soft overhead studio light + gentle tonal depth, zero pattern clutter
const SLIDE_BACKDROPS = [
  // 01 · Cek Mutasi: cool slate-mist studio sweep
  'radial-gradient(ellipse 85% 58% at 50% 34%, rgba(255, 255, 255, 0.72) 0%, rgba(255, 255, 255, 0) 70%), linear-gradient(180deg, #edf2f7 0%, #e4ecf4 56%, #d8e3ee 100%)',
  // 02 · Tahan Rawan: warm alabaster-stone studio sweep
  'radial-gradient(ellipse 85% 58% at 50% 34%, rgba(255, 253, 248, 0.72) 0%, rgba(255, 253, 248, 0) 70%), linear-gradient(180deg, #f3f0e8 0%, #ebe5d9 56%, #e0d8c9 100%)',
  // 03 · Kendali Pemilik: calm mineral-sage studio sweep
  'radial-gradient(ellipse 85% 58% at 50% 34%, rgba(252, 255, 253, 0.72) 0%, rgba(252, 255, 253, 0) 70%), linear-gradient(180deg, #ecf3ef 0%, #e2ece6 56%, #d5e4dc 100%)',
] as const

export function AuthVisualPanel({
  mode,
  compact = false,
  className = '',
}: AuthVisualPanelProps) {
  const [slideIndex, setSlideIndex] = useState(0)
  const [isPaused, setIsPaused] = useState(false)
  const [isDragging3D, setIsDragging3D] = useState(false)

  useEffect(() => {
    if (isPaused || isDragging3D) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = window.setTimeout(() => {
      setSlideIndex((prev) => (prev + 1) % AUTH_SLIDES.length)
    }, 5200)
    return () => window.clearTimeout(timer)
  }, [slideIndex, isPaused, isDragging3D])

  const activeSlide = AUTH_SLIDES[slideIndex]
  const backdropStyle = { background: SLIDE_BACKDROPS[slideIndex] }

  if (compact) {
    return (
      <aside
        aria-label="Visual meja kasir 3D Ledgino"
        style={backdropStyle}
        className={`relative overflow-hidden border-b border-hairline px-4 pt-3.5 pb-3 text-ink transition-[background] duration-500 ${className}`}
      >
        <div className="relative z-10 flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-ink-muted">
            {activeSlide.chip}
          </span>
          <div className="flex items-center gap-0.5">
            <div
              role="tablist"
              aria-label="Pilih sorotan fitur Ledgino"
              className="flex items-center gap-0.5"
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
                    className="flex min-h-11 min-w-11 items-center justify-center"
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
            <button
              type="button"
              aria-label={isPaused ? 'Lanjutkan rotasi sorotan' : 'Jeda rotasi sorotan'}
              aria-pressed={isPaused}
              onClick={() => setIsPaused((prev) => !prev)}
              className="t-press inline-flex size-11 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-surface/70 hover:text-ink"
            >
              {isPaused ? (
                <Play className="size-3.5" strokeWidth={2} aria-hidden="true" />
              ) : (
                <Pause className="size-3.5" strokeWidth={2} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        <div className="relative z-10 -mx-4">
          <AuthClayDesk3D
            mode={mode}
            activeSlide={slideIndex}
            compact
            onDraggingChange={setIsDragging3D}
          />
        </div>

        <div
          key={`compact-slide-${slideIndex}`}
          className="t-panel-swap relative z-10 flex items-baseline justify-between gap-2 border-t border-hairline pt-2.5"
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
      style={backdropStyle}
      className={`relative flex h-full flex-col justify-between overflow-hidden p-6 text-ink transition-[background] duration-500 sm:p-7 lg:p-8 ${className}`}
    >
      {/* Top editorial bar: BrandMark + quiet mono index */}
      <div className="relative z-10 flex items-center justify-between gap-3">
        <Link
          to="/"
          aria-label="Ledgino, Beranda"
          className="inline-flex items-center no-underline"
        >
          <BrandMark tone="light" size="sm" />
        </Link>
        <span className="text-xs font-semibold text-ink-muted">
          {activeSlide.chip}
        </span>
      </div>

      {/* Center: Real-time Three.js Isometric Matte-Clay Cashier & Ledger Diorama (360° drag-rotatable) */}
      <div className="relative z-10 -mx-6 my-1 sm:-mx-7 lg:-mx-8">
        <AuthClayDesk3D
          mode={mode}
          activeSlide={slideIndex}
          onDraggingChange={setIsDragging3D}
        />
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

        <div className="flex items-center justify-center gap-1 border-t border-hairline pt-4">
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
                  className="flex min-h-11 min-w-11 items-center justify-center"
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
            aria-label={isPaused ? 'Lanjutkan rotasi sorotan' : 'Jeda rotasi sorotan'}
            aria-pressed={isPaused}
            onClick={() => setIsPaused((prev) => !prev)}
            className="t-press inline-flex size-11 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-surface/70 hover:text-ink"
          >
            {isPaused ? (
              <Play className="size-3.5" strokeWidth={2} aria-hidden="true" />
            ) : (
              <Pause className="size-3.5" strokeWidth={2} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
    </aside>
  )
}
