import { useEffect, useRef, useState } from 'react'

const PULL_THRESHOLD = 64
const MAX_PULL = 88

export function usePullToRefresh(onRefresh: () => void) {
  const [pullDistance, setPullDistance] = useState(0)
  const [isPulling, setIsPulling] = useState(false)
  const [isPullRefreshing, setIsPullRefreshing] = useState(false)
  const touchStartYRef = useRef<number | null>(null)
  const pullDistanceRef = useRef(0)
  const refreshTimerRef = useRef<number | null>(null)

  useEffect(() => {
    const onTouchStart = (e: TouchEvent) => {
      if (window.innerWidth >= 1024 || isPullRefreshing) return
      if (window.scrollY > 2 || e.touches.length !== 1) {
        touchStartYRef.current = null
        return
      }
      const target = e.target as HTMLElement | null
      if (target?.closest('[role="dialog"], textarea, input, select')) {
        touchStartYRef.current = null
        return
      }
      touchStartYRef.current = e.touches[0].clientY
      pullDistanceRef.current = 0
    }

    const onTouchMove = (e: TouchEvent) => {
      const startY = touchStartYRef.current
      if (startY === null || window.innerWidth >= 1024 || isPullRefreshing) {
        return
      }
      if (window.scrollY > 2) {
        touchStartYRef.current = null
        pullDistanceRef.current = 0
        setIsPulling(false)
        setPullDistance(0)
        return
      }

      const rawDelta = e.touches[0].clientY - startY
      if (rawDelta <= 4) {
        if (pullDistanceRef.current > 0) {
          pullDistanceRef.current = 0
          setPullDistance(0)
          setIsPulling(false)
        }
        return
      }

      // Rubber-band damped resistance so pulling feels weighted, not linear
      const damped = Math.min(
        MAX_PULL,
        Math.round(Math.pow(rawDelta, 0.86) * 1.45),
      )
      if (damped > 6) {
        e.preventDefault()
      }
      pullDistanceRef.current = damped
      setIsPulling(true)
      setPullDistance(damped)
    }

    const finishPull = () => {
      const pulled = pullDistanceRef.current
      touchStartYRef.current = null
      pullDistanceRef.current = 0
      setIsPulling(false)

      if (pulled >= PULL_THRESHOLD) {
        setIsPullRefreshing(true)
        setPullDistance(56)
        onRefresh()
        if (refreshTimerRef.current !== null) {
          window.clearTimeout(refreshTimerRef.current)
        }
        refreshTimerRef.current = window.setTimeout(() => {
          setIsPullRefreshing(false)
          setPullDistance(0)
          refreshTimerRef.current = null
        }, 520)
      } else {
        setPullDistance(0)
      }
    }

    window.addEventListener('touchstart', onTouchStart, { passive: true })
    window.addEventListener('touchmove', onTouchMove, { passive: false })
    window.addEventListener('touchend', finishPull, { passive: true })
    window.addEventListener('touchcancel', finishPull, { passive: true })

    return () => {
      window.removeEventListener('touchstart', onTouchStart)
      window.removeEventListener('touchmove', onTouchMove)
      window.removeEventListener('touchend', finishPull)
      window.removeEventListener('touchcancel', finishPull)
      if (refreshTimerRef.current !== null) {
        window.clearTimeout(refreshTimerRef.current)
      }
    }
  }, [isPullRefreshing, onRefresh])

  return {
    pullDistance,
    isPulling,
    isPullRefreshing,
    pullReady: pullDistance >= PULL_THRESHOLD,
    showPullIndicator: pullDistance > 8 || isPullRefreshing,
  }
}
