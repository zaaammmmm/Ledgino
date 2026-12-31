import * as THREE from 'three'

export type TrackDisposable = <T extends { dispose: () => void }>(item: T) => T

export interface KitchenMaterials {
  slateBaseMat: THREE.MeshStandardMaterial
  wallTileMat: THREE.MeshStandardMaterial
  floorMat: THREE.MeshStandardMaterial
  wallCreamMat: THREE.MeshStandardMaterial
  cabinetMat: THREE.MeshStandardMaterial
  cabinetDoorMat: THREE.MeshStandardMaterial
  oakMat: THREE.MeshStandardMaterial
  cuttingBoardMat: THREE.MeshStandardMaterial
  darkMetalMat: THREE.MeshStandardMaterial
  steelMat: THREE.MeshStandardMaterial
  brassMat: THREE.MeshStandardMaterial
  potBlueMat: THREE.MeshStandardMaterial
  terracottaMat: THREE.MeshStandardMaterial
  herbGreenMat: THREE.MeshStandardMaterial
  stemMat: THREE.MeshStandardMaterial
  kraftMat: THREE.MeshStandardMaterial
  ovenGlowMat: THREE.MeshStandardMaterial
  steamMat: THREE.MeshStandardMaterial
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

export function createKitchenMaterials(
  track: TrackDisposable,
): KitchenMaterials {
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

  return {
    slateBaseMat: clay('#243044', 0.86),
    wallTileMat: track(
      new THREE.MeshStandardMaterial({
        map: tileWallTex,
        roughness: 0.84,
        metalness: 0.02,
      }),
    ),
    floorMat: track(
      new THREE.MeshStandardMaterial({
        map: floorTex,
        roughness: 0.86,
        metalness: 0.02,
      }),
    ),
    wallCreamMat: clay('#f6f8fb', 0.88),
    cabinetMat: clay('#d8e2ec', 0.82),
    cabinetDoorMat: clay('#eaf0f6', 0.84),
    oakMat: clay('#d8bd9c', 0.84),
    cuttingBoardMat: clay('#c8a67e', 0.84),
    darkMetalMat: clay('#1e293b', 0.55, 0.35),
    steelMat: clay('#b6c4d4', 0.35, 0.72),
    brassMat: clay('#cba268', 0.32, 0.78),
    potBlueMat: clay('#0369a1', 0.75),
    terracottaMat: clay('#c47052', 0.84),
    herbGreenMat: clay('#4d9468', 0.86),
    stemMat: clay('#78573f', 0.9),
    kraftMat: clay('#e1ccb1', 0.86),
    ovenGlowMat: track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#f6d29c'),
        emissive: new THREE.Color('#e29a48'),
        emissiveIntensity: 0.55,
        roughness: 0.4,
      }),
    ),
    steamMat: track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#ffffff'),
        roughness: 0.96,
        transparent: true,
        opacity: 0.8,
      }),
    ),
  }
}
