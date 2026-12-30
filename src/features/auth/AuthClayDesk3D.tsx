import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import type { AuthVisualMode } from './AuthVisualPanel'

interface AuthClayDesk3DProps {
  mode: AuthVisualMode
  activeSlide: number
  compact?: boolean
}

function createFloorTileTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 512
  const ctx = canvas.getContext('2d')!
  const step = 64
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? '#f4f7fa' : '#e8eef5'
      ctx.fillRect(x * step, y * step, step, step)
    }
  }
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.05)'
  ctx.lineWidth = 2
  for (let i = 0; i <= 8; i++) {
    ctx.beginPath()
    ctx.moveTo(i * step, 0)
    ctx.lineTo(i * step, 512)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(0, i * step)
    ctx.lineTo(512, i * step)
    ctx.stroke()
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function drawPhoneScreen(
  canvas: HTMLCanvasElement,
  mode: AuthVisualMode,
  activeSlide: number,
) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  // Clean white phone UI surface
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  // Top dark status header
  ctx.fillStyle = '#0f172a'
  ctx.fillRect(0, 0, canvas.width, 64)

  ctx.fillStyle = '#7dd3fc'
  ctx.font = 'bold 18px Inter, sans-serif'
  ctx.fillText(mode === 'daftar' ? 'BUKA KAS BARU' : 'MUTASI E-WALLET', 22, 40)

  if (mode === 'daftar') {
    // Register mode: 4-step checklist preview
    const rows = [
      { label: 'Nama Usaha', done: true },
      { label: 'Kategori UMKM', done: true },
      { label: 'WhatsApp', done: activeSlide >= 1 },
      { label: 'E-Wallet', done: activeSlide >= 2 },
    ]
    rows.forEach((row, idx) => {
      const y = 94 + idx * 54
      ctx.fillStyle = row.done ? '#f0fdf4' : '#f4f6f8'
      ctx.beginPath()
      ctx.roundRect(20, y, 216, 42, 12)
      ctx.fill()

      ctx.fillStyle = row.done ? '#166534' : '#94a3b8'
      ctx.beginPath()
      ctx.arc(40, y + 21, 9, 0, Math.PI * 2)
      ctx.fill()

      ctx.fillStyle = '#0f172a'
      ctx.font = '600 17px Inter, sans-serif'
      ctx.fillText(row.label, 60, y + 27)
    })
    return
  }

  // Login mode: live E-Wallet match / hold card matching slide
  const isHold = activeSlide === 1
  ctx.fillStyle = isHold ? '#faf3f3' : '#f0fdf4'
  ctx.beginPath()
  ctx.roundRect(20, 86, 216, 118, 16)
  ctx.fill()

  ctx.fillStyle = isHold ? '#96383e' : '#166534'
  ctx.font = 'bold 16px Inter, sans-serif'
  ctx.fillText(isHold ? 'STRUK DITAHAN' : 'GOPAY COCOK', 36, 118)

  ctx.fillStyle = '#0f172a'
  ctx.font = 'bold 28px Inter, sans-serif'
  ctx.fillText(isHold ? 'Rp 350rb' : '+Rp 270rb', 36, 158)

  ctx.fillStyle = '#475569'
  ctx.font = '600 14px Inter, sans-serif'
  ctx.fillText(isHold ? 'Mutasi tidak ada' : '6 box · Sabtu Pagi', 36, 186)

  // Bottom mini bars
  ctx.fillStyle = '#e0f2fe'
  ctx.beginPath()
  ctx.roundRect(20, 224, 216, 72, 14)
  ctx.fill()

  ctx.fillStyle = '#0369a1'
  ctx.font = 'bold 15px Inter, sans-serif'
  ctx.fillText('KUOTA LOYANG', 36, 252)
  ctx.fillStyle = '#0f172a'
  ctx.font = 'bold 22px Inter, sans-serif'
  ctx.fillText('17 / 18 terisi', 36, 282)
}

function createReceiptPaperTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 320
  const ctx = canvas.getContext('2d')!

  ctx.fillStyle = '#fffdf9'
  ctx.fillRect(0, 0, 256, 320)

  ctx.fillStyle = '#0f172a'
  ctx.fillRect(28, 34, 120, 12)
  ctx.fillStyle = '#94a3b8'
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(28, 70 + i * 28, i % 2 === 0 ? 190 : 148, 9)
  }

  // Trust-blue total line
  ctx.fillStyle = '#0369a1'
  ctx.fillRect(28, 204, 160, 14)

  // Verified stamp circle
  ctx.strokeStyle = '#166534'
  ctx.lineWidth = 6
  ctx.beginPath()
  ctx.arc(196, 254, 28, 0, Math.PI * 2)
  ctx.stroke()

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

