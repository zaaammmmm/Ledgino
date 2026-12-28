import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

interface AmbientLedgerOrb3DProps {
  fillRatio: number
  isBusy: boolean
  hasRisk: boolean
}

export function AmbientLedgerOrb3D({
  fillRatio,
  isBusy,
  hasRisk,
}: AmbientLedgerOrb3DProps) {
  const mountRef = useRef<HTMLDivElement>(null)
  const liveStateRef = useRef({ fillRatio, isBusy, hasRisk })

  useEffect(() => {
    liveStateRef.current = { fillRatio, isBusy, hasRisk }
  }, [fillRatio, isBusy, hasRisk])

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
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.08

    const width = container.clientWidth || 360
    const height = container.clientHeight || 280
    renderer.setSize(width, height)
    container.innerHTML = ''
    container.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const pmrem = new THREE.PMREMGenerator(renderer)
    const roomEnv = new RoomEnvironment()
    const envTarget = pmrem.fromScene(roomEnv, 0.04)
    scene.environment = envTarget.texture

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 50)
    camera.position.set(0, 0.2, 5.4)

    const hemiLight = new THREE.HemisphereLight(0xffffff, 0xcbd5e1, 0.9)
    scene.add(hemiLight)

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.4)
    keyLight.position.set(4, 5, 5)
    scene.add(keyLight)

    const accentLight = new THREE.PointLight(0x0369a1, 2.2, 12)
    accentLight.position.set(-3, -2, 3)
    scene.add(accentLight)

    const rootGroup = new THREE.Group()
    scene.add(rootGroup)

    // 1. Sculpted organic porcelain-glass core
    const coreGeo = new THREE.IcosahedronGeometry(1.06, 28)
    const basePositions = new Float32Array(
      (coreGeo.attributes.position as THREE.BufferAttribute).array,
    )

    const coreMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#f8fafc'),
      roughness: 0.16,
      metalness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      sheen: 0.65,
      sheenRoughness: 0.35,
      sheenColor: new THREE.Color('#0369a1'),
    })
    const coreMesh = new THREE.Mesh(coreGeo, coreMat)
    rootGroup.add(coreMesh)

    // 2. Two hairline brushed-metal orbital rings
    const ringOuterGeo = new THREE.TorusGeometry(1.58, 0.017, 20, 128)
    const ringOuterMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#0f172a'),
      roughness: 0.25,
      metalness: 0.85,
    })
    const ringOuter = new THREE.Mesh(ringOuterGeo, ringOuterMat)
    ringOuter.rotation.x = Math.PI * 0.36
    ringOuter.rotation.y = Math.PI * 0.12
    rootGroup.add(ringOuter)

    const ringInnerGeo = new THREE.TorusGeometry(1.36, 0.014, 20, 128)
    const ringInnerMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#0369a1'),
      roughness: 0.22,
      metalness: 0.78,
    })
    const ringInner = new THREE.Mesh(ringInnerGeo, ringInnerMat)
    ringInner.rotation.x = -Math.PI * 0.28
    ringInner.rotation.z = Math.PI * 0.18
    rootGroup.add(ringInner)

    // 3. Real-time orbiting quota beads along outer ring
    const beadCount = 12
    const beadGeo = new THREE.SphereGeometry(0.048, 16, 16)
    const beadFilledMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#0369a1'),
      roughness: 0.2,
      metalness: 0.5,
    })
    const beadEmptyMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#cbd5e1'),
      roughness: 0.35,
      metalness: 0.3,
    })
    const beadsGroup = new THREE.Group()
    ringOuter.add(beadsGroup)

    const beads: THREE.Mesh[] = []
    for (let i = 0; i < beadCount; i++) {
      const angle = (i / beadCount) * Math.PI * 2
      const bead = new THREE.Mesh(beadGeo, beadFilledMat)
      bead.position.set(Math.cos(angle) * 1.58, Math.sin(angle) * 1.58, 0)
      beadsGroup.add(bead)
      beads.push(bead)
    }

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

    const trustColor = new THREE.Color('#0369a1')
    const skyColor = new THREE.Color('#0284c7')
    const riskColor = new THREE.Color('#b91c1c')
    const currentAccent = new THREE.Color('#0369a1')

    const clock = new THREE.Clock()
    let rafId = 0

    const animate = () => {
      const t = clock.getElapsedTime()
      const { fillRatio: ratio, isBusy: busy, hasRisk: risk } =
        liveStateRef.current

      const targetAccent = risk ? riskColor : busy ? skyColor : trustColor
      currentAccent.lerp(targetAccent, 0.05)
      coreMat.sheenColor.copy(currentAccent)
      ringInnerMat.color.copy(currentAccent)
      beadFilledMat.color.copy(currentAccent)
      accentLight.color.copy(currentAccent)

      const filledBeads = Math.round(
        Math.max(0, Math.min(1, ratio)) * beadCount,
      )
      for (let i = 0; i < beadCount; i++) {
        beads[i].material = i < filledBeads ? beadFilledMat : beadEmptyMat
      }

      if (!reducedMotion) {
        // Gentle real-time organic surface breathing
        const pos = coreGeo.attributes.position as THREE.BufferAttribute
        const speed = busy ? 1.8 : 0.72
        const amp = busy ? 0.075 : 0.045
        for (let i = 0; i < pos.count; i++) {
          const bx = basePositions[i * 3]
          const by = basePositions[i * 3 + 1]
          const bz = basePositions[i * 3 + 2]
          const wave =
            Math.sin(bx * 2.1 + t * speed) *
            Math.cos(by * 2.1 + t * speed * 0.85) *
            Math.sin(bz * 1.8 - t * speed * 0.6)
          const scale = 1 + wave * amp
          pos.setXYZ(i, bx * scale, by * scale, bz * scale)
        }
        pos.needsUpdate = true
        coreGeo.computeVertexNormals()

        const spinBoost = busy ? 2.4 : 1
        ringOuter.rotation.z += 0.0032 * spinBoost
        ringInner.rotation.y += 0.0045 * spinBoost
        coreMesh.rotation.y += 0.0025 * spinBoost

        // Silky pointer parallax
        rootGroup.rotation.y += (pointerX * 0.35 - rootGroup.rotation.y) * 0.05
        rootGroup.rotation.x += (pointerY * 0.22 - rootGroup.rotation.x) * 0.05
      }

      renderer.render(scene, camera)
      rafId = window.requestAnimationFrame(animate)
    }
    animate()

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0]
      if (!entry) return
      const w = Math.max(180, entry.contentRect.width)
      const h = Math.max(180, entry.contentRect.height)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h)
    })
    resizeObserver.observe(container)

    return () => {
      window.cancelAnimationFrame(rafId)
      window.removeEventListener('pointermove', onPointerMove)
      resizeObserver.disconnect()
      coreGeo.dispose()
      coreMat.dispose()
      ringOuterGeo.dispose()
      ringOuterMat.dispose()
      ringInnerGeo.dispose()
      ringInnerMat.dispose()
      beadGeo.dispose()
      beadFilledMat.dispose()
      beadEmptyMat.dispose()
      envTarget.dispose()
      roomEnv.dispose()
      pmrem.dispose()
      renderer.dispose()
      container.innerHTML = ''
    }
  }, [])

  return (
    <div
      ref={mountRef}
      aria-hidden="true"
      className="h-[220px] sm:h-[260px] lg:h-[290px] w-full select-none pointer-events-none"
    />
  )
}
