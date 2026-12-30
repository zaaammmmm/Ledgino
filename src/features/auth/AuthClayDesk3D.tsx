import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import * as THREE from 'three'
import { buildAuthClayScenes, type ClaySceneRefs } from './authClayScenes'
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
  const shownSlideRef = useRef(activeSlide)
  const swapTlRef = useRef<gsap.core.Timeline | null>(null)
  const onDraggingChangeRef = useRef(onDraggingChange)
  const baseYawRef = useRef({ value: mode === 'daftar' ? 0.22 : -0.16 })
  const pointerTargetRef = useRef({ x: 0, y: 0 })
  const dragRef = useRef({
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

    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    } catch {
      return
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.05

    const width = container.clientWidth || 420
    const height = container.clientHeight || 300
    renderer.setSize(width, height)
    container.innerHTML = ''
    container.appendChild(renderer.domElement)

    const scene = new THREE.Scene()

    const baseFrustum = compact ? 3.9 : 4.35
    const getFrustum = (aspect: number) =>
      aspect < 1.25 ? baseFrustum * (1.25 / Math.max(0.85, aspect)) : baseFrustum

    const aspect = width / height
    const frustumSize = getFrustum(aspect)
    const camera = new THREE.OrthographicCamera(
      (-frustumSize * aspect) / 2,
      (frustumSize * aspect) / 2,
      frustumSize / 2,
      -frustumSize / 2,
      0.1,
      50,
    )
    camera.position.set(7.2, 6.2, 7.2)
    camera.lookAt(0, 0.55, 0)

    // Soft Matte-Clay Studio Lighting
    scene.add(new THREE.HemisphereLight(0xffffff, 0xcbd5e1, 1.25))

    const keyLight = new THREE.DirectionalLight(0xfffaf2, 1.32)
    keyLight.position.set(6, 11, 5.5)
    keyLight.castShadow = true
    keyLight.shadow.mapSize.set(1024, 1024)
    keyLight.shadow.camera.near = 1
    keyLight.shadow.camera.far = 24
    keyLight.shadow.camera.left = -4
    keyLight.shadow.camera.right = 4
    keyLight.shadow.camera.top = 4
    keyLight.shadow.camera.bottom = -4
    keyLight.shadow.bias = -0.0005
    keyLight.shadow.radius = 4
    scene.add(keyLight)

    const fillLight = new THREE.DirectionalLight(0xe0f2fe, 0.6)
    fillLight.position.set(-6, 5, -4)
    scene.add(fillLight)

    const disposables: Array<{ dispose: () => void }> = []
    const track = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item)
      return item
    }

    const stageGroup = new THREE.Group()
    stageGroup.rotation.y = baseYawRef.current.value
    scene.add(stageGroup)
    stageRef.current = stageGroup

    // Invisible shadow-catcher plane so the clay plinth casts a grounded soft studio shadow without competing floor geometry
    const shadowCatcher = new THREE.Mesh(
      track(new THREE.PlaneGeometry(9, 9)),
      track(new THREE.ShadowMaterial({ opacity: 0.14 })),
    )
    shadowCatcher.rotation.x = -Math.PI / 2
    shadowCatcher.position.y = -0.245
    shadowCatcher.receiveShadow = true
    stageGroup.add(shadowCatcher)

    const refs = buildAuthClayScenes(track, mode, activeSlide)
    refsRef.current = refs
    shownSlideRef.current = activeSlide
    refs.groups.forEach((g, idx) => {
      g.visible = idx === activeSlide
      g.scale.set(1, 1, 1)
      g.position.set(0, 0, 0)
      g.rotation.set(0, 0, 0)
      stageGroup.add(g)
    })

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(1, entry.contentRect.width)
        const h = Math.max(1, entry.contentRect.height)
        const nextAspect = w / h
        const f = getFrustum(nextAspect)
        camera.left = (-f * nextAspect) / 2
        camera.right = (f * nextAspect) / 2
        camera.top = f / 2
        camera.bottom = -f / 2
        camera.updateProjectionMatrix()
        renderer.setSize(w, h)
      }
    })
    resizeObserver.observe(container)

    let rafId = 0
    const clock = new THREE.Clock()
    let currentTiltX = 0
    let currentTiltZ = 0

    const animate = () => {
      const t = clock.getElapsedTime()
      const drag = dragRef.current

      // Smooth damped drag rotation (360° yaw + clamped pitch) even when reducedMotion is on during drag
      drag.yaw += (drag.targetYaw - drag.yaw) * 0.14
      drag.pitch += (drag.targetPitch - drag.pitch) * 0.14
      stageGroup.rotation.y = baseYawRef.current.value + drag.yaw

      if (!reducedMotion) {
        const hoverX = drag.active ? 0 : pointerTargetRef.current.y * 0.045
        const hoverZ = drag.active ? 0 : -pointerTargetRef.current.x * 0.045
        currentTiltX += (hoverX - currentTiltX) * 0.08
        currentTiltZ += (hoverZ - currentTiltZ) * 0.08
        stageGroup.rotation.x = drag.pitch + currentTiltX
        stageGroup.rotation.z = currentTiltZ

        const slide = shownSlideRef.current
        if (slide === 0) {
          refs.receiptPaper.position.y = 0.72 + Math.sin(t * 2) * 0.02
          const p = (t * 0.45) % 1
          const arc = Math.sin(p * Math.PI)
          refs.matchPulseOrb.position.x = -0.71 + p * 0.36
          refs.matchPulseOrb.position.y = 0.625 + arc * 0.105
          refs.matchPulseOrb.position.z = 0.05
          refs.matchPulseOrb.scale.setScalar(Math.max(0.001, arc))
        } else if (slide === 1) {
          refs.alertCard.rotation.z = -0.06 + Math.sin(t * 2) * 0.024
          const smoothLatch = Math.pow(0.5 + 0.5 * Math.sin(t * 2.1), 3)
          refs.lockShackle.position.y = 0.41 + smoothLatch * 0.055
        } else {
          refs.ownerHead.rotation.x = Math.sin(t * 1.4) * 0.04
          const press = Math.pow(Math.max(0, Math.sin(t * 1.9)), 4)
          refs.ownerArm.rotation.x = press * 0.14
          refs.approveBtn.position.y = 0.61 - press * 0.035
        }
      } else {
        stageGroup.rotation.x = drag.pitch
      }

      renderer.render(scene, camera)
      if (!reducedMotion || drag.active) {
        rafId = window.requestAnimationFrame(animate)
      }
    }

    if (reducedMotion) {
      renderer.render(scene, camera)
    } else {
      rafId = window.requestAnimationFrame(animate)
    }

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return
      const drag = dragRef.current
      drag.active = true
      drag.pointerId = e.pointerId
      drag.lastX = e.clientX
      drag.lastY = e.clientY
      container.setPointerCapture?.(e.pointerId)
      onDraggingChangeRef.current?.(true)
      if (reducedMotion) {
        window.cancelAnimationFrame(rafId)
        rafId = window.requestAnimationFrame(animate)
      }
    }

    const onPointerMove = (e: PointerEvent) => {
      const drag = dragRef.current
      if (drag.active && e.pointerId === drag.pointerId) {
        const dx = e.clientX - drag.lastX
        const dy = e.clientY - drag.lastY
        drag.lastX = e.clientX
        drag.lastY = e.clientY
        if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) {
          drag.hasRotated = true
        }
        drag.targetYaw += dx * 0.011
        drag.targetPitch = Math.max(
          -0.32,
          Math.min(0.42, drag.targetPitch + dy * 0.006),
        )
        return
      }
      const rect = container.getBoundingClientRect()
      if (rect.width <= 0 || rect.height <= 0) return
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1
      const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1
      pointerTargetRef.current = { x: nx, y: ny }
    }

    const endDrag = (e: PointerEvent) => {
      const drag = dragRef.current
      if (!drag.active || e.pointerId !== drag.pointerId) return
      drag.active = false
      drag.pointerId = -1
      if (container.hasPointerCapture?.(e.pointerId)) {
        container.releasePointerCapture(e.pointerId)
      }
      onDraggingChangeRef.current?.(false)
    }

    const onPointerLeave = () => {
      pointerTargetRef.current = { x: 0, y: 0 }
    }

    container.addEventListener('pointerdown', onPointerDown)
    container.addEventListener('pointermove', onPointerMove, { passive: true })
    container.addEventListener('pointerup', endDrag)
    container.addEventListener('pointercancel', endDrag)
    container.addEventListener('pointerleave', onPointerLeave, { passive: true })

    return () => {
      swapTlRef.current?.kill()
      swapTlRef.current = null
      window.cancelAnimationFrame(rafId)
      resizeObserver.disconnect()
      container.removeEventListener('pointerdown', onPointerDown)
      container.removeEventListener('pointermove', onPointerMove)
      container.removeEventListener('pointerup', endDrag)
      container.removeEventListener('pointercancel', endDrag)
      container.removeEventListener('pointerleave', onPointerLeave)
      for (const d of disposables) d.dispose()
      renderer.dispose()
      container.innerHTML = ''
      stageRef.current = null
      refsRef.current = null
    }
    // Mount WebGL canvas once; mode & activeSlide updates run via GSAP effect below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Sequential GSAP diorama swap while preserving the user's last rotated angle
  useEffect(() => {
    const stageGroup = stageRef.current
    const refs = refsRef.current
    if (!stageGroup || !refs) return

    refs.updateMode(mode, activeSlide)

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const targetYaw = mode === 'daftar' ? 0.22 : -0.16

    if (reduced) {
      swapTlRef.current?.kill()
      if (!dragRef.current.hasRotated) {
        baseYawRef.current.value = targetYaw
      }
      stageGroup.rotation.set(
        dragRef.current.pitch,
        baseYawRef.current.value + dragRef.current.yaw,
        0,
      )
      shownSlideRef.current = activeSlide
      refs.groups.forEach((g, idx) => {
        g.visible = idx === activeSlide
        g.scale.set(1, 1, 1)
        g.position.set(0, 0, 0)
        g.rotation.set(0, 0, 0)
      })
      return
    }

    if (!dragRef.current.hasRotated) {
      gsap.to(baseYawRef.current, {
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
      .to(
        inGroup.position,
        { y: 0, duration: 0.38, ease: 'power3.out' },
        '<',
      )
      .to(
        inGroup.rotation,
        { y: 0, duration: 0.4, ease: 'power3.out' },
        '<',
      )
  }, [mode, activeSlide])

  return (
    <div
      ref={mountRef}
      role="img"
      aria-label="Diorama 3D clay interaktif Ledgino yang dapat diputar: cek mutasi bank, gerbang tahan selisih, dan meja kendali pemilik usaha."
      className={
        compact
          ? 'h-[172px] w-full cursor-grab touch-pan-y select-none active:cursor-grabbing sm:h-[214px]'
          : 'h-[235px] w-full cursor-grab touch-pan-y select-none active:cursor-grabbing sm:h-[275px] lg:h-[325px]'
      }
    />
  )
}
