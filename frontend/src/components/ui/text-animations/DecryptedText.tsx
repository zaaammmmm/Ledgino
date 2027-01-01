import { useEffect, useRef } from 'react'

const LEDGER_CHARSET = '0123456789Rp.,>~ABCDEFGHIJKLMNOPQRSTUVWXYZ'

interface DecryptedTextProps {
  text: string
  className?: string
  trigger?: 'view' | 'change'
  durationMs?: number
}

// React Bits-inspired smooth DecryptedText updated via rAF ref (zero React re-renders, calm cadence)
export function DecryptedText({
  text,
  className = '',
  trigger = 'view',
  durationMs = 980,
}: DecryptedTextProps) {
  const spanRef = useRef<HTMLSpanElement | null>(null)
  const textRef = useRef<HTMLSpanElement | null>(null)
  const hasAnimatedViewRef = useRef(false)

  useEffect(() => {
    const out = textRef.current
    if (!out) return

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (prefersReduced) {
      out.textContent = text
      return
    }

    let frameId = 0

    const runDecode = () => {
      const startTime = performance.now()
      const chars = Array.from(text)
      const total = chars.length

      const step = (now: number) => {
        const raw = Math.min(1, (now - startTime) / durationMs)
        // Smooth ease-out progress so final characters lock in deliberately
        const eased = 1 - Math.pow(1 - raw, 2.2)
        const revealed = Math.floor(eased * total)

        out.textContent = chars
          .map((ch, idx) => {
            if (ch === ' ' || ch === '·' || ch === '-' || idx < revealed) {
              return ch
            }
            const seed = Math.floor(now / 54 + idx * 7) % LEDGER_CHARSET.length
            return LEDGER_CHARSET[seed]
          })
          .join('')

        if (raw < 1) {
          frameId = window.requestAnimationFrame(step)
        } else {
          out.textContent = text
        }
      }

      frameId = window.requestAnimationFrame(step)
    }

    if (trigger === 'change') {
      runDecode()
      return () => {
        window.cancelAnimationFrame(frameId)
        out.textContent = text
      }
    }

    if (hasAnimatedViewRef.current) {
      out.textContent = text
      return
    }

    const el = spanRef.current
    if (!el) return

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting) && !hasAnimatedViewRef.current) {
          hasAnimatedViewRef.current = true
          runDecode()
          observer.disconnect()
        }
      },
      { threshold: 0.45 },
    )

    observer.observe(el)

    return () => {
      observer.disconnect()
      window.cancelAnimationFrame(frameId)
      out.textContent = text
    }
  }, [text, trigger, durationMs])

  return (
    <span ref={spanRef} className={className}>
      <span className="sr-only">{text}</span>
      <span ref={textRef} aria-hidden="true">
        {text}
      </span>
    </span>
  )
}
