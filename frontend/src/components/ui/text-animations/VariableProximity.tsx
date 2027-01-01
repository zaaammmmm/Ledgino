import { useEffect, useRef } from 'react'
import type { RefObject } from 'react'

interface VariableProximityProps {
  label: string
  containerRef: RefObject<HTMLElement | null>
  fromWeight?: number
  toWeight?: number
  radius?: number
  className?: string
}

// React Bits-inspired VariableProximity with cached letter coordinates (zero layout thrash on pointermove)
export function VariableProximity({
  label,
  containerRef,
  fromWeight = 480,
  toWeight = 800,
  radius = 140,
  className = '',
}: VariableProximityProps) {
  const letterRefs = useRef<Array<HTMLSpanElement | null>>([])

  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    if (!window.matchMedia('(hover: hover)').matches) return

    let rafId = 0
    let pointerX = -9999
    let pointerY = -9999
    let inside = false
    let centers: Array<{ x: number; y: number }> = []

    const measureCenters = () => {
      const box = container.getBoundingClientRect()
      centers = letterRefs.current.map((el) => {
        if (!el) return { x: -9999, y: -9999 }
        const r = el.getBoundingClientRect()
        return {
          x: r.left - box.left + r.width * 0.5,
          y: r.top - box.top + r.height * 0.5,
        }
      })
    }

    const applyWeights = () => {
      rafId = 0
      const spans = letterRefs.current
      for (let i = 0; i < spans.length; i++) {
        const el = spans[i]
        if (!el) continue
        if (!inside) {
          el.style.fontVariationSettings = `'wght' ${fromWeight}`
          continue
        }
        const pt = centers[i]
        if (!pt) continue
        const dist = Math.hypot(pointerX - pt.x, pointerY - pt.y)
        if (dist >= radius) {
          el.style.fontVariationSettings = `'wght' ${fromWeight}`
        } else {
          const t = 0.5 * (1 + Math.cos((Math.PI * dist) / radius))
          const w = Math.round(fromWeight + (toWeight - fromWeight) * t)
          el.style.fontVariationSettings = `'wght' ${w}`
        }
      }
    }

    const schedule = () => {
      if (!rafId) rafId = window.requestAnimationFrame(applyWeights)
    }

    const onPointerEnter = () => {
      measureCenters()
      inside = true
    }

    const onPointerMove = (e: PointerEvent) => {
      if (!centers.length) measureCenters()
      const box = container.getBoundingClientRect()
      inside = true
      pointerX = e.clientX - box.left
      pointerY = e.clientY - box.top
      schedule()
    }

    const onPointerLeave = () => {
      inside = false
      schedule()
    }

    const onResize = () => {
      centers = []
    }

    container.addEventListener('pointerenter', onPointerEnter, { passive: true })
    container.addEventListener('pointermove', onPointerMove, { passive: true })
    container.addEventListener('pointerleave', onPointerLeave)
    window.addEventListener('resize', onResize, { passive: true })

    return () => {
      container.removeEventListener('pointerenter', onPointerEnter)
      container.removeEventListener('pointermove', onPointerMove)
      container.removeEventListener('pointerleave', onPointerLeave)
      window.removeEventListener('resize', onResize)
      if (rafId) window.cancelAnimationFrame(rafId)
    }
  }, [containerRef, fromWeight, toWeight, radius])

  const words = label.split(' ')
  let charIndex = 0

  return (
    <span className={className}>
      <span className="sr-only">{label}</span>
      {words.map((word, wIdx) => (
        <span
          key={`${word}-${wIdx}`}
          aria-hidden="true"
          className="inline-block whitespace-nowrap"
        >
          {Array.from(word).map((char) => {
            const idx = charIndex++
            return (
              <span
                key={idx}
                ref={(el) => {
                  letterRefs.current[idx] = el
                }}
                style={{ fontVariationSettings: `'wght' ${fromWeight}` }}
                className="inline-block transition-[font-variation-settings] duration-150 ease-out"
              >
                {char}
              </span>
            )
          })}
          {wIdx < words.length - 1 ? '\u00A0' : ''}
        </span>
      ))}
    </span>
  )
}
