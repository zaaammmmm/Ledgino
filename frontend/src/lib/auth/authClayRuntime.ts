import * as THREE from 'three'
import {
  buildAuthClayScenes,
  type AuthVisualMode,
  type ClaySceneRefs,
} from './authClayScenes'

export interface AuthClayDragState {
  active: boolean
  hasRotated: boolean
  pointerId: number
  lastX: number
  lastY: number
  yaw: number
  targetYaw: number
  pitch: number
  targetPitch: number
}

export interface AuthClaySharedRefs {
  shownSlide: { current: number }
  baseYaw: { current: { value: number } }
  pointerTarget: { current: { x: number; y: number } }
  drag: { current: AuthClayDragState }
  onDraggingChange: { current: ((dragging: boolean) => void) | undefined }
}

export interface MountedAuthClayStage {
  stageGroup: THREE.Group
  refs: ClaySceneRefs
  renderOnce: () => void
  dispose: () => void
}

export function mountAuthClayStage(
  container: HTMLDivElement,
  mode: AuthVisualMode,
  initialSlide: number,
  compact: boolean,
  shared: AuthClaySharedRefs,
): MountedAuthClayStage | null {
  const reducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)',
  ).matches

  let renderer: THREE.WebGLRenderer
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  } catch {
    return null
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05

  const width = container.clientWidth || 420
  const height = container.clientHeight || 300
  renderer.setSize(width, height)
  renderer.domElement.setAttribute('aria-hidden', 'true')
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
  stageGroup.rotation.y = shared.baseYaw.current.value
  scene.add(stageGroup)

  // Invisible shadow-catcher plane so the clay plinth casts a grounded soft studio shadow without competing floor geometry
  const shadowCatcher = new THREE.Mesh(
    track(new THREE.PlaneGeometry(9, 9)),
    track(new THREE.ShadowMaterial({ opacity: 0.14 })),
  )
  shadowCatcher.rotation.x = -Math.PI / 2
  shadowCatcher.position.y = -0.245
  shadowCatcher.receiveShadow = true
  stageGroup.add(shadowCatcher)

  const refs = buildAuthClayScenes(track, mode, initialSlide)
  shared.shownSlide.current = initialSlide
  refs.groups.forEach((g, idx) => {
    g.visible = idx === initialSlide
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
      renderer.render(scene, camera)
    }
  })
  resizeObserver.observe(container)

  let rafId = 0
  const clock = new THREE.Clock()
  let currentTiltX = 0
  let currentTiltZ = 0

  const animate = () => {
    const t = clock.getElapsedTime()
    const drag = shared.drag.current

    // Smooth damped drag rotation (360° yaw + clamped pitch) even when reducedMotion is on during drag
    drag.yaw += (drag.targetYaw - drag.yaw) * 0.14
    drag.pitch += (drag.targetPitch - drag.pitch) * 0.14
    stageGroup.rotation.y = shared.baseYaw.current.value + drag.yaw

    if (!reducedMotion) {
      const hoverX = drag.active ? 0 : shared.pointerTarget.current.y * 0.045
      const hoverZ = drag.active ? 0 : -shared.pointerTarget.current.x * 0.045
      currentTiltX += (hoverX - currentTiltX) * 0.08
      currentTiltZ += (hoverZ - currentTiltZ) * 0.08
      stageGroup.rotation.x = drag.pitch + currentTiltX
      stageGroup.rotation.z = currentTiltZ

      const slide = shared.shownSlide.current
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

  const onContextLost = (e: Event) => {
    e.preventDefault()
    window.cancelAnimationFrame(rafId)
  }

  const onContextRestored = () => {
    if (reducedMotion) {
      renderer.render(scene, camera)
    } else {
      window.cancelAnimationFrame(rafId)
      rafId = window.requestAnimationFrame(animate)
    }
  }

  renderer.domElement.addEventListener('webglcontextlost', onContextLost)
  renderer.domElement.addEventListener(
    'webglcontextrestored',
    onContextRestored,
  )

  const onPointerDown = (e: PointerEvent) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return
    const drag = shared.drag.current
    drag.active = true
    drag.pointerId = e.pointerId
    drag.lastX = e.clientX
    drag.lastY = e.clientY
    container.setPointerCapture?.(e.pointerId)
    shared.onDraggingChange.current?.(true)
    if (reducedMotion) {
      window.cancelAnimationFrame(rafId)
      rafId = window.requestAnimationFrame(animate)
    }
  }

  const onPointerMove = (e: PointerEvent) => {
    const drag = shared.drag.current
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
    shared.pointerTarget.current = { x: nx, y: ny }
  }

  const endDrag = (e: PointerEvent) => {
    const drag = shared.drag.current
    if (!drag.active || e.pointerId !== drag.pointerId) return
    drag.active = false
    drag.pointerId = -1
    if (container.hasPointerCapture?.(e.pointerId)) {
      container.releasePointerCapture(e.pointerId)
    }
    shared.onDraggingChange.current?.(false)
  }

  const onPointerLeave = () => {
    shared.pointerTarget.current = { x: 0, y: 0 }
  }

  container.addEventListener('pointerdown', onPointerDown)
  container.addEventListener('pointermove', onPointerMove, { passive: true })
  container.addEventListener('pointerup', endDrag)
  container.addEventListener('pointercancel', endDrag)
  container.addEventListener('pointerleave', onPointerLeave, { passive: true })

  return {
    stageGroup,
    refs,
    renderOnce: () => renderer.render(scene, camera),
    dispose: () => {
      window.cancelAnimationFrame(rafId)
      resizeObserver.disconnect()
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost)
      renderer.domElement.removeEventListener(
        'webglcontextrestored',
        onContextRestored,
      )
      container.removeEventListener('pointerdown', onPointerDown)
      container.removeEventListener('pointermove', onPointerMove)
      container.removeEventListener('pointerup', endDrag)
      container.removeEventListener('pointercancel', endDrag)
      container.removeEventListener('pointerleave', onPointerLeave)
      for (const d of disposables) d.dispose()
      renderer.dispose()
      container.innerHTML = ''
    },
  }
}
