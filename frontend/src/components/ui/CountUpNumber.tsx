import { useEffect, useRef, useState } from 'react'

interface CountUpNumberProps {
  value: number
  duration?: number
  format?: (val: number) => string
  className?: string
}

/**
 * Counts smoothly from 0 (on mount) or previous settled value (on update) to target value.
 * Safe under React 19 StrictMode double-effect invocation and respects prefers-reduced-motion.
 */
export function CountUpNumber({
  value,
  duration = 560,
  format,
  className,
}: CountUpNumberProps) {
  const safeTarget = Number.isFinite(value) ? value : 0
  const [display, setDisplay] = useState<number>(() => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return safeTarget
    }
    return 0
  })
  const settledValueRef = useRef<number>(display)

  useEffect(() => {
    const reduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches
    if (reduced) {
      settledValueRef.current = safeTarget
      const id = window.requestAnimationFrame(() => setDisplay(safeTarget))
      return () => window.cancelAnimationFrame(id)
    }

    const from = settledValueRef.current
    const delta = safeTarget - from
    if (delta === 0) {
      const id = window.requestAnimationFrame(() => setDisplay(safeTarget))
      return () => window.cancelAnimationFrame(id)
    }

    let rafId = 0
    const startTime = performance.now()

    const tick = (now: number) => {
      const elapsed = Math.max(0, now - startTime)
      const progress = Math.min(1, elapsed / duration)
      const eased = 1 - Math.pow(1 - progress, 3)
      const current = progress >= 1 ? safeTarget : Math.round(from + delta * eased)
      settledValueRef.current = current
      setDisplay(current)

      if (progress < 1) {
        rafId = window.requestAnimationFrame(tick)
      }
    }

    rafId = window.requestAnimationFrame(tick)
    return () => {
      // Never snap settledValueRef to safeTarget on cancel so React StrictMode re-runs cleanly
      window.cancelAnimationFrame(rafId)
    }
  }, [safeTarget, duration])

  const formatted = format ? format(display) : display.toLocaleString('id-ID')
  return <span className={className}>{formatted}</span>
}
