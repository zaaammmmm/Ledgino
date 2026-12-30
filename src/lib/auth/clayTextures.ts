import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

export type AuthVisualMode = 'masuk' | 'daftar'

export interface ClaySceneRefs {
  groups: [THREE.Group, THREE.Group, THREE.Group]
  receiptPaper: THREE.Mesh
  matchPulseOrb: THREE.Mesh
  alertCard: THREE.Group
  lockShackle: THREE.Mesh
  ownerHead: THREE.Group
  ownerArm: THREE.Group
  approveBtn: THREE.Mesh
  phoneCanvas: HTMLCanvasElement
  phoneTexture: THREE.CanvasTexture
  updateMode: (mode: AuthVisualMode, slide: number) => void
}

export type TrackFn = <T extends { dispose: () => void }>(item: T) => T

export type ClayMatFn = (
  hex: number,
  roughness?: number,
  metalness?: number,
) => THREE.MeshStandardMaterial

export function createFloorTileTexture(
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

export function drawMutationScreen(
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

export function createReceiptPaperTexture(isAlert: boolean): THREE.CanvasTexture {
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

export function createOwnerConsoleTexture(): THREE.CanvasTexture {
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

export function addBoxStack(
  parent: THREE.Group,
  track: TrackFn,
  clayMat: ClayMatFn,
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

export function addPlinth(
  parent: THREE.Group,
  track: TrackFn,
  clayMat: ClayMatFn,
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

  const trim = new THREE.Mesh(
    track(new RoundedBoxGeometry(2.9, 0.05, 0.04, 2, 0.02)),
    clayMat(trimHex, 0.62),
  )
  trim.position.set(0, -0.06, 1.62)
  parent.add(trim)
}