export function AuthClayDesk3D({
  mode,
  activeSlide,
  compact = false,
}: AuthClayDesk3DProps) {
  const mountRef = useRef<HTMLDivElement>(null)
  const sceneRefs = useRef<{
    stageGroup: THREE.Group | null
    printerGroup: THREE.Group | null
    phoneGroup: THREE.Group | null
    boxStackGroup: THREE.Group | null
    receiptPaper: THREE.Mesh | null
    phoneCanvas: HTMLCanvasElement | null
    phoneTexture: THREE.CanvasTexture | null
  }>({
    stageGroup: null,
    printerGroup: null,
    phoneGroup: null,
    boxStackGroup: null,
    receiptPaper: null,
    phoneCanvas: null,
    phoneTexture: null,
  })

  const pointerTargetRef = useRef({ x: 0, y: 0 })

  // Mount Three.js Isometric Matte-Clay Cashier & Ledger Studio once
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

    const width = container.clientWidth || 420
    const height = container.clientHeight || 300
    renderer.setSize(width, height)
    container.innerHTML = ''
    container.appendChild(renderer.domElement)

    const scene = new THREE.Scene()

    const baseFrustum = compact ? 3.85 : 4.35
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
    camera.position.set(7.2, 6.4, 7.2)
    camera.lookAt(0, 0.35, 0)

    // Soft Matte-Clay Studio Lighting (matches KitchenClayDiorama3D)
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0xcbd5e1, 1.2)
    scene.add(hemiLight)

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
    scene.add(keyLight)

    const fillLight = new THREE.DirectionalLight(0xe0f2fe, 0.55)
    fillLight.position.set(-6, 5, -4)
    scene.add(fillLight)

    const disposables: Array<{ dispose: () => void }> = []
    const track = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item)
      return item
    }

    const clayMat = (hex: number, roughness = 0.84, metalness = 0.04) =>
      track(
        new THREE.MeshStandardMaterial({
          color: hex,
          roughness,
          metalness,
        }),
      )

    const floorTex = track(createFloorTileTexture())
    const receiptTex = track(createReceiptPaperTexture())

    const phoneCanvas = document.createElement('canvas')
    phoneCanvas.width = 256
    phoneCanvas.height = 340
    drawPhoneScreen(phoneCanvas, mode, activeSlide)
    const phoneTexture = track(new THREE.CanvasTexture(phoneCanvas))
    phoneTexture.colorSpace = THREE.SRGBColorSpace

    const stageGroup = new THREE.Group()
    scene.add(stageGroup)

    // 1. Isometric Ceramic Studio Plinth
    const plinthGeo = track(new RoundedBoxGeometry(3.8, 0.24, 3.3, 4, 0.08))
    const plinthSideMat = clayMat(0xdbe4ee, 0.88)
    const plinthTopMat = track(
      new THREE.MeshStandardMaterial({
        map: floorTex,
        roughness: 0.85,
        metalness: 0.02,
      }),
    )
    const plinth = new THREE.Mesh(plinthGeo, [
      plinthSideMat,
      plinthSideMat,
      plinthTopMat,
      plinthSideMat,
      plinthSideMat,
      plinthSideMat,
    ])
    plinth.position.y = -0.12
    plinth.receiveShadow = true
    stageGroup.add(plinth)

    // 2. Warm Oak Counter Slab (UMKM shop desk)
    const deskGroup = new THREE.Group()
    const deskBase = new THREE.Mesh(
      track(new RoundedBoxGeometry(3.15, 0.52, 1.95, 4, 0.08)),
      clayMat(0xf8fafc, 0.86),
    )
    deskBase.position.set(0, 0.26, -0.08)
    deskBase.castShadow = true
    deskBase.receiveShadow = true
    deskGroup.add(deskBase)

    const deskTop = new THREE.Mesh(
      track(new RoundedBoxGeometry(3.26, 0.14, 2.06, 4, 0.05)),
      clayMat(0xdeb992, 0.78),
    )
    deskTop.position.set(0, 0.56, -0.08)
    deskTop.castShadow = true
    deskTop.receiveShadow = true
    deskGroup.add(deskTop)

    // Subtle Trust-Blue apron accent stripe on counter front
    const deskStripe = new THREE.Mesh(
      track(new RoundedBoxGeometry(2.6, 0.07, 0.05, 3, 0.02)),
      clayMat(0x0369a1, 0.72),
    )
    deskStripe.position.set(0, 0.36, 0.91)
    deskGroup.add(deskStripe)
    stageGroup.add(deskGroup)

    // 3. Left Module: Matte-Clay Thermal Receipt Printer + Rising Receipt Slip
    const printerGroup = new THREE.Group()
    printerGroup.position.set(-1.02, 0.63, 0.02)

    const printerBody = new THREE.Mesh(
      track(new RoundedBoxGeometry(0.76, 0.44, 0.72, 4, 0.09)),
      clayMat(0x1e293b, 0.65, 0.08),
    )
    printerBody.position.y = 0.22
    printerBody.castShadow = true
    printerBody.receiveShadow = true
    printerGroup.add(printerBody)

    const printerTopCap = new THREE.Mesh(
      track(new RoundedBoxGeometry(0.66, 0.1, 0.58, 3, 0.04)),
      clayMat(0x334155, 0.6, 0.1),
    )
    printerTopCap.position.set(0, 0.45, -0.02)
    printerGroup.add(printerTopCap)

    // Status LED on printer
    const printerLed = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.036, 14, 14)),
      clayMat(0x38bdf8, 0.3),
    )
    printerLed.position.set(0.24, 0.32, 0.36)
    printerGroup.add(printerLed)

    // Paper receipt sticking out of printer slot
    const receiptPaper = new THREE.Mesh(
      track(new RoundedBoxGeometry(0.46, 0.54, 0.03, 2, 0.01)),
      track(
        new THREE.MeshStandardMaterial({
          map: receiptTex,
          roughness: 0.9,
          metalness: 0.0,
        }),
      ),
    )
    receiptPaper.position.set(0, 0.68, -0.06)
    receiptPaper.rotation.x = -0.18
    receiptPaper.castShadow = true
    printerGroup.add(receiptPaper)
    stageGroup.add(printerGroup)

    // 4. Center Module: Angled E-Wallet Smartphone Terminal on Oak Stand
    const phoneGroup = new THREE.Group()
    phoneGroup.position.set(0.02, 0.63, 0.12)

    const standBase = new THREE.Mesh(
      track(new RoundedBoxGeometry(0.76, 0.08, 0.58, 3, 0.03)),
      clayMat(0xcbd5e1, 0.72),
    )
    standBase.position.y = 0.04
    standBase.castShadow = true
    standBase.receiveShadow = true
    phoneGroup.add(standBase)

    const standNeck = new THREE.Mesh(
      track(new RoundedBoxGeometry(0.26, 0.46, 0.12, 3, 0.03)),
      clayMat(0x94a3b8, 0.68),
    )
    standNeck.position.set(0, 0.28, -0.12)
    standNeck.rotation.x = -0.34
    standNeck.castShadow = true
    phoneGroup.add(standNeck)

    const phoneChassis = new THREE.Mesh(
      track(new RoundedBoxGeometry(0.84, 1.12, 0.09, 4, 0.05)),
      clayMat(0x0f172a, 0.48, 0.12),
    )
    phoneChassis.position.set(0, 0.66, 0.02)
    phoneChassis.rotation.x = -0.32
    phoneChassis.castShadow = true
    phoneChassis.receiveShadow = true
    phoneGroup.add(phoneChassis)

    const phoneScreen = new THREE.Mesh(
      track(new THREE.PlaneGeometry(0.74, 1.0)),
      track(
        new THREE.MeshBasicMaterial({
          map: phoneTexture,
        }),
      ),
    )
    phoneScreen.position.set(0, 0.66, 0.068)
    phoneScreen.rotation.x = -0.32
    phoneGroup.add(phoneScreen)
    stageGroup.add(phoneGroup)

    // 5. Right Module: Stacked Matte-Clay UMKM Bento / Loyang Boxes
    const boxStackGroup = new THREE.Group()
    boxStackGroup.position.set(1.04, 0.63, -0.06)

    const boxSpecs = [
      { y: 0.14, rot: 0.05, body: 0x0369a1, lid: 0xe0f2fe },
      { y: 0.42, rot: -0.08, body: 0x075985, lid: 0xf8fafc },
      { y: 0.70, rot: 0.04, body: 0x166534, lid: 0xdcfce7 },
    ]
    boxSpecs.forEach((spec) => {
      const boxItem = new THREE.Group()
      boxItem.position.y = spec.y
      boxItem.rotation.y = spec.rot

      const body = new THREE.Mesh(
        track(new RoundedBoxGeometry(0.76, 0.24, 0.64, 4, 0.05)),
        clayMat(spec.body, 0.8),
      )
      body.castShadow = true
      body.receiveShadow = true
      boxItem.add(body)

      const lid = new THREE.Mesh(
        track(new RoundedBoxGeometry(0.8, 0.07, 0.68, 3, 0.03)),
        clayMat(spec.lid, 0.78),
      )
      lid.position.y = 0.13
      lid.castShadow = true
      boxItem.add(lid)

      boxStackGroup.add(boxItem)
    })
    stageGroup.add(boxStackGroup)

    // 6. Front-Right Accent: Warm Ceramic Mug (human UMKM counter warmth)
    const mugGroup = new THREE.Group()
    mugGroup.position.set(1.12, 0.63, 0.56)
    const mugBody = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.14, 0.12, 0.26, 20)),
      clayMat(0xfff7ed, 0.74),
    )
    mugBody.position.y = 0.13
    mugBody.castShadow = true
    mugGroup.add(mugBody)

    const coffeeTop = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.115, 0.115, 0.02, 18)),
      clayMat(0x78350f, 0.45),
    )
    coffeeTop.position.y = 0.255
    mugGroup.add(coffeeTop)
    stageGroup.add(mugGroup)

    // Store refs for mode & slide GSAP reactions
    sceneRefs.current = {
      stageGroup,
      printerGroup,
      phoneGroup,
      boxStackGroup,
      receiptPaper,
      phoneCanvas,
      phoneTexture,
    }

    // Initial turntable angle based on mode
    stageGroup.rotation.y = mode === 'daftar' ? 0.24 : -0.18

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

      if (!reducedMotion) {
        // Gentle damped mouse parallax
        currentTiltX += (pointerTargetRef.current.y * 0.06 - currentTiltX) * 0.07
        currentTiltZ += (-pointerTargetRef.current.x * 0.06 - currentTiltZ) * 0.07
        stageGroup.rotation.x = currentTiltX
        stageGroup.rotation.z = currentTiltZ

        // Subtle organic breathing on receipt paper
        receiptPaper.position.y = 0.68 + Math.sin(t * 1.9) * 0.025
      }

      renderer.render(scene, camera)
      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(animate)
      }
    }

    if (reducedMotion) {
      renderer.render(scene, camera)
    } else {
      rafId = window.requestAnimationFrame(animate)
    }

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect()
      if (rect.width <= 0 || rect.height <= 0) return
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1
      const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1
      pointerTargetRef.current = { x: nx, y: ny }
    }
    const onPointerLeave = () => {
      pointerTargetRef.current = { x: 0, y: 0 }
    }

    container.addEventListener('pointermove', onPointerMove, { passive: true })
    container.addEventListener('pointerleave', onPointerLeave, { passive: true })

    return () => {
      window.cancelAnimationFrame(rafId)
      resizeObserver.disconnect()
      container.removeEventListener('pointermove', onPointerMove)
      container.removeEventListener('pointerleave', onPointerLeave)
      for (const d of disposables) d.dispose()
      renderer.dispose()
      container.innerHTML = ''
      sceneRefs.current = {
        stageGroup: null,
        printerGroup: null,
        phoneGroup: null,
        boxStackGroup: null,
        receiptPaper: null,
        phoneCanvas: null,
        phoneTexture: null,
      }
    }
    // Mount WebGL canvas once; mode & activeSlide updates run via GSAP effect below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // React to Login <-> Register mode flip + active slide via smooth GSAP choreography
  useEffect(() => {
    const {
      stageGroup,
      printerGroup,
      phoneGroup,
      boxStackGroup,
      phoneCanvas,
      phoneTexture,
    } = sceneRefs.current

    if (phoneCanvas && phoneTexture) {
      drawPhoneScreen(phoneCanvas, mode, activeSlide)
      phoneTexture.needsUpdate = true
    }

    if (!stageGroup || !printerGroup || !phoneGroup || !boxStackGroup) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const targetYaw = mode === 'daftar' ? 0.24 : -0.18
    const printerY = activeSlide === 0 ? 0.77 : 0.63
    const phoneY = activeSlide === 1 ? 0.77 : 0.63
    const boxesY = activeSlide === 2 ? 0.77 : 0.63

    if (reduced) {
      stageGroup.rotation.y = targetYaw
      printerGroup.position.y = printerY
      phoneGroup.position.y = phoneY
      boxStackGroup.position.y = boxesY
      return
    }

    gsap.to(stageGroup.rotation, {
      y: targetYaw,
      duration: 0.72,
      ease: 'power3.out',
      overwrite: 'auto',
    })
    gsap.to(printerGroup.position, {
      y: printerY,
      duration: 0.45,
      ease: 'power3.out',
      overwrite: 'auto',
    })
    gsap.to(phoneGroup.position, {
      y: phoneY,
      duration: 0.45,
      ease: 'power3.out',
      overwrite: 'auto',
    })
    gsap.to(boxStackGroup.position, {
      y: boxesY,
      duration: 0.45,
      ease: 'power3.out',
      overwrite: 'auto',
    })
  }, [mode, activeSlide])

  return (
    <div
      ref={mountRef}
      role="img"
      aria-label="Diorama 3D meja kasir dan buku kas Ledgino: printer struk, layar mutasi e-wallet, dan tumpukan kotak loyang."
      className={
        compact
          ? 'h-[158px] w-full sm:h-[205px]'
          : 'h-[220px] w-full cursor-grab active:cursor-grabbing sm:h-[260px] lg:h-[305px]'
      }
    />
  )
}
