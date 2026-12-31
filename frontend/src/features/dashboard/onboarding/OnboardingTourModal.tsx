import { useCallback, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Compass } from 'lucide-react'
import {
  computeCoachmarkLayout,
  findVisibleTarget,
  markTourSeen,
  TOUR_STEPS,
  type TargetRect,
} from '@/data/dashboard/onboardingTourSteps'
import { TourCoachmarkCard } from './TourCoachmarkCard'
import { TourSpotlightBackdrop } from './TourSpotlightBackdrop'

interface OnboardingTourModalProps {
  open: boolean
  currentPath: string
  onNavigate: (route: string) => void
  onClose: () => void
}

/**
 * Interactive cross-page coachmark tour.
 * Leaves the highlighted area clickable while outside dim strips absorb stray
 * clicks. Follows user-initiated route changes instead of snapping them back.
 */
export function OnboardingTourModal({
  open,
  currentPath,
  onNavigate,
  onClose,
}: OnboardingTourModalProps) {
  const [step, setStep] = useState(0)
  const [rect, setRect] = useState<TargetRect | null>(null)
  const [isMinimized, setIsMinimized] = useState(false)
  const [prevOpen, setPrevOpen] = useState(open)
  const [prevPath, setPrevPath] = useState(currentPath)
  const [expectedRoute, setExpectedRoute] = useState<string | null>(null)

  if (open !== prevOpen) {
    setPrevOpen(open)
    if (open) {
      setIsMinimized(false)
      setExpectedRoute(null)
      const matchIdx = TOUR_STEPS.findIndex((s) => s.route === currentPath)
      if (matchIdx >= 0) setStep(matchIdx)
    }
  } else if (currentPath !== prevPath) {
    setPrevPath(currentPath)
    if (open) {
      if (expectedRoute === currentPath) {
        setExpectedRoute(null)
      } else {
        // User clicked a highlighted link/button that navigated elsewhere.
        const active = TOUR_STEPS[step] ?? TOUR_STEPS[0]
        if (active.route !== currentPath) {
          const matchIdx = TOUR_STEPS.findIndex((s) => s.route === currentPath)
          if (matchIdx >= 0) setStep(matchIdx)
        }
      }
    }
  }

  const handleFinish = useCallback(
    (returnToDashboard: boolean) => {
      markTourSeen()
      setStep(0)
      setRect(null)
      setIsMinimized(false)
      setExpectedRoute(null)
      onClose()
      if (returnToDashboard && currentPath !== '/dashboard') {
        onNavigate('/dashboard')
      }
    },
    [currentPath, onClose, onNavigate],
  )

  const goToStep = useCallback(
    (nextIndex: number) => {
      const clamped = Math.max(0, Math.min(TOUR_STEPS.length - 1, nextIndex))
      const target = TOUR_STEPS[clamped]
      setStep(clamped)
      setIsMinimized(false)
      if (target.route !== currentPath) {
        setExpectedRoute(target.route)
        onNavigate(target.route)
      }
    },
    [currentPath, onNavigate],
  )

  const currentStep = TOUR_STEPS[step] ?? TOUR_STEPS[0]

  const measureCurrentTarget = useCallback(
    (shouldScroll: boolean) => {
      if (!open || isMinimized || currentStep.route !== currentPath) return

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
    [open, isMinimized, currentPath, currentStep.route, currentStep.selector],
  )

  useEffect(() => {
    if (!open || isMinimized || currentStep.route !== currentPath) return

    const frame = window.requestAnimationFrame(() => measureCurrentTarget(true))
    const settleA = window.setTimeout(() => measureCurrentTarget(true), 140)
    const settleB = window.setTimeout(() => measureCurrentTarget(true), 360)

    const targetEl = findVisibleTarget(currentStep.selector)
    const resizeObserver =
      targetEl && typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => measureCurrentTarget(false))
        : null
    if (targetEl && resizeObserver) resizeObserver.observe(targetEl)

    const onViewportChange = () => measureCurrentTarget(false)
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName
      const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT'
      if (e.key === 'Escape') {
        handleFinish(false)
      } else if (!isTyping && e.key === 'ArrowRight') {
        goToStep(step + 1)
      } else if (!isTyping && e.key === 'ArrowLeft') {
        goToStep(step - 1)
      }
    }

    window.addEventListener('resize', onViewportChange, { passive: true })
    window.addEventListener('scroll', onViewportChange, { passive: true })
    window.addEventListener('keydown', onKeyDown)

    return () => {
      window.cancelAnimationFrame(frame)
      window.clearTimeout(settleA)
      window.clearTimeout(settleB)
      resizeObserver?.disconnect()
      window.removeEventListener('resize', onViewportChange)
      window.removeEventListener('scroll', onViewportChange)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [
    open,
    isMinimized,
    step,
    currentPath,
    currentStep.route,
    currentStep.selector,
    measureCurrentTarget,
    goToStep,
    handleFinish,
  ])

  if (!open || typeof document === 'undefined') return null

  if (isMinimized) {
    return createPortal(
      <button
        type="button"
        onClick={() => setIsMinimized(false)}
        aria-label={`Lanjutkan panduan langkah ${step + 1} dari ${TOUR_STEPS.length}`}
        className="t-press fixed right-4 bottom-[calc(5.25rem+env(safe-area-inset-bottom,0px))] z-[9992] inline-flex min-h-11 items-center gap-2 rounded-full border border-white/15 bg-ink px-4 text-xs font-semibold text-white shadow-[0_14px_30px_rgba(15,23,42,0.28)] hover:bg-ink-hover lg:bottom-5"
      >
        <Compass className="size-4 text-focus-dark" aria-hidden="true" />
        <span className="tabular-nums">
          Panduan {step + 1}/{TOUR_STEPS.length}
        </span>
      </button>,
      document.body,
    )
  }

  if (currentStep.route !== currentPath || !rect) return null

  const layout = computeCoachmarkLayout(
    rect,
    window.innerWidth,
    window.innerHeight,
  )

  return createPortal(
    <div className="pointer-events-none fixed inset-0 z-[9990]">
      <TourSpotlightBackdrop layout={layout} />
      <TourCoachmarkCard
        step={step}
        totalSteps={TOUR_STEPS.length}
        currentStep={currentStep}
        layout={layout}
        onBack={() => goToStep(step - 1)}
        onNext={() => goToStep(step + 1)}
        onFinish={handleFinish}
        onMinimize={() => setIsMinimized(true)}
      />
    </div>,
    document.body,
  )
}
