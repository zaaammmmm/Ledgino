import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import type { AuthVisualMode } from './AuthVisualPanel'

export interface ClaySceneRefs {
  groups: [THREE.Group, THREE.Group, THREE.Group]
  // Slide 01 animated parts
  receiptPaper: THREE.Mesh
  matchPulseOrb: THREE.Mesh
  // Slide 02 animated parts
  alertCard: THREE.Group
  lockShackle: THREE.Mesh
  // Slide 03 animated parts
  ownerHead: THREE.Group
  ownerArm: THREE.Group
  approveBtn: THREE.Mesh
  // Dynamic screen canvas
  phoneCanvas: HTMLCanvasElement
  phoneTexture: THREE.CanvasTexture
  updateMode: (mode: AuthVisualMode, slide: number) => void
}

type TrackFn = <T extends { dispose: () => void }>(item: T) => T

function createFloorTileTexture(
  tileA: string,
  tileB: string,
  lineColor: string,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 512
  const ctx = canvas.getContext('2d')!
  const step = 64
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? tileA : tileB
      ctx.fillRect(x * step, y * step, step, step)
    }
  }
  ctx.strokeStyle = lineColor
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

function drawMutationScreen(
  canvas: HTMLCanvasElement,
  mode: AuthVisualMode,
  activeSlide: number,
) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  ctx.fillStyle = '#0f172a'
  ctx.fillRect(0, 0, canvas.width, 64)

  ctx.fillStyle = '#7dd3fc'
  ctx.font = 'bold 17px Inter, sans-serif'
  ctx.fillText(mode === 'daftar' ? 'BUKA KAS BARU' : 'MUTASI BANK', 22, 40)

  if (mode === 'daftar') {
    const rows = [
      { label: 'Nama Usaha', done: true },
      { label: 'Kategori UMKM', done: true },
      { label: 'WhatsApp', done: activeSlide >= 1 },
      { label: 'Bank / QRIS', done: activeSlide >= 2 },
    ]
    rows.forEach((row, idx) => {
      const y = 92 + idx * 54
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

  ctx.fillStyle = '#f0fdf4'
  ctx.beginPath()
  ctx.roundRect(20, 86, 216, 122, 16)
  ctx.fill()

  ctx.fillStyle = '#166534'
  ctx.font = 'bold 15px Inter, sans-serif'
  ctx.fillText('MUTASI COCOK', 36, 118)

  ctx.fillStyle = '#0f172a'
  ctx.font = 'bold 28px Inter, sans-serif'
  ctx.fillText('+Rp 270rb', 36, 160)

  ctx.fillStyle = '#475569'
  ctx.font = '600 14px Inter, sans-serif'
  ctx.fillText('6 box · Sabtu Pagi', 36, 188)

  ctx.fillStyle = '#e0f2fe'
  ctx.beginPath()
  ctx.roundRect(20, 226, 216, 76, 14)
  ctx.fill()

  ctx.fillStyle = '#0369a1'
  ctx.font = 'bold 14px Inter, sans-serif'
  ctx.fillText('KUOTA DAPUR', 36, 255)
  ctx.fillStyle = '#0f172a'
  ctx.font = 'bold 22px Inter, sans-serif'
  ctx.fillText('17 / 18 sah', 36, 286)
}

function createReceiptPaperTexture(isAlert: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 320
  const ctx = canvas.getContext('2d')!

  ctx.fillStyle = isAlert ? '#fff5f5' : '#fffdf9'
  ctx.fillRect(0, 0, 256, 320)

  ctx.fillStyle = isAlert ? '#991b1b' : '#0f172a'
  ctx.fillRect(28, 32, 124, 14)

  ctx.fillStyle = isAlert ? '#fca5a5' : '#cbd5e1'
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(28, 72 + i * 28, i % 2 === 0 ? 190 : 140, 10)
  }

  if (isAlert) {
    ctx.strokeStyle = '#dc2626'
    ctx.lineWidth = 6
    ctx.setLineDash([12, 8])
    ctx.strokeRect(26, 192, 204, 48)
    ctx.setLineDash([])
    ctx.fillStyle = '#b91c1c'
    ctx.font = 'bold 24px Inter, sans-serif'
    ctx.fillText('Rp 350rb ?', 56, 224)

    ctx.strokeStyle = '#dc2626'
    ctx.lineWidth = 10
    ctx.beginPath()
    ctx.moveTo(176, 258)
    ctx.lineTo(212, 294)
    ctx.moveTo(212, 258)
    ctx.lineTo(176, 294)
    ctx.stroke()
  } else {
    ctx.fillStyle = '#0369a1'
    ctx.fillRect(28, 202, 152, 16)
    ctx.strokeStyle = '#166534'
    ctx.lineWidth = 7
    ctx.beginPath()
    ctx.arc(194, 258, 28, 0, Math.PI * 2)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(181, 258)
    ctx.lineTo(191, 268)
    ctx.lineTo(208, 249)
    ctx.stroke()
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function createOwnerConsoleTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 176
  const ctx = canvas.getContext('2d')!

  ctx.fillStyle = '#0f172a'
  ctx.fillRect(0, 0, 256, 176)

  ctx.fillStyle = '#38bdf8'
  ctx.font = 'bold 15px Inter, sans-serif'
  ctx.fillText('TINJAUAN PEMILIK', 20, 32)

  ctx.fillStyle = '#14532d'
  ctx.beginPath()
  ctx.roundRect(20, 50, 102, 92, 12)
  ctx.fill()
  ctx.fillStyle = '#86efac'
  ctx.font = 'bold 34px Inter, sans-serif'
  ctx.fillText('3', 59, 98)
  ctx.font = '600 13px Inter, sans-serif'
  ctx.fillText('SAH SIAP', 36, 124)

  ctx.fillStyle = '#7f1d1d'
  ctx.beginPath()
  ctx.roundRect(134, 50, 102, 92, 12)
  ctx.fill()
  ctx.fillStyle = '#fca5a5'
  ctx.font = 'bold 34px Inter, sans-serif'
  ctx.fillText('1', 174, 98)
  ctx.font = '600 13px Inter, sans-serif'
  ctx.fillText('DITAHAN', 152, 124)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function addBoxStack(
  parent: THREE.Group,
  track: TrackFn,
  clayMat: (hex: number, r?: number, m?: number) => THREE.MeshStandardMaterial,
  x: number,
  y: number,
  z: number,
  specs: Array<{ body: number; lid: number; rot: number }>,
) {
  const stack = new THREE.Group()
  stack.position.set(x, y, z)
  specs.forEach((spec, idx) => {
    const item = new THREE.Group()
    item.position.y = 0.13 + idx * 0.27
    item.rotation.y = spec.rot

    const body = new THREE.Mesh(
      track(new RoundedBoxGeometry(0.72, 0.23, 0.6, 4, 0.05)),
      clayMat(spec.body, 0.8),
    )
    body.castShadow = true
    body.receiveShadow = true
    item.add(body)

    const lid = new THREE.Mesh(
      track(new RoundedBoxGeometry(0.76, 0.07, 0.64, 3, 0.03)),
      clayMat(spec.lid, 0.78),
    )
    lid.position.y = 0.125
    lid.castShadow = true
    item.add(lid)
    stack.add(item)
  })
  parent.add(stack)
  return stack
}

function addPlinth(
  parent: THREE.Group,
  track: TrackFn,
  clayMat: (hex: number, r?: number, m?: number) => THREE.MeshStandardMaterial,
  tileA: string,
  tileB: string,
  lineColor: string,
  sideHex: number,
  trimHex: number,
) {
  const tex = track(createFloorTileTexture(tileA, tileB, lineColor))
  const sideMat = clayMat(sideHex, 0.88)
  const topMat = track(
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.86, metalness: 0.02 }),
  )
  const plinth = new THREE.Mesh(
    track(new RoundedBoxGeometry(3.85, 0.24, 3.25, 4, 0.08)),
    [sideMat, sideMat, topMat, sideMat, sideMat, sideMat],
  )
  plinth.position.y = -0.12
  plinth.castShadow = true
  plinth.receiveShadow = true
  parent.add(plinth)

  // Thin colored rim stripe along front edge to ground each slide's identity
  const trim = new THREE.Mesh(
    track(new RoundedBoxGeometry(2.9, 0.05, 0.04, 2, 0.02)),
    clayMat(trimHex, 0.62),
  )
  trim.position.set(0, -0.06, 1.62)
  parent.add(trim)
}

export function buildAuthClayScenes(
  track: TrackFn,
  mode: AuthVisualMode,
  initialSlide: number,
): ClaySceneRefs {
  const clayMat = (hex: number, roughness = 0.84, metalness = 0.04) =>
    track(new THREE.MeshStandardMaterial({ color: hex, roughness, metalness }))

  const phoneCanvas = document.createElement('canvas')
  phoneCanvas.width = 256
  phoneCanvas.height = 340
  drawMutationScreen(phoneCanvas, mode, initialSlide)
  const phoneTexture = track(new THREE.CanvasTexture(phoneCanvas))
  phoneTexture.colorSpace = THREE.SRGBColorSpace

  const receiptOkTex = track(createReceiptPaperTexture(false))
  const receiptAlertTex = track(createReceiptPaperTexture(true))
  const consoleTex = track(createOwnerConsoleTexture())

  // =========================================================================
  // SLIDE 01 · CEK MUTASI (Receipt Printer -> Sync Bridge -> Bank Terminal)
  // =========================================================================
  const s1 = new THREE.Group()
  addPlinth(s1, track, clayMat, '#f2f8fd', '#e2eef8', 'rgba(3,105,161,0.08)', 0xd4e4f2, 0x0369a1)

  // Clean oak desk slab
  const desk1Base = new THREE.Mesh(
    track(new RoundedBoxGeometry(3.2, 0.42, 1.85, 4, 0.08)),
    clayMat(0xf8fafc, 0.86),
  )
  desk1Base.position.set(0, 0.21, -0.04)
  desk1Base.castShadow = true
  desk1Base.receiveShadow = true
  s1.add(desk1Base)

  const desk1Top = new THREE.Mesh(
    track(new RoundedBoxGeometry(3.32, 0.12, 1.96, 4, 0.05)),
    clayMat(0xdeb992, 0.8),
  )
  desk1Top.position.set(0, 0.46, -0.04)
  desk1Top.castShadow = true
  desk1Top.receiveShadow = true
  s1.add(desk1Top)

  // Left: Thermal receipt printer + rising verified slip
  const printer1 = new THREE.Group()
  printer1.position.set(-1.16, 0.52, 0.02)
  const pBody = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.76, 0.44, 0.72, 4, 0.09)),
    clayMat(0x1e293b, 0.65, 0.08),
  )
  pBody.position.y = 0.22
  pBody.castShadow = true
  printer1.add(pBody)
  const pLed = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.038, 14, 14)),
    clayMat(0x38bdf8, 0.28),
  )
  pLed.position.set(0.24, 0.3, 0.36)
  printer1.add(pLed)
  const receiptPaper = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.46, 0.58, 0.03, 2, 0.01)),
    track(new THREE.MeshStandardMaterial({ map: receiptOkTex, roughness: 0.9 })),
  )
  receiptPaper.position.set(0, 0.72, -0.04)
  receiptPaper.rotation.x = -0.16
  receiptPaper.castShadow = true
  printer1.add(receiptPaper)
  s1.add(printer1)

  // Sync bridge rail + smooth pulse orb in wide clear channel between printer (-0.78) & terminal (-0.28)
  const bridge = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.46, 0.05, 0.14, 3, 0.02)),
    clayMat(0xbae6fd, 0.55),
  )
  bridge.position.set(-0.53, 0.545, 0.05)
  s1.add(bridge)

  const matchPulseOrb = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.062, 18, 18)),
    clayMat(0x0284c7, 0.25),
  )
  matchPulseOrb.position.set(-0.53, 0.65, 0.05)
  matchPulseOrb.castShadow = true
  s1.add(matchPulseOrb)

  // Center: E-Wallet / Bank Mutation terminal
  const phone1 = new THREE.Group()
  phone1.position.set(0.14, 0.52, 0.08)
  const standBase = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.74, 0.08, 0.56, 3, 0.03)),
    clayMat(0xcbd5e1, 0.72),
  )
  standBase.position.y = 0.04
  standBase.castShadow = true
  phone1.add(standBase)
  const chassis = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.84, 1.12, 0.09, 4, 0.05)),
    clayMat(0x0f172a, 0.48, 0.12),
  )
  chassis.position.set(0, 0.64, 0.02)
  chassis.rotation.x = -0.3
  chassis.castShadow = true
  phone1.add(chassis)
  const screen = new THREE.Mesh(
    track(new THREE.PlaneGeometry(0.74, 1.0)),
    track(new THREE.MeshBasicMaterial({ map: phoneTexture })),
  )
  screen.position.set(0, 0.64, 0.068)
  screen.rotation.x = -0.3
  phone1.add(screen)
  s1.add(phone1)

  // Right: 2 neat locked green kitchen bento boxes
  addBoxStack(s1, track, clayMat, 1.14, 0.52, -0.02, [
    { body: 0x0369a1, lid: 0xe0f2fe, rot: 0.05 },
    { body: 0x166534, lid: 0xdcfce7, rot: -0.06 },
  ])

  // =========================================================================
  // SLIDE 02 · TAHAN RAWAN (Alert Receipt -> Padlock Barrier -> Safe Quota)
  // =========================================================================
  const s2 = new THREE.Group()
  addPlinth(s2, track, clayMat, '#faf5ec', '#efe6d6', 'rgba(180,83,9,0.08)', 0xe6dac6, 0xd97706)

  // Left: Soft crimson quarantine tray + tilted flagged receipt card
  const holdTray = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.18, 0.14, 1.38, 4, 0.05)),
    clayMat(0xfee2e2, 0.85),
  )
  holdTray.position.set(-1.08, 0.07, 0.06)
  holdTray.castShadow = true
  holdTray.receiveShadow = true
  s2.add(holdTray)

  const holdRim = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.06, 0.05, 0.08, 2, 0.02)),
    clayMat(0xdc2626, 0.6),
  )
  holdRim.position.set(-1.08, 0.15, 0.68)
  s2.add(holdRim)

  const alertCard = new THREE.Group()
  alertCard.position.set(-1.08, 0.64, 0.04)
  alertCard.rotation.z = -0.06
  alertCard.rotation.x = -0.18
  const cardBody = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.76, 0.96, 0.06, 3, 0.03)),
    track(new THREE.MeshStandardMaterial({ map: receiptAlertTex, roughness: 0.88 })),
  )
  cardBody.castShadow = true
  alertCard.add(cardBody)
  // Small amber warning triangle badge perched on top corner
  const warnCone = new THREE.Mesh(
    track(new THREE.ConeGeometry(0.16, 0.28, 3)),
    clayMat(0xf59e0b, 0.58),
  )
  warnCone.position.set(0.32, 0.44, 0.06)
  warnCone.rotation.y = Math.PI / 6
  warnCone.castShadow = true
  alertCard.add(warnCone)
  s2.add(alertCard)

  // Center: Chunky matte-clay protective barrier wall + animated padlock
  const barrierBase = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.34, 0.72, 2.25, 4, 0.07)),
    clayMat(0x1e293b, 0.72, 0.1),
  )
  barrierBase.position.set(0, 0.36, 0)
  barrierBase.castShadow = true
  barrierBase.receiveShadow = true
  s2.add(barrierBase)

  const barrierCap = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.4, 0.1, 2.32, 3, 0.04)),
    clayMat(0xfbbf24, 0.65),
  )
  barrierCap.position.set(0, 0.74, 0)
  barrierCap.castShadow = true
  s2.add(barrierCap)

  // Padlock mounted on top of barrier
  const lockGroup = new THREE.Group()
  lockGroup.position.set(0, 0.88, 0.25)
  const lockBody = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.54, 0.48, 0.26, 4, 0.06)),
    clayMat(0xb91c1c, 0.62),
  )
  lockBody.position.y = 0.2
  lockBody.castShadow = true
  lockGroup.add(lockBody)
  const keyhole = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 16)),
    clayMat(0xffffff, 0.4),
  )
  keyhole.rotation.x = Math.PI / 2
  keyhole.position.set(0, 0.22, 0.13)
  lockGroup.add(keyhole)
  const lockShackle = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.16, 0.045, 12, 24, Math.PI)),
    clayMat(0xe2e8f0, 0.45, 0.25),
  )
  lockShackle.position.set(0, 0.42, 0)
  lockShackle.castShadow = true
  lockGroup.add(lockShackle)
  s2.add(lockGroup)

  // Right: Calm protected green tray + 3 intact bento boxes
  const safeTray = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.22, 0.14, 1.48, 4, 0.05)),
    clayMat(0xdcfce7, 0.85),
  )
  safeTray.position.set(1.06, 0.07, -0.02)
  safeTray.castShadow = true
  safeTray.receiveShadow = true
  s2.add(safeTray)

  addBoxStack(s2, track, clayMat, 1.06, 0.14, -0.02, [
    { body: 0x0369a1, lid: 0xe0f2fe, rot: 0.03 },
    { body: 0x15803d, lid: 0xf0fdf4, rot: -0.05 },
    { body: 0x166534, lid: 0xdcfce7, rot: 0.04 },
  ])

  // =========================================================================
  // SLIDE 03 · KENDALI PEMILIK (Stylized Clay Owner Figurine + Console Desk)
  // =========================================================================
  const s3 = new THREE.Group()
  addPlinth(s3, track, clayMat, '#eef7f1', '#dfece5', 'rgba(22,101,52,0.08)', 0xcfe2d7, 0x166534)

  // Stylized Matte-Clay Culinary Owner Figurine standing calmly behind the control desk
  const owner = new THREE.Group()
  owner.position.set(-0.1, 0, -0.56)

  // Legs / dark slate shoes grounded on plinth
  const baseApron = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.68, 0.72, 0.44, 4, 0.14)),
    clayMat(0x1e293b, 0.85),
  )
  baseApron.position.y = 0.36
  baseApron.castShadow = true
  owner.add(baseApron)

  // Upper torso (warm slate shirt + dark charcoal apron bib)
  const torso = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.76, 0.64, 0.46, 5, 0.18)),
    clayMat(0x334155, 0.84),
  )
  torso.position.y = 0.94
  torso.castShadow = true
  owner.add(torso)

  const apronBib = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.46, 0.56, 0.1, 3, 0.04)),
    clayMat(0x0f172a, 0.82),
  )
  apronBib.position.set(0, 0.92, 0.22)
  owner.add(apronBib)

  // Owner Head group (gentle breathing nod)
  const ownerHead = new THREE.Group()
  ownerHead.position.set(0, 1.54, 0.02)
  const head = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.32, 24, 24)),
    clayMat(0xecc29d, 0.78),
  )
  head.castShadow = true
  ownerHead.add(head)

  // Hair cap & neat bun (Indonesian culinary owner silhouette)
  const hairCap = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.335, 22, 18, 0, Math.PI * 2, 0, Math.PI * 0.58)),
    clayMat(0x1e293b, 0.88),
  )
  hairCap.position.set(0, 0.04, -0.03)
  hairCap.rotation.x = -0.25
  ownerHead.add(hairCap)
  const hairBun = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.14, 16, 16)),
    clayMat(0x1e293b, 0.88),
  )
  hairBun.position.set(0, 0.08, -0.32)
  ownerHead.add(hairBun)
  // Friendly minimalist eyes
  const eyeMat = clayMat(0x0f172a, 0.35)
  const eyeL = new THREE.Mesh(track(new THREE.SphereGeometry(0.03, 10, 10)), eyeMat)
  eyeL.position.set(-0.1, -0.02, 0.295)
  const eyeR = eyeL.clone()
  eyeR.position.x = 0.1
  ownerHead.add(eyeL, eyeR)
  owner.add(ownerHead)

  // Right gesturing arm poised cleanly above the green approval button
  const ownerArm = new THREE.Group()
  ownerArm.position.set(0.42, 1.04, 0.14)
  const armMesh = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.18, 0.46, 0.18, 4, 0.08)),
    clayMat(0x334155, 0.84),
  )
  armMesh.position.set(0.02, -0.14, 0.18)
  armMesh.rotation.x = -0.92
  armMesh.castShadow = true
  ownerArm.add(armMesh)
  const handMesh = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.09, 14, 14)),
    clayMat(0xecc29d, 0.78),
  )
  handMesh.position.set(0.02, -0.25, 0.38)
  ownerArm.add(handMesh)
  owner.add(ownerArm)
  s3.add(owner)

  // Foreground Oak Owner Approval Desk
  const desk3 = new THREE.Mesh(
    track(new RoundedBoxGeometry(3.2, 0.44, 1.18, 4, 0.08)),
    clayMat(0xf8fafc, 0.86),
  )
  desk3.position.set(0, 0.22, 0.48)
  desk3.castShadow = true
  desk3.receiveShadow = true
  s3.add(desk3)

  const desk3Top = new THREE.Mesh(
    track(new RoundedBoxGeometry(3.32, 0.12, 1.28, 4, 0.05)),
    clayMat(0xdeb992, 0.78),
  )
  desk3Top.position.set(0, 0.48, 0.48)
  desk3Top.castShadow = true
  desk3Top.receiveShadow = true
  s3.add(desk3Top)

  // Desktop Approval Console Screen (3 SAH · 1 DITAHAN)
  const consoleBody = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.14, 0.74, 0.1, 4, 0.04)),
    clayMat(0x0f172a, 0.5, 0.12),
  )
  consoleBody.position.set(-0.68, 0.85, 0.26)
  consoleBody.rotation.x = -0.22
  consoleBody.castShadow = true
  s3.add(consoleBody)
  const consoleScreen = new THREE.Mesh(
    track(new THREE.PlaneGeometry(1.02, 0.62)),
    track(new THREE.MeshBasicMaterial({ map: consoleTex })),
  )
  consoleScreen.position.set(-0.68, 0.85, 0.312)
  consoleScreen.rotation.x = -0.22
  s3.add(consoleScreen)

  // Tactile chunky clay Approve & Hold buttons aligned directly below owner's hand
  const approveBtn = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.42, 0.15, 0.36, 4, 0.06)),
    clayMat(0x16a34a, 0.58),
  )
  approveBtn.position.set(0.34, 0.61, 0.42)
  approveBtn.castShadow = true
  s3.add(approveBtn)

  const holdBtn = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.34, 0.13, 0.32, 4, 0.05)),
    clayMat(0xd97706, 0.62),
  )
  holdBtn.position.set(0.8, 0.6, 0.46)
  holdBtn.castShadow = true
  s3.add(holdBtn)

  // Warm ceramic coffee mug & confirmed bento box on right edge
  const mug = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.12, 0.105, 0.24, 18)),
    clayMat(0xfff7ed, 0.74),
  )
  mug.position.set(1.22, 0.66, 0.64)
  mug.castShadow = true
  s3.add(mug)
  const coffee = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.095, 0.095, 0.02, 16)),
    clayMat(0x78350f, 0.45),
  )
  coffee.position.set(1.22, 0.775, 0.64)
  s3.add(coffee)

  addBoxStack(s3, track, clayMat, 1.06, 0.0, -0.56, [
    { body: 0x0369a1, lid: 0xe0f2fe, rot: 0.08 },
    { body: 0x166534, lid: 0xdcfce7, rot: -0.04 },
    { body: 0x15803d, lid: 0xf0fdf4, rot: 0.05 },
  ])

  s2.visible = false
  s3.visible = false

  return {
    groups: [s1, s2, s3],
    receiptPaper,
    matchPulseOrb,
    alertCard,
    lockShackle,
    ownerHead,
    ownerArm,
    approveBtn,
    phoneCanvas,
    phoneTexture,
    updateMode: (nextMode, slide) => {
      drawMutationScreen(phoneCanvas, nextMode, slide)
      phoneTexture.needsUpdate = true
    },
  }
}
