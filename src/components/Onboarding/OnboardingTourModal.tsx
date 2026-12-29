import { useCallback, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { ArrowLeft, ArrowRight, X } from 'lucide-react'

const STORAGE_KEY = 'ledgino_coachmark_seen_v1'

interface TourStep {
  id: string
  selector: string
  title: string
  body: string
}

const TOUR_STEPS: TourStep[] = [
  {
    id: 'hero',
    selector: '[data-tour="hero-quota"]',
    title: 'Ringkasan Dapur Hari Ini',
    body: 'Pantau sisa loyang kosong dan uang masuk di sini begitu membuka aplikasi.',
  },
  {
    id: 'quota',
    selector: '[data-tour="quota-board"]',
    title: 'Kapasitas Loyang & Kas',
    body: 'Pilih jadwal masak untuk melihat porsi dipesan, tersisa, dan selisihnya.',
  },
  {
    id: 'console',
    selector: '[data-tour="check-console"]',
    title: 'Cocokkan Struk Otomatis',
    body: 'Tekan Periksa Struk agar asisten mencocokkan semua bukti transfer ke mutasi e-wallet.',
  },
  {
    id: 'nav',
    selector: '[data-tour="nav-dock"]',
    title: 'Pindah Menu Satu Ketuk',
    body: 'Buka Pesanan, Stok, Cek, atau Rekap dari bilah menu ini kapan saja.',
  },
]

interface TargetRect {
  top: number
  left: number
  width: number
  height: number
}

function findVisibleTarget(selector: string): HTMLElement | null {
  const nodes = document.querySelectorAll<HTMLElement>(selector)
  for (const el of nodes) {
    const rect = el.getBoundingClientRect()
    const style = window.getComputedStyle(el)
    if (
      style.display !== 'none' &&
      style.visibility !== 'hidden' &&
      rect.width > 0 &&
      rect.height > 0
    ) {
      return el
    }
  }
  return null
}

function markTourSeen(): void {
  try {
    localStorage.setItem(STORAGE_KEY, '1')
  } catch {
    // Ignore storage errors
  }
}

interface OnboardingTourModalProps {
  open: boolean
  onClose: () => void
}

/**
 * Interactive Spotlight Coachmark Tour:
 * Highlights real on-screen dashboard elements with a smooth spotlight cutout
 * and anchors a compact directional tooltip popover directly to the target.
 */
export function OnboardingTourModal({
  open,
  onClose,
}: OnboardingTourModalProps) {
  const [step, setStep] = useState(0)
  const [rect, setRect] = useState<TargetRect | null>(null)

  const handleFinish = useCallback(() => {
    markTourSeen()
    setStep(0)
    setRect(null)
    onClose()
  }, [onClose])

  const measureCurrentTarget = useCallback(
    (shouldScroll: boolean) => {
      if (!open) return
      const current = TOUR_STEPS[step]
      if (!current) return

      const el = findVisibleTarget(current.selector)
      if (!el) {
        setRect(null)
        return
      }

      if (shouldScroll) {
        const isFixed = window.getComputedStyle(el).position === 'fixed'
        if (!isFixed) {
          el.scrollIntoView({ behavior: 'auto', block: 'center' })
        }
      }

      const r = el.getBoundingClientRect()
      setRect({
        top: r.top,
        left: r.left,
        width: r.width,
        height: r.height,
      })
    },
    [open, step],
  )

  useEffect(() => {
    if (!open) return
    const frame = window.requestAnimationFrame(() =>
      measureCurrentTarget(true),
    )
    // Fallback measure after route transition settles (keeps positioning static, no missed targets)
    const settleTimer = window.setTimeout(() => {
      measureCurrentTarget(true)
    }, 120)

    const onViewportChange = () => measureCurrentTarget(false)
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleFinish()
      } else if (e.key === 'ArrowRight') {
        setStep((s) => Math.min(TOUR_STEPS.length - 1, s + 1))
      } else if (e.key === 'ArrowLeft') {
        setStep((s) => Math.max(0, s - 1))
      }
    }

    window.addEventListener('resize', onViewportChange, { passive: true })
    window.addEventListener('scroll', onViewportChange, { passive: true })
    window.addEventListener('keydown', onKeyDown)

    return () => {
      window.cancelAnimationFrame(frame)
      window.clearTimeout(settleTimer)
      window.removeEventListener('resize', onViewportChange)
      window.removeEventListener('scroll', onViewportChange)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [open, step, measureCurrentTarget, handleFinish])

  if (!open || typeof document === 'undefined' || !rect) return null

  const current = TOUR_STEPS[step] ?? TOUR_STEPS[0]
  const isLast = step === TOUR_STEPS.length - 1

  const vw = window.innerWidth
  const vh = window.innerHeight
  const pad = 6
  const cutTop = Math.max(4, rect.top - pad)
  const cutLeft = Math.max(4, rect.left - pad)
  const cutWidth = Math.min(vw - 8, rect.width + pad * 2)
  const cutHeight = Math.min(vh - 8, rect.height + pad * 2)

  // Compact tooltip card positioning anchored to the spotlighted element
  const cardWidth = Math.min(312, vw - 24)
  const estCardHeight = 168
  const spaceBelow = vh - (cutTop + cutHeight)
  const spaceAbove = cutTop
  const isLeftRail = cutLeft < 90 && cutWidth < 110 && cutHeight > 220

  let cardTop: number
  let cardLeft: number
  let arrowSide: 'top' | 'bottom' | 'left'
  let arrowOffset: number

  if (isLeftRail) {
    // Desktop left floating vertical rail: place popover to its right
    arrowSide = 'left'
    cardLeft = Math.min(vw - cardWidth - 12, cutLeft + cutWidth + 14)
    cardTop = Math.max(
      16,
      Math.min(vh - estCardHeight - 16, cutTop + cutHeight / 2 - estCardHeight / 2),
    )
    arrowOffset = Math.max(
      24,
      Math.min(estCardHeight - 24, cutTop + cutHeight / 2 - cardTop),
    )
  } else if (spaceBelow >= estCardHeight + 16 || spaceBelow >= spaceAbove) {
    // Place below target with pointer pointing UP at target
    arrowSide = 'top'
    cardTop = Math.min(vh - estCardHeight - 14, cutTop + cutHeight + 12)
    const targetCenterX = cutLeft + cutWidth / 2
    cardLeft = Math.max(
      12,
      Math.min(vw - cardWidth - 12, targetCenterX - cardWidth / 2),
    )
    arrowOffset = Math.max(22, Math.min(cardWidth - 22, targetCenterX - cardLeft))
  } else {
    // Place above target (e.g. Mobile Bottom Navbar) with pointer pointing DOWN at target
    arrowSide = 'bottom'
    cardTop = Math.max(14, cutTop - estCardHeight - 12)
    const targetCenterX = cutLeft + cutWidth / 2
    cardLeft = Math.max(
      12,
      Math.min(vw - cardWidth - 12, targetCenterX - cardWidth / 2),
    )
    arrowOffset = Math.max(22, Math.min(cardWidth - 22, targetCenterX - cardLeft))
  }

  return createPortal(
    <div className="fixed inset-0 z-[9990] pointer-events-auto">
      {/* Transparent Click-Away Shield (Backdrop dim is drawn cleanly by cutout box-shadow) */}
      <div
        aria-hidden="true"
        onClick={handleFinish}
        className="fixed inset-0 bg-transparent"
      />

      {/* Static Spotlight Cutout Ring (Zero animation so target box never drifts or misses) */}
      <div
        aria-hidden="true"
        style={{
          top: `${cutTop}px`,
          left: `${cutLeft}px`,
          width: `${cutWidth}px`,
          height: `${cutHeight}px`,
          boxShadow: '0 0 0 9999px rgba(15, 23, 42, 0.56)',
        }}
        className="pointer-events-none fixed rounded-[22px] ring-2 ring-white/90"
      />

      {/* Static Pointing Coachmark Popover */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="coachmark-title"
        style={{
          top: `${cardTop}px`,
          left: `${cardLeft}px`,
          width: `${cardWidth}px`,
        }}
        className="fixed z-[9992] rounded-[18px] border border-hairline bg-surface p-4 text-left shadow-[0_20px_50px_rgba(15,23,42,0.3)] space-y-3"
      >
        {/* Directional Pointer Arrow */}
        {arrowSide === 'top' && (
          <span
            aria-hidden="true"
            style={{ left: `${arrowOffset - 7}px` }}
            className="absolute -top-[7px] size-3.5 rotate-45 border-l border-t border-hairline bg-surface"
          />
        )}
        {arrowSide === 'bottom' && (
          <span
            aria-hidden="true"
            style={{ left: `${arrowOffset - 7}px` }}
            className="absolute -bottom-[7px] size-3.5 rotate-45 border-r border-b border-hairline bg-surface"
          />
        )}
        {arrowSide === 'left' && (
          <span
            aria-hidden="true"
            style={{ top: `${arrowOffset - 7}px` }}
            className="absolute -left-[7px] size-3.5 rotate-45 border-l border-b border-hairline bg-surface"
          />
        )}

        {/* Top Step Indicator + Close */}
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center rounded-full bg-accent-soft px-2.5 py-0.5 text-[11px] font-bold text-accent tabular-nums">
            {step + 1} / {TOUR_STEPS.length}
          </span>
          <button
            type="button"
            aria-label="Tutup panduan"
            onClick={handleFinish}
            className="t-press inline-flex size-8 items-center justify-center rounded-full text-ink-muted hover:bg-canvas hover:text-ink"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        {/* Short Pointed Explanation */}
        <div className="space-y-1">
          <h2
            id="coachmark-title"
            className="text-sm sm:text-base font-bold leading-snug text-ink"
          >
            {current.title}
          </h2>
          <p className="text-xs sm:text-sm font-medium leading-relaxed text-ink-muted">
            {current.body}
          </p>
        </div>

        {/* Compact Thumb-Ready Controls */}
        <div className="flex items-center justify-between gap-2 pt-1">
          {step > 0 ? (
            <button
              type="button"
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              className="t-press inline-flex min-h-11 items-center gap-1 rounded-full border border-hairline bg-canvas px-3.5 text-xs font-semibold text-ink hover:border-ink/40"
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              <span>Kembali</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleFinish}
              className="t-press inline-flex min-h-11 items-center rounded-full px-2.5 text-xs font-semibold text-ink-muted hover:text-ink"
            >
              Lewati
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              if (isLast) {
                handleFinish()
              } else {
                setStep((s) => s + 1)
              }
            }}
            className="t-press inline-flex min-h-11 items-center gap-1.5 rounded-full bg-ink px-4 text-xs font-semibold text-white hover:bg-ink-hover"
          >
            <span>{isLast ? 'Selesai' : 'Lanjut'}</span>
            {!isLast && <ArrowRight className="size-3.5" aria-hidden="true" />}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
