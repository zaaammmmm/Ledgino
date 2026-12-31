import { useCallback, useEffect, type RefObject } from 'react'
import { gsap } from 'gsap'

interface NotFoundMotionRefs {
  stageRef: RefObject<HTMLDivElement | null>
  tiltRef: RefObject<HTMLDivElement | null>
  digitRefs: RefObject<Array<SVGGElement | null>>
  shadowRefs: RefObject<Array<SVGEllipseElement | null>>
  coreCubeRef: RefObject<SVGGElement | null>
}

export function useNotFoundIsoMotion({
  stageRef,
  tiltRef,
  digitRefs,
  shadowRefs,
  coreCubeRef,
}: NotFoundMotionRefs) {
  const prefersReduced = () =>
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches

  const bounceDigit = useCallback(
    (idx: number) => {
      if (prefersReduced()) return
      const el = digitRefs.current[idx]
      const shadow = shadowRefs.current[idx]
      if (!el) return

      gsap.killTweensOf(el, 'y')
      gsap.fromTo(
        el,
        { y: 0 },
        {
          y: -20,
          duration: 0.22,
          ease: 'power2.out',
          yoyo: true,
          repeat: 1,
          onComplete: () => {
            gsap.to(el, { y: 0, duration: 0.35, ease: 'elastic.out(1, 0.45)' })
          },
        },
      )

      if (shadow) {
        gsap.killTweensOf(shadow, 'scale,opacity')
        gsap.fromTo(
          shadow,
          { scale: 1, opacity: 1, transformOrigin: '50% 50%' },
          {
            scale: 0.82,
            opacity: 0.55,
            duration: 0.22,
            ease: 'power2.out',
            yoyo: true,
            repeat: 1,
          },
        )
      }

      if (idx === 1 && coreCubeRef.current) {
        gsap.fromTo(
          coreCubeRef.current,
          { scale: 1, transformOrigin: '50% 50%' },
          {
            scale: 1.24,
            duration: 0.2,
            ease: 'back.out(2.4)',
            yoyo: true,
            repeat: 1,
          },
        )
      }
    },
    [digitRefs, shadowRefs, coreCubeRef],
  )

  const hoverDigit = useCallback(
    (idx: number, active: boolean) => {
      if (prefersReduced()) return
      const el = digitRefs.current[idx]
      const shadow = shadowRefs.current[idx]
      if (el) {
        gsap.to(el, {
          y: active ? -12 : 0,
          duration: active ? 0.3 : 0.42,
          ease: active ? 'power3.out' : 'elastic.out(1, 0.55)',
          overwrite: 'auto',
        })
      }
      if (shadow) {
        gsap.to(shadow, {
          scale: active ? 0.88 : 1,
          opacity: active ? 0.68 : 1,
          transformOrigin: '50% 50%',
          duration: 0.3,
          ease: 'power2.out',
          overwrite: 'auto',
        })
      }
    },
    [digitRefs, shadowRefs],
  )

  useEffect(() => {
    const stage = stageRef.current
    const tilt = tiltRef.current
    const core = coreCubeRef.current
    if (!stage || !tilt || prefersReduced()) return

    const ctx = gsap.context(() => {
      // Initial calm staggered drop-in of 4 - 0 - 4
      const nodes = digitRefs.current.filter(Boolean)
      gsap.fromTo(
        nodes,
        { y: -22, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.65,
          stagger: 0.1,
          ease: 'back.out(1.4)',
          clearProps: 'opacity',
        },
      )

      // Gentle breathing levitation for the sky-blue cube suspended inside "0"
      if (core) {
        gsap.to(core, {
          y: -8,
          duration: 1.8,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        })
      }
    }, stageRef)

    const qRotX = gsap.quickTo(tilt, 'rotateX', {
      duration: 0.45,
      ease: 'power3.out',
    })
    const qRotY = gsap.quickTo(tilt, 'rotateY', {
      duration: 0.45,
      ease: 'power3.out',
    })
    const qCoreX = core
      ? gsap.quickTo(core, 'x', { duration: 0.5, ease: 'power3.out' })
      : null

    const onMove = (e: PointerEvent) => {
      const rect = stage.getBoundingClientRect()
      if (rect.width <= 0 || rect.height <= 0) return
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1
      const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1
      qRotY(nx * 9)
      qRotX(-ny * 6)
      qCoreX?.(nx * 6)
    }

    const onLeave = () => {
      qRotX(0)
      qRotY(0)
      qCoreX?.(0)
    }

    stage.addEventListener('pointermove', onMove, { passive: true })
    stage.addEventListener('pointerleave', onLeave, { passive: true })
    return () => {
      stage.removeEventListener('pointermove', onMove)
      stage.removeEventListener('pointerleave', onLeave)
      ctx.revert()
    }
  }, [stageRef, tiltRef, digitRefs, coreCubeRef])

  return { bounceDigit, hoverDigit }
}
