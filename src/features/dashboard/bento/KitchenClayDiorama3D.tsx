import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { buildKitchenDiorama } from '@/lib/dashboard/kitchenDioramaScene'

interface KitchenClayDiorama3DProps {
  fillRatio: number
  isBusy: boolean
}

export function KitchenClayDiorama3D({
  fillRatio,
  isBusy,
}: KitchenClayDiorama3DProps) {
  const mountRef = useRef<HTMLDivElement>(null)
  const stateRef = useRef({ fillRatio, isBusy })

  useEffect(() => {
    stateRef.current = { fillRatio, isBusy }
  }, [fillRatio, isBusy])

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
    renderer.toneMappingExposure = 1.04

    const width = container.clientWidth || 480
    const height = container.clientHeight || 320
    renderer.setSize(width, height)
    container.innerHTML = ''
    container.appendChild(renderer.domElement)

    const scene = new THREE.Scene()

    // Isometric Orthographic Camera framed tightly; expands frustum on narrow screens
    const baseFrustum = 4.65
    const aspect = width / height
    const getFrustum = (a: number) =>
      a < 1.35 ? baseFrustum * (1.35 / Math.max(0.9, a)) : baseFrustum
    const frustumSize = getFrustum(aspect)
    const camera = new THREE.OrthographicCamera(
      (-frustumSize * aspect) / 2,
      (frustumSize * aspect) / 2,
      frustumSize / 2,
      -frustumSize / 2,
      0.1,
      50,
    )
    camera.position.set(7.6, 6.7, 7.6)
    camera.lookAt(0, 0.55, 0)

    // Soft Matte-Clay Studio Lighting
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0xcbd5e1, 1.15)
    scene.add(hemiLight)

    const keyLight = new THREE.DirectionalLight(0xfffaf2, 1.38)
    keyLight.position.set(6, 11, 5.5)
    keyLight.castShadow = true
    keyLight.shadow.mapSize.set(1024, 1024)
    keyLight.shadow.camera.near = 1
    keyLight.shadow.camera.far = 25
    keyLight.shadow.camera.left = -4.2
    keyLight.shadow.camera.right = 4.2
    keyLight.shadow.camera.top = 4.2
    keyLight.shadow.camera.bottom = -4.2
    keyLight.shadow.bias = -0.0005
    scene.add(keyLight)

    const fillLight = new THREE.DirectionalLight(0xe0f2fe, 0.52)
    fillLight.position.set(-6, 5, -4)
    scene.add(fillLight)

    const disposables: Array<{ dispose: () => void }> = []
    const track = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item)
      return item
    }

    const { diorama, potLid, lidKnob, puffs } = buildKitchenDiorama(track)
    scene.add(diorama)

    let pointerX = 0
    let pointerY = 0
    const onPointerMove = (e: PointerEvent) => {
      if (reducedMotion) return
      const nx = (e.clientX / window.innerWidth - 0.5) * 2
      const ny = (e.clientY / window.innerHeight - 0.5) * 2
      pointerX = Math.max(-1, Math.min(1, nx))
      pointerY = Math.max(-1, Math.min(1, ny))
    }
    window.addEventListener('pointermove', onPointerMove, { passive: true })

    const clock = new THREE.Clock()
    let rafId = 0

    const animate = () => {
      const t = clock.getElapsedTime()
      const { fillRatio: ratio, isBusy: busy } = stateRef.current

      if (!reducedMotion) {
        const simmer = busy ? 3.2 : 1.4 + ratio * 0.8
        const lidLift = Math.max(0, Math.sin(t * simmer)) * 0.02
        potLid.position.y = 1.12 + lidLift
        lidKnob.position.y = 1.16 + lidLift

        const steamSpeed = busy ? 0.65 : 0.36
        puffs.forEach((p) => {
          const cycle = (t * steamSpeed + (p.userData.phase as number)) % 1
          p.position.y = 1.22 + cycle * 0.48
          p.position.x = -0.8 + Math.sin(t * 1.4 + cycle * 4) * 0.045
          const s = Math.sin(cycle * Math.PI) * 0.95
          p.scale.set(s, s, s)
        })

        diorama.rotation.y += (pointerX * 0.16 - diorama.rotation.y) * 0.05
        diorama.rotation.x += (pointerY * 0.06 - diorama.rotation.x) * 0.05
      }

      renderer.render(scene, camera)
      rafId = window.requestAnimationFrame(animate)
    }
    animate()

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0]
      if (!entry) return
      const w = Math.max(220, entry.contentRect.width)
      const h = Math.max(200, entry.contentRect.height)
      const nextAspect = w / h
      const nextFrustum = getFrustum(nextAspect)
      camera.left = (-nextFrustum * nextAspect) / 2
      camera.right = (nextFrustum * nextAspect) / 2
      camera.top = nextFrustum / 2
      camera.bottom = -nextFrustum / 2
      camera.updateProjectionMatrix()
      renderer.setSize(w, h)
    })
    resizeObserver.observe(container)

    return () => {
      window.cancelAnimationFrame(rafId)
      resizeObserver.disconnect()
      window.removeEventListener('pointermove', onPointerMove)
      disposables.forEach((d) => d.dispose())
      renderer.dispose()
      container.innerHTML = ''
    }
  }, [])

  return (
    <div
      ref={mountRef}
      aria-hidden="true"
      className="h-[220px] sm:h-[280px] lg:h-[330px] w-full select-none pointer-events-none"
    />
  )
}
