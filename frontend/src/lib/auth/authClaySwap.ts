import gsap from 'gsap'
import type * as THREE from 'three'
import type { AuthVisualMode, ClaySceneRefs } from './authClayScenes'
import type { AuthClayDragState } from './authClayRuntime'

interface SlideSwapContext {
  stageGroup: THREE.Group
  refs: ClaySceneRefs
  mode: AuthVisualMode
  activeSlide: number
  drag: AuthClayDragState
  baseYaw: { value: number }
  shownSlideRef: { current: number }
  swapTlRef: { current: gsap.core.Timeline | null }
  renderOnce?: () => void
}

// Sequential GSAP diorama swap while preserving the user's last rotated angle
export function applyAuthClaySlideSwap({
  stageGroup,
  refs,
  mode,
  activeSlide,
  drag,
  baseYaw,
  shownSlideRef,
  swapTlRef,
  renderOnce,
}: SlideSwapContext) {
  refs.updateMode(mode, activeSlide)

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const targetYaw = mode === 'daftar' ? 0.22 : -0.16

  if (reduced) {
    swapTlRef.current?.kill()
    if (!drag.hasRotated) {
      baseYaw.value = targetYaw
    }
    stageGroup.rotation.set(drag.pitch, baseYaw.value + drag.yaw, 0)
    shownSlideRef.current = activeSlide
    refs.groups.forEach((g, idx) => {
      g.visible = idx === activeSlide
      g.scale.set(1, 1, 1)
      g.position.set(0, 0, 0)
      g.rotation.set(0, 0, 0)
    })
    renderOnce?.()
    return
  }

  if (!drag.hasRotated) {
    gsap.to(baseYaw, {
      value: targetYaw,
      duration: 0.72,
      ease: 'power3.out',
      overwrite: 'auto',
    })
  }

  const prevSlide = shownSlideRef.current
  if (prevSlide === activeSlide) {
    refs.groups.forEach((g, idx) => {
      g.visible = idx === activeSlide
    })
    return
  }

  swapTlRef.current?.kill()
  refs.groups.forEach((g, idx) => {
    if (idx !== prevSlide) {
      g.visible = false
    }
  })

  const outGroup = refs.groups[prevSlide]
  const inGroup = refs.groups[activeSlide]

  const tl = gsap.timeline()
  swapTlRef.current = tl

  tl.to(outGroup.scale, {
    x: 0.72,
    y: 0.72,
    z: 0.72,
    duration: 0.22,
    ease: 'power2.in',
  })
    .to(
      outGroup.position,
      { y: -0.34, duration: 0.22, ease: 'power2.in' },
      0,
    )
    .to(
      outGroup.rotation,
      { y: -0.24, duration: 0.22, ease: 'power2.in' },
      0,
    )
    .add(() => {
      outGroup.visible = false
      outGroup.scale.set(1, 1, 1)
      outGroup.position.set(0, 0, 0)
      outGroup.rotation.set(0, 0, 0)

      shownSlideRef.current = activeSlide
      inGroup.scale.set(0.76, 0.76, 0.76)
      inGroup.position.set(0, -0.26, 0)
      inGroup.rotation.set(0, 0.22, 0)
      inGroup.visible = true
    })
    .to(inGroup.scale, {
      x: 1,
      y: 1,
      z: 1,
      duration: 0.42,
      ease: 'back.out(1.25)',
    })
    .to(inGroup.position, { y: 0, duration: 0.38, ease: 'power3.out' }, '<')
    .to(inGroup.rotation, { y: 0, duration: 0.4, ease: 'power3.out' }, '<')
}
