import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

interface KitchenClayDiorama3DProps {
  fillRatio: number
  isBusy: boolean
}

function createSubwayTileTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 256
  const ctx = canvas.getContext('2d')!

  ctx.fillStyle = '#f8fafc'
  ctx.fillRect(0, 0, 512, 256)

  ctx.strokeStyle = 'rgba(15, 23, 42, 0.08)'
  ctx.lineWidth = 2
  const rows = 8
  const cols = 8
  const rowH = 256 / rows
  const colW = 512 / cols

  for (let r = 0; r <= rows; r++) {
    const y = r * rowH
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(512, y)
    ctx.stroke()

    const offset = r % 2 === 0 ? 0 : colW / 2
    for (let c = 0; c <= cols; c++) {
      const x = c * colW + offset
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x, y + rowH)
      ctx.stroke()
    }
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function createFloorTileTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 512
  const ctx = canvas.getContext('2d')!
  const step = 64
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? '#eef2f6' : '#e4eaf1'
      ctx.fillRect(x * step, y * step, step, step)
    }
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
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

    // Isometric Orthographic Camera framed tightly; expands frustum on narrow mobile screens to avoid side cropping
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

    const tileWallTex = track(createSubwayTileTexture())
    const floorTex = track(createFloorTileTexture())

    const clay = (hex: string, roughness = 0.85, metalness = 0.03) =>
      track(
        new THREE.MeshStandardMaterial({
          color: new THREE.Color(hex),
          roughness,
          metalness,
        }),
      )

    const slateBaseMat = clay('#243044', 0.86)
    const wallTileMat = track(
      new THREE.MeshStandardMaterial({
        map: tileWallTex,
        roughness: 0.84,
        metalness: 0.02,
      }),
    )
    const floorMat = track(
      new THREE.MeshStandardMaterial({
        map: floorTex,
        roughness: 0.86,
        metalness: 0.02,
      }),
    )
    const wallCreamMat = clay('#f6f8fb', 0.88)
    const cabinetMat = clay('#d8e2ec', 0.82)
    const cabinetDoorMat = clay('#eaf0f6', 0.84)
    const oakMat = clay('#d8bd9c', 0.84)
    const cuttingBoardMat = clay('#c8a67e', 0.84)
    const darkMetalMat = clay('#1e293b', 0.55, 0.35)
    const steelMat = clay('#b6c4d4', 0.35, 0.72)
    const brassMat = clay('#cba268', 0.32, 0.78)
    const potBlueMat = clay('#0369a1', 0.75)
    const terracottaMat = clay('#c47052', 0.84)
    const herbGreenMat = clay('#4d9468', 0.86)
    const stemMat = clay('#78573f', 0.9)
    const kraftMat = clay('#e1ccb1', 0.86)
    const ovenGlowMat = track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#f6d29c'),
        emissive: new THREE.Color('#e29a48'),
        emissiveIntensity: 0.55,
        roughness: 0.4,
      }),
    )
    const steamMat = track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#ffffff'),
        roughness: 0.96,
        transparent: true,
        opacity: 0.8,
      }),
    )

    const diorama = new THREE.Group()
    scene.add(diorama)

    const addBox = (
      w: number,
      h: number,
      d: number,
      mat: THREE.Material,
      pos: [number, number, number],
      radius = 0.045,
      parent: THREE.Object3D = diorama,
    ) => {
      const geo = track(new RoundedBoxGeometry(w, h, d, 3, radius))
      const mesh = new THREE.Mesh(geo, mat)
      mesh.position.set(...pos)
      mesh.castShadow = true
      mesh.receiveShadow = true
      parent.add(mesh)
      return mesh
    }

    // 1. Isometric Cutaway Slate Platform + Checkered Alabaster Kitchen Floor
    addBox(3.86, 0.26, 3.86, slateBaseMat, [0, -0.13, 0], 0.14)
    addBox(3.52, 0.09, 3.52, floorMat, [0, 0.045, 0], 0.08)

    // 2. Cutaway Kitchen Walls with Subway-Tile Backsplash
    addBox(3.36, 1.82, 0.16, wallTileMat, [0, 0.96, -1.6], 0.05)
    addBox(0.16, 1.82, 3.36, wallCreamMat, [-1.6, 0.96, 0], 0.05)

    // Top crown molding trim on walls
    addBox(3.4, 0.07, 0.2, slateBaseMat, [0, 1.88, -1.6], 0.025)
    addBox(0.2, 0.07, 3.4, slateBaseMat, [-1.6, 1.88, 0], 0.025)

    // 3. Back Kitchen Run: Cabinets + Built-in Oven + Stove + Stainless Sink
    addBox(3.04, 0.72, 0.78, cabinetMat, [-0.04, 0.44, -1.1], 0.05)
    addBox(3.1, 0.08, 0.84, oakMat, [-0.04, 0.82, -1.1], 0.03)

    // Built-in Oven under Stove (Left-Center of Back Counter)
    addBox(0.84, 0.6, 0.06, darkMetalMat, [-0.62, 0.43, -0.7], 0.03)
    addBox(0.64, 0.34, 0.04, ovenGlowMat, [-0.62, 0.38, -0.68], 0.02)
    // Oven stainless handle & control knobs
    addBox(0.56, 0.035, 0.05, steelMat, [-0.62, 0.62, -0.66], 0.015)
    for (let k = 0; k < 3; k++) {
      const knobGeo = track(new THREE.CylinderGeometry(0.032, 0.032, 0.04, 14))
      const knob = new THREE.Mesh(knobGeo, brassMat)
      knob.rotation.x = Math.PI / 2
      knob.position.set(-0.82 + k * 0.2, 0.7, -0.67)
      diorama.add(knob)
    }

    // Cabinet Doors & Brass Handles (Right side of back counter)
    addBox(0.54, 0.54, 0.04, cabinetDoorMat, [0.24, 0.43, -0.7], 0.025)
    addBox(0.54, 0.54, 0.04, cabinetDoorMat, [0.84, 0.43, -0.7], 0.025)
    addBox(0.03, 0.16, 0.04, brassMat, [0.42, 0.48, -0.67], 0.01)
    addBox(0.03, 0.16, 0.04, brassMat, [0.66, 0.48, -0.67], 0.01)

    // 2-Burner Induction Cooktop + Enamel Pot + Skillet
    addBox(0.92, 0.04, 0.58, darkMetalMat, [-0.62, 0.87, -1.1], 0.02)

    const potGeo = track(new THREE.CylinderGeometry(0.22, 0.2, 0.22, 24))
    const potMesh = new THREE.Mesh(potGeo, potBlueMat)
    potMesh.position.set(-0.8, 0.99, -1.12)
    potMesh.castShadow = true
    diorama.add(potMesh)

    const lidGeo = track(new THREE.CylinderGeometry(0.23, 0.23, 0.045, 24))
    const potLid = new THREE.Mesh(lidGeo, wallCreamMat)
    potLid.position.set(-0.8, 1.12, -1.12)
    potLid.castShadow = true
    diorama.add(potLid)

    const lidKnobGeo = track(new THREE.SphereGeometry(0.045, 14, 14))
    const lidKnob = new THREE.Mesh(lidKnobGeo, brassMat)
    lidKnob.position.set(-0.8, 1.16, -1.12)
    diorama.add(lidKnob)

    // Companion Clay Pan on Second Burner
    const panGeo = track(new THREE.CylinderGeometry(0.18, 0.15, 0.07, 22))
    const panMesh = new THREE.Mesh(panGeo, terracottaMat)
    panMesh.position.set(-0.36, 0.92, -1.04)
    panMesh.castShadow = true
    diorama.add(panMesh)
    addBox(0.26, 0.035, 0.045, darkMetalMat, [-0.12, 0.94, -1.04], 0.015)

    // Rising Matte-Clay Steam Puffs
    const puffGeo = track(new THREE.SphereGeometry(0.075, 14, 14))
    const puffs: THREE.Mesh[] = []
    for (let i = 0; i < 4; i++) {
      const p = new THREE.Mesh(puffGeo, steamMat)
      p.position.set(-0.8, 1.24 + i * 0.16, -1.12)
      p.userData.phase = i / 4
      diorama.add(p)
      puffs.push(p)
    }

    // Stainless Range Hood with Chimney Flue
    addBox(0.92, 0.14, 0.56, steelMat, [-0.62, 1.54, -1.2], 0.04)
    addBox(0.36, 0.34, 0.28, steelMat, [-0.62, 1.74, -1.34], 0.03)

    // Stainless Kitchen Sink & Curved Gooseneck Faucet (Right of Back Counter)
    addBox(0.66, 0.05, 0.5, steelMat, [0.72, 0.86, -1.08], 0.02)
    addBox(0.56, 0.04, 0.4, slateBaseMat, [0.72, 0.875, -1.08], 0.015)
    const faucetCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.72, 0.88, -1.36),
      new THREE.Vector3(0.72, 1.2, -1.36),
      new THREE.Vector3(0.72, 1.24, -1.2),
      new THREE.Vector3(0.72, 1.12, -1.14),
    ])
    const faucetGeo = track(new THREE.TubeGeometry(faucetCurve, 18, 0.024, 10, false))
    const faucet = new THREE.Mesh(faucetGeo, steelMat)
    faucet.castShadow = true
    diorama.add(faucet)

    // Wooden Upper Wall Shelf with Ceramic Plates & Spice Jars
    addBox(1.18, 0.065, 0.26, oakMat, [0.68, 1.44, -1.38], 0.02)
    const plateGeo = track(new THREE.CylinderGeometry(0.13, 0.11, 0.03, 20))
    for (let s = 0; s < 3; s++) {
      const plate = new THREE.Mesh(plateGeo, wallCreamMat)
      plate.position.set(0.34, 1.49 + s * 0.035, -1.36)
      plate.castShadow = true
      diorama.add(plate)
    }
    const jarGeo = track(new THREE.CylinderGeometry(0.055, 0.055, 0.14, 16))
    const jarMats = [potBlueMat, terracottaMat, herbGreenMat]
    jarMats.forEach((mat, i) => {
      const jar = new THREE.Mesh(jarGeo, mat)
      jar.position.set(0.72 + i * 0.18, 1.54, -1.36)
      jar.castShadow = true
      diorama.add(jar)
    })

    // 4. Left Prep Counter: Wooden Cutting Board + Stacked Catering PO Boxes
    addBox(0.74, 0.72, 1.92, cabinetMat, [-1.14, 0.44, 0.26], 0.05)
    addBox(0.8, 0.08, 1.98, oakMat, [-1.14, 0.82, 0.26], 0.03)
    addBox(0.04, 0.54, 0.56, cabinetDoorMat, [-0.75, 0.43, -0.2], 0.02)
    addBox(0.04, 0.54, 0.56, cabinetDoorMat, [-0.75, 0.43, 0.48], 0.02)

    // Wooden Cutting Board + Miniature Veggies/Ingredients
    addBox(0.42, 0.035, 0.54, cuttingBoardMat, [-1.1, 0.88, -0.34], 0.02)
    const sliceGeo = track(new THREE.CylinderGeometry(0.055, 0.055, 0.025, 14))
    const slice1 = new THREE.Mesh(sliceGeo, terracottaMat)
    slice1.position.set(-1.14, 0.91, -0.4)
    const slice2 = new THREE.Mesh(sliceGeo, herbGreenMat)
    slice2.position.set(-1.04, 0.91, -0.26)
    diorama.add(slice1, slice2)

    // Stacked Kraft Catering PO Meal Boxes (with Trust Blue Seal Bands)
    const boxStacks: Array<[number, number, number]> = [
      [-1.14, 0.93, 0.24],
      [-1.14, 1.07, 0.24],
      [-1.14, 1.21, 0.24],
      [-1.14, 0.93, 0.72],
      [-1.14, 1.07, 0.72],
    ]
    boxStacks.forEach(([bx, by, bz]) => {
      addBox(0.36, 0.12, 0.3, kraftMat, [bx, by, bz], 0.03)
      addBox(0.375, 0.03, 0.12, potBlueMat, [bx, by + 0.062, bz], 0.015)
    })

    // Miniature Round Wall Clock on Left Wall
    const clockGeo = track(new THREE.CylinderGeometry(0.18, 0.18, 0.04, 24))
    const wallClock = new THREE.Mesh(clockGeo, wallCreamMat)
    wallClock.rotation.z = Math.PI / 2
    wallClock.position.set(-1.5, 1.46, 0.28)
    wallClock.castShadow = true
    diorama.add(wallClock)
    const clockRimGeo = track(new THREE.TorusGeometry(0.18, 0.02, 12, 28))
    const clockRim = new THREE.Mesh(clockRimGeo, slateBaseMat)
    clockRim.rotation.y = Math.PI / 2
    clockRim.position.set(-1.48, 1.46, 0.28)
    diorama.add(clockRim)

    // 5. Center Kitchen Island: Serving Counter + POS Tablet + Ready Meal Boxes
    addBox(1.32, 0.68, 0.92, wallCreamMat, [0.36, 0.42, 0.44], 0.06)
    addBox(1.4, 0.08, 1.0, oakMat, [0.36, 0.79, 0.44], 0.03)

    // Sleek POS Order Tablet on Island
    addBox(0.34, 0.24, 0.05, darkMetalMat, [0.74, 0.96, 0.26], 0.02)
    addBox(0.28, 0.18, 0.02, potBlueMat, [0.74, 0.96, 0.285], 0.01)
    addBox(0.18, 0.04, 0.2, darkMetalMat, [0.74, 0.84, 0.3], 0.015)

    // Ready Meal Boxes + Ceramic Bowl on Island
    addBox(0.4, 0.13, 0.34, kraftMat, [0.06, 0.9, 0.48], 0.03)
    addBox(0.415, 0.03, 0.13, potBlueMat, [0.06, 0.97, 0.48], 0.015)
    const bowlGeo = track(new THREE.CylinderGeometry(0.15, 0.09, 0.12, 20))
    const bowl = new THREE.Mesh(bowlGeo, wallCreamMat)
    bowl.position.set(0.42, 0.89, 0.66)
    bowl.castShadow = true
    diorama.add(bowl)

    // 6. Potted Herb Plant in Front-Right Corner
    const planterGeo = track(new THREE.CylinderGeometry(0.17, 0.13, 0.26, 18))
    const planter = new THREE.Mesh(planterGeo, terracottaMat)
    planter.position.set(1.36, 0.22, 1.24)
    planter.castShadow = true
    diorama.add(planter)

    const trunkGeo = track(new THREE.CylinderGeometry(0.03, 0.04, 0.24, 12))
    const trunk = new THREE.Mesh(trunkGeo, stemMat)
    trunk.position.set(1.36, 0.42, 1.24)
    diorama.add(trunk)

    const leaf1Geo = track(new THREE.SphereGeometry(0.22, 18, 16))
    const leaf1 = new THREE.Mesh(leaf1Geo, herbGreenMat)
    leaf1.position.set(1.36, 0.62, 1.24)
    leaf1.castShadow = true
    diorama.add(leaf1)

    const leaf2Geo = track(new THREE.SphereGeometry(0.15, 16, 14))
    const leaf2 = new THREE.Mesh(leaf2Geo, herbGreenMat)
    leaf2.position.set(1.48, 0.52, 1.12)
    leaf2.castShadow = true
    diorama.add(leaf2)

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
        // Gentle simmering pot lid
        const simmer = busy ? 3.2 : 1.4 + ratio * 0.8
        const lidLift = Math.max(0, Math.sin(t * simmer)) * 0.02
        potLid.position.y = 1.12 + lidLift
        lidKnob.position.y = 1.16 + lidLift

        // Soft rising matte-clay steam puffs
        const steamSpeed = busy ? 0.65 : 0.36
        puffs.forEach((p) => {
          const cycle = (t * steamSpeed + (p.userData.phase as number)) % 1
          p.position.y = 1.22 + cycle * 0.48
          p.position.x = -0.8 + Math.sin(t * 1.4 + cycle * 4) * 0.045
          const s = Math.sin(cycle * Math.PI) * 0.95
          p.scale.set(s, s, s)
        })

        // Calm interactive isometric parallax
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
