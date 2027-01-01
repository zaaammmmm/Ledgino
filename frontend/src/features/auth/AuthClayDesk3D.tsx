import { useEffect, useRef, useState } from 'react'
import type * as THREE from 'three'
import { AUTH_SLIDES } from '@/data/authSlides'
import type { ClaySceneRefs } from '@/lib/auth/authClayScenes'
import {
  mountAuthClayStage,
  type AuthClayDragState,
} from '@/lib/auth/authClayRuntime'
import { applyAuthClaySlideSwap } from '@/lib/auth/authClaySwap'
import type { AuthVisualMode } from './AuthVisualPanel'

interface AuthClayDesk3DProps {
  mode: AuthVisualMode
  activeSlide: number
  compact?: boolean
  onDraggingChange?: (dragging: boolean) => void
}

export function AuthClayDesk3D({
  mode,
  activeSlide,
  compact = false,
  onDraggingChange,
}: AuthClayDesk3DProps) {
  const mountRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<THREE.Group | null>(null)
  const refsRef = useRef<ClaySceneRefs | null>(null)
  const renderOnceRef = useRef<(() => void) | null>(null)
  const shownSlideRef = useRef(activeSlide)
  const swapTlRef = useRef<gsap.core.Timeline | null>(null)
  const onDraggingChangeRef = useRef(onDraggingChange)
  const [webglUnavailable, setWebglUnavailable] = useState(false)
  const baseYawRef = useRef({ value: mode === 'daftar' ? 0.22 : -0.16 })
  const pointerTargetRef = useRef({ x: 0, y: 0 })
  const dragRef = useRef<AuthClayDragState>({
    active: false,
    hasRotated: false,
    pointerId: -1,
    lastX: 0,
    lastY: 0,
    yaw: 0,
    targetYaw: 0,
    pitch: 0,
    targetPitch: 0,
  })

  useEffect(() => {
    onDraggingChangeRef.current = onDraggingChange
  }, [onDraggingChange])

  // Mount WebGL canvas and all 3 bespoke matte-clay scenes once
  useEffect(() => {
    const container = mountRef.current
    if (!container) return

    const mounted = mountAuthClayStage(container, mode, activeSlide, compact, {
      shownSlide: shownSlideRef,
      baseYaw: baseYawRef,
      pointerTarget: pointerTargetRef,
      drag: dragRef,
      onDraggingChange: onDraggingChangeRef,
    })
    if (!mounted) {
      setWebglUnavailable(true)
      return
    }

    stageRef.current = mounted.stageGroup
    refsRef.current = mounted.refs
    renderOnceRef.current = mounted.renderOnce

    return () => {
      swapTlRef.current?.kill()
      swapTlRef.current = null
      mounted.dispose()
      stageRef.current = null
      refsRef.current = null
      renderOnceRef.current = null
    }
    // Mount WebGL canvas once; mode & activeSlide updates run via GSAP effect below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Sequential GSAP diorama swap while preserving the user's last rotated angle
  useEffect(() => {
    const stageGroup = stageRef.current
    const refs = refsRef.current
    if (!stageGroup || !refs) return

    applyAuthClaySlideSwap({
      stageGroup,
      refs,
      mode,
      activeSlide,
      drag: dragRef.current,
      baseYaw: baseYawRef.current,
      shownSlideRef,
      swapTlRef,
      renderOnce: renderOnceRef.current ?? undefined,
    })
  }, [mode, activeSlide])

  const heightClass = compact
    ? 'h-[172px] sm:h-[214px]'
    : 'h-[235px] sm:h-[275px] lg:h-[325px]'

  if (webglUnavailable) {
    const slide = AUTH_SLIDES[activeSlide] ?? AUTH_SLIDES[0]
    return (
      <div
        role="img"
        aria-label={`${slide.chip}: ${slide.titleLine1} ${slide.titleLine2}`}
        className={`mx-4 flex ${heightClass} flex-col items-center justify-center rounded-[18px] border border-hairline bg-surface/85 px-6 text-center`}
      >
        <span className="font-mono text-[11px] font-semibold text-accent tabular-nums">
          {slide.chip}
        </span>
        <p className="mt-2 font-display text-base font-bold text-ink">
          {slide.titleLine1} {slide.titleLine2}
        </p>
        <p className="mt-1 max-w-[30ch] text-xs text-ink-muted">
          {slide.metric}
        </p>
      </div>
    )
  }

  return (
    <div
      ref={mountRef}
      role="img"
      aria-label="Diorama 3D clay interaktif Ledgino yang dapat diputar: cek mutasi bank, gerbang tahan selisih, dan meja kendali pemilik usaha."
      className={`${heightClass} w-full cursor-grab touch-pan-y select-none active:cursor-grabbing`}
    />
  )
}
