import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { BrandMark } from '@/components/BrandMark'
import { AUTH_SLIDES } from '@/data/authSlides'

export function AuthVisualPanel() {
  const [slideIndex, setSlideIndex] = useState(0)

  // Gentle auto-rotation for the left visual showcase (honors reduced motion)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = window.setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % AUTH_SLIDES.length)
    }, 6000)
    return () => window.clearInterval(timer)
  }, [])

  const activeSlide = AUTH_SLIDES[slideIndex]

  return (
    <aside
      data-surface="dark"
      aria-label="Ringkasan visual Ledgino"
      className="relative flex flex-col justify-between overflow-hidden rounded-[20px] bg-night p-6 text-on-night sm:p-8 lg:col-span-6 lg:p-9"
    >
      {/* Atmospheric dusk horizon wash in Wayfarer sky + trust-blue tokens */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 84% 16%, rgba(56, 189, 248, 0.28) 0%, transparent 52%), radial-gradient(circle at 14% 88%, rgba(3, 105, 161, 0.32) 0%, transparent 56%)',
        }}
      />

      {/* Top brand mark */}
      <div className="relative z-10 flex items-center justify-between gap-3">
        <Link
          to="/"
          aria-label="Ledgino — Beranda"
          className="inline-flex items-center no-underline"
        >
          <BrandMark tone="dark" size="sm" />
        </Link>
        <span className="rounded-full border border-white/15 bg-white/8 px-3 py-1 text-[11px] font-semibold tracking-[0.02em] text-white/80 tabular-nums">
          {activeSlide.chip}
        </span>
      </div>

      {/* Center clay-bevel isometric ledger layers (desktop/tablet showcase) */}
      <div
        aria-hidden="true"
        className="relative z-10 my-6 hidden items-center justify-center sm:flex"
      >
        <svg
          viewBox="0 0 360 210"
          className="h-auto w-full max-w-[320px] overflow-visible"
        >
          <defs>
            <linearGradient id="auth-slab-sky" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#0284c7" />
            </linearGradient>
            <linearGradient id="auth-slab-amber" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fcd34d" />
              <stop offset="100%" stopColor="#d97706" />
            </linearGradient>
            <linearGradient id="auth-slab-mint" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#34d399" />
              <stop offset="100%" stopColor="#059669" />
            </linearGradient>
          </defs>

          <g opacity="0.16" stroke="#94a3b8" strokeWidth="1" fill="none">
            <path d="M180 28 L322 105 L180 182 L38 105 Z" />
            <path d="M144 48 L286 125" />
            <path d="M109 67 L251 144" />
            <path d="M73 86 L215 163" />
            <path d="M215 48 L73 125" />
            <path d="M251 67 L109 144" />
            <path d="M286 86 L144 163" />
          </g>

          <g
            style={{
              transform: slideIndex === 2 ? 'translateY(-6px)' : 'translateY(0px)',
              transition: 'transform 520ms cubic-bezier(0.22, 1, 0.36, 1)',
              opacity: slideIndex === 2 ? 1 : 0.45,
            }}
          >
            <polygon
              points="180,104 268,146 180,188 92,146"
              fill="#065f46"
              stroke="#065f46"
              strokeWidth="12"
              strokeLinejoin="round"
            />
            <polygon
              points="180,96 268,138 180,180 92,138"
              fill="url(#auth-slab-mint)"
              stroke="#34d399"
              strokeWidth="10"
              strokeLinejoin="round"
            />
          </g>

          <g
            style={{
              transform: slideIndex === 1 ? 'translateY(-7px)' : 'translateY(0px)',
              transition: 'transform 520ms cubic-bezier(0.22, 1, 0.36, 1)',
              opacity: slideIndex === 1 ? 1 : 0.55,
            }}
          >
            <polygon
              points="180,68 268,110 180,152 92,110"
              fill="#92400e"
              stroke="#92400e"
              strokeWidth="12"
              strokeLinejoin="round"
            />
            <polygon
              points="180,60 268,102 180,144 92,102"
              fill="url(#auth-slab-amber)"
              stroke="#fcd34d"
              strokeWidth="10"
              strokeLinejoin="round"
            />
          </g>

          <g
            style={{
              transform: slideIndex === 0 ? 'translateY(-8px)' : 'translateY(0px)',
              transition: 'transform 520ms cubic-bezier(0.22, 1, 0.36, 1)',
              opacity: slideIndex === 0 ? 1 : 0.65,
            }}
          >
            <polygon
              points="180,32 268,74 180,116 92,74"
              fill="#075985"
              stroke="#075985"
              strokeWidth="12"
              strokeLinejoin="round"
            />
            <polygon
              points="180,24 268,66 180,108 92,66"
              fill="url(#auth-slab-sky)"
              stroke="#7dd3fc"
              strokeWidth="10"
              strokeLinejoin="round"
            />
            <polygon
              points="180,44 224,66 180,88 136,66"
              fill="rgba(255,255,255,0.22)"
              stroke="rgba(255,255,255,0.45)"
              strokeWidth="3"
              strokeLinejoin="round"
            />
          </g>
        </svg>
      </div>

      {/* Bottom headline + caption + 3-dot slide indicator */}
      <div className="relative z-10 mt-6 space-y-4 sm:mt-0">
        <div key={`slide-${slideIndex}`} className="animate-tab-swap space-y-2">
          <p className="font-display text-2xl font-bold leading-[1.12] tracking-[-0.028em] text-white sm:text-[1.85rem]">
            <span className="block">{activeSlide.titleLine1}</span>
            <span className="block text-white/88">{activeSlide.titleLine2}</span>
          </p>
          <p className="max-w-[36ch] text-sm leading-relaxed text-white/70">
            {activeSlide.caption}
          </p>
        </div>

        <div className="flex items-center justify-between gap-4 pt-1">
          <div
            role="tablist"
            aria-label="Pilih sorotan fitur Ledgino"
            className="flex items-center gap-2"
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
                  className="flex h-6 items-center px-0.5"
                >
                  <span
                    className={`block h-1.5 rounded-full transition-all duration-300 ${
                      isCurrent
                        ? 'w-7 bg-white'
                        : 'w-1.5 bg-white/35 hover:bg-white/60'
                    }`}
                  />
                </button>
              )
            })}
          </div>

          <span
            className="text-xs font-semibold tabular-nums"
            style={{ color: activeSlide.accent }}
          >
            {activeSlide.metric}
          </span>
        </div>
      </div>
    </aside>
  )
}
