export const clamp = (v: number, min = 0, max = 1) =>
  Math.min(max, Math.max(min, v))

export const range = (v: number, a: number, b: number) =>
  clamp((v - a) / (b - a))

export const easeOutCubic = (t: number) => 1 - (1 - t) ** 3

/**
 * Progress (0 -> 1) as a section travels through the viewport.
 * 0 at initial hero rest (top >= headerOffset), 1 once the section exits upward.
 */
export function sectionScrollProgress(el: HTMLElement, topOffset = 72) {
  const rect = el.getBoundingClientRect()
  const vh = window.innerHeight
  const travel = Math.max(1, rect.height * 0.72)
  const p = clamp((topOffset - rect.top) / travel)
  return { p, rect, vh }
}

type FrameCallback = (time: number) => void

// Single shared rAF loop (Scrolltide engine.md pattern — no Lenis needed; YAGNI).
const subscribers = new Set<FrameCallback>()
let rafId = 0

function loop(time: number) {
  subscribers.forEach((fn) => fn(time))
  if (subscribers.size > 0) {
    rafId = window.requestAnimationFrame(loop)
  } else {
    rafId = 0
  }
}

export function onFrame(fn: FrameCallback) {
  subscribers.add(fn)
  if (!rafId && typeof window !== 'undefined') {
    rafId = window.requestAnimationFrame(loop)
  }
  return () => {
    subscribers.delete(fn)
    if (subscribers.size === 0 && rafId) {
      window.cancelAnimationFrame(rafId)
      rafId = 0
    }
  }
}

/**
 * Drive a scroll-linked section without React re-renders per frame.
 * Runs render(p) only when visible and progress actually moved.
 */
export function driveSection(
  section: HTMLElement,
  render: (p: number, rect: DOMRect, vh: number) => void,
  topOffset = 72,
) {
  let last = -1
  return onFrame(() => {
    const { p, rect, vh } = sectionScrollProgress(section, topOffset)
    if (rect.bottom < -40 || rect.top > vh + 40) return
    if (Math.abs(p - last) < 0.0005) return
    last = p
    render(p, rect, vh)
  })
}
