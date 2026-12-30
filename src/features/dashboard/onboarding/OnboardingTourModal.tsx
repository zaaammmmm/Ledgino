import { useCallback, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { ArrowLeft, ArrowRight, X } from 'lucide-react'
import {
  computeCoachmarkLayout,
  findVisibleTarget,
  markTourSeen,
  TOUR_STEPS,
  type TargetRect,
} from '@/data/dashboard/onboardingTourSteps'

interface OnboardingTourModalProps {
  open: boolean
  currentPath: string
  onNavigate: (route: string) => void
  onClose: () => void
}

/**
 * Static First-Login Cross-Page Coachmark Tour:
 * Guides first-time users from Dashboard through Pesanan, Stok, Perlu Dicek,
 * Laporan, and Profil with zero animation drift on the spotlight box.
 */
export function OnboardingTourModal({
  open,
  currentPath,
  onNavigate,
  onClose,
}: OnboardingTourModalProps) {
  const [step, setStep] = useState(0)
  const [rect, setRect] = useState<TargetRect | null>(null)

  const handleFinish = useCallback(
    (returnToDashboard: boolean) => {
      markTourSeen()
      setStep(0)
      setRect(null)
      onClose()
      if (returnToDashboard && currentPath !== '/dashboard') {
        onNavigate('/dashboard')
      }
    },
    [currentPath, onClose, onNavigate],
  )

  const currentStep = TOUR_STEPS[step] ?? TOUR_STEPS[0]

  useEffect(() => {
    if (!open) return
    if (currentStep.route !== currentPath) {
      onNavigate(currentStep.route)
    }
  }, [open, currentStep.route, currentPath, onNavigate])

  const measureCurrentTarget = useCallback(
    (shouldScroll: boolean) => {
      if (!open || currentStep.route !== currentPath) return

      const el = findVisibleTarget(currentStep.selector)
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
    [open, currentPath, currentStep.route, currentStep.selector],
  )

  useEffect(() => {
    if (!open || currentStep.route !== currentPath) return

    const frame = window.requestAnimationFrame(() => measureCurrentTarget(true))
    // Static settle retries after route switch so spotlight never misses newly mounted targets
    const settleA = window.setTimeout(() => measureCurrentTarget(true), 140)
    const settleB = window.setTimeout(() => measureCurrentTarget(true), 360)

    const onViewportChange = () => measureCurrentTarget(false)
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleFinish(false)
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
      window.clearTimeout(settleA)
      window.clearTimeout(settleB)
      window.removeEventListener('resize', onViewportChange)
      window.removeEventListener('scroll', onViewportChange)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [open, currentPath, currentStep.route, measureCurrentTarget, handleFinish])

  if (
    !open ||
    typeof document === 'undefined' ||
    currentStep.route !== currentPath ||
    !rect
  ) {
    return null
  }

  const isLast = step === TOUR_STEPS.length - 1
  const layout = computeCoachmarkLayout(
    rect,
    window.innerWidth,
    window.innerHeight,
  )

  return createPortal(
    <div className="fixed inset-0 z-[9990] pointer-events-auto">
      <div
        aria-hidden="true"
        onClick={() => handleFinish(false)}
        className="fixed inset-0 bg-transparent"
      />

      <div
        aria-hidden="true"
        style={{
          top: `${layout.cutTop}px`,
          left: `${layout.cutLeft}px`,
          width: `${layout.cutWidth}px`,
          height: `${layout.cutHeight}px`,
          boxShadow: '0 0 0 9999px rgba(15, 23, 42, 0.56)',
        }}
        className="pointer-events-none fixed rounded-[22px] ring-2 ring-white/90"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="coachmark-title"
        style={{
          top: `${layout.cardTop}px`,
          left: `${layout.cardLeft}px`,
          width: `${layout.cardWidth}px`,
        }}
        className="fixed z-[9992] rounded-[18px] border border-hairline bg-surface p-4 text-left shadow-[0_20px_50px_rgba(15,23,42,0.3)] space-y-3"
      >
        {layout.arrowSide === 'top' && (
          <span
            aria-hidden="true"
            style={{ left: `${layout.arrowOffset - 7}px` }}
            className="absolute -top-[7px] size-3.5 rotate-45 border-l border-t border-hairline bg-surface"
          />
        )}
        {layout.arrowSide === 'bottom' && (
          <span
            aria-hidden="true"
            style={{ left: `${layout.arrowOffset - 7}px` }}
            className="absolute -bottom-[7px] size-3.5 rotate-45 border-r border-b border-hairline bg-surface"
          />
        )}
        {layout.arrowSide === 'left' && (
          <span
            aria-hidden="true"
            style={{ top: `${layout.arrowOffset - 7}px` }}
            className="absolute -left-[7px] size-3.5 rotate-45 border-l border-b border-hairline bg-surface"
          />
        )}

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span className="inline-flex items-center rounded-full bg-accent-soft px-2.5 py-0.5 text-[11px] font-bold text-accent tabular-nums">
              {step + 1} / {TOUR_STEPS.length}
            </span>
            <span className="rounded-full border border-hairline bg-canvas px-2 py-0.5 text-[10px] font-semibold text-ink-muted">
              {currentStep.pageLabel}
            </span>
          </div>
          <button
            type="button"
            aria-label="Tutup panduan"
            onClick={() => handleFinish(false)}
            className="t-press inline-flex size-8 items-center justify-center rounded-full text-ink-muted hover:bg-canvas hover:text-ink"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-1">
          <h2
            id="coachmark-title"
            className="text-sm sm:text-base font-bold leading-snug text-ink"
          >
            {currentStep.title}
          </h2>
          <p className="text-xs sm:text-sm font-medium leading-relaxed text-ink-muted">
            {currentStep.body}
          </p>
        </div>

        <div className="flex items-center justify-between gap-2 pt-1">
          {step > 0 ? (
            <button
              type="button"
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              className="t-press inline-flex min-h-10 items-center gap-1 rounded-full border border-hairline bg-surface px-3.5 text-xs font-semibold text-ink hover:border-ink/40"
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              <span>Kembali</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleFinish(false)}
              className="t-press inline-flex min-h-10 items-center rounded-full px-2.5 text-xs font-semibold text-ink-muted hover:text-ink"
            >
              Lewati
            </button>
          )}

          {isLast ? (
            <button
              type="button"
              onClick={() => handleFinish(true)}
              className="t-press inline-flex min-h-10 items-center gap-1.5 rounded-full bg-ink px-4 text-xs font-semibold text-white hover:bg-ink-hover"
            >
              <span>Mulai Pakai</span>
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() =>
                setStep((s) => Math.min(TOUR_STEPS.length - 1, s + 1))
              }
              className="t-press inline-flex min-h-10 items-center gap-1.5 rounded-full bg-ink px-4 text-xs font-semibold text-white hover:bg-ink-hover"
            >
              <span>Lanjut</span>
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body,
  )
}
