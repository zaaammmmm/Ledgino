import { useEffect, useRef, useState } from 'react'

interface AnimatedCounterProps {
  value: number
  durationMs?: number
  format?: (val: number) => string
  className?: string
}

export function AnimatedCounter({
  value,
  durationMs = 350,
  format = (v) => v.toLocaleString('id-ID'),
  className,
}: AnimatedCounterProps) {
  const [displayValue, setDisplayValue] = useState(value)
  const prevValueRef = useRef(value)

  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches

  useEffect(() => {
    const start = prevValueRef.current
    const end = value
    prevValueRef.current = value

    if (start === end || prefersReduced || durationMs <= 0) {
      return
    }

    let rafId = 0
    const startTime = performance.now()

    const tick = (now: number) => {
      const progress = Math.min(1, (now - startTime) / durationMs)
      const eased = 1 - Math.pow(1 - progress, 3)
      const current = Math.round(start + (end - start) * eased)
      setDisplayValue(current)

      if (progress < 1) {
        rafId = window.requestAnimationFrame(tick)
      }
    }

    rafId = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(rafId)
  }, [value, durationMs, prefersReduced])

  const shown = prefersReduced || durationMs <= 0 ? value : displayValue
  return <span className={className}>{format(shown)}</span>
}
