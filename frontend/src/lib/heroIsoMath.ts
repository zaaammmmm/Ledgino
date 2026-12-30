export interface FloorCube {
  u: number
  v: number
  size: number
  h: number
  top: string
  left: string
  right: string
  pressDelay: string
}

export interface FloorTileGroup {
  fill: string
  d: string
}

export interface FloorPulseTile {
  d: string
  fill: string
  delay: string
}

// Isometric projection constants (30° exact, positioned right of left-column cutouts)
const OX = 515
const OY = 370
const UX = 36
const UY = 20.8
const UZ = 32

export function iso(u: number, v: number, z = 0): [number, number] {
  return [
    Math.round((OX + (u - v) * UX) * 10) / 10,
    Math.round((OY + (u + v) * UY - z * UZ) * 10) / 10,
  ]
}

export function poly(pts: Array<[number, number]>) {
  return pts.map(([x, y]) => `${x},${y}`).join(' ')
}

function lerpPt(
  a: [number, number],
  b: [number, number],
  t: number,
): [number, number] {
  return [
    Math.round((a[0] + (b[0] - a[0]) * t) * 10) / 10,
    Math.round((a[1] + (b[1] - a[1]) * t) * 10) / 10,
  ]
}

function tileDiamond(u: number, v: number, inset = 0.055, corner = 0.24): string {
  const p0 = iso(u + inset, v + inset, 0)
  const p1 = iso(u + 1 - inset, v + inset, 0)
  const p2 = iso(u + 1 - inset, v + 1 - inset, 0)
  const p3 = iso(u + inset, v + 1 - inset, 0)

  const a0 = lerpPt(p0, p1, corner)
  const b0 = lerpPt(p1, p0, corner)
  const a1 = lerpPt(p1, p2, corner)
  const b1 = lerpPt(p2, p1, corner)
  const a2 = lerpPt(p2, p3, corner)
  const b2 = lerpPt(p3, p2, corner)
  const a3 = lerpPt(p3, p0, corner)
  const b3 = lerpPt(p0, p3, corner)

  return `M ${a0[0]} ${a0[1]} L ${b0[0]} ${b0[1]} Q ${p1[0]} ${p1[1]} ${a1[0]} ${a1[1]} L ${b1[0]} ${b1[1]} Q ${p2[0]} ${p2[1]} ${a2[0]} ${a2[1]} L ${b2[0]} ${b2[1]} Q ${p3[0]} ${p3[1]} ${a3[0]} ${a3[1]} L ${b3[0]} ${b3[1]} Q ${p0[0]} ${p0[1]} ${a0[0]} ${a0[1]} Z`
}

function buildFloorTileLayers(): FloorTileGroup[] {
  const buckets = new Map<string, string[]>()
  const addTile = (fill: string, u: number, v: number) => {
    const arr = buckets.get(fill)
    const d = tileDiamond(u, v)
    if (arr) arr.push(d)
    else buckets.set(fill, [d])
  }

  for (let u = -18; u <= 22; u++) {
    for (let v = -24; v <= 14; v++) {
      const [cx, cy] = iso(u + 0.5, v + 0.5, 0)
      if (cx < -90 || cx > 1490 || cy < -60 || cy > 640) continue

      let fill = (u + v) % 2 === 0 ? '#ffffff' : '#f7f9fc'

      if (u >= -2 && u <= 7 && v >= -2 && v <= 4) fill = '#f1f5f9'
      if (u >= -2 && u <= 4 && v >= -9 && v <= -1) fill = '#eef8ff'
      if (u >= 3 && u <= 9 && v >= -6 && v <= 0) fill = '#fffbeb'
      if (u >= 0 && u <= 10 && v >= -12 && v <= -5) fill = '#effdf4'
      if (u >= 9 && u <= 15 && v >= -13 && v <= -5) fill = '#f1f5f9'

      if (u >= 3 && u <= 7 && v >= 0 && v <= 2) fill = '#e8eef5'
      if (u >= -1 && u <= 3 && v >= -8 && v <= -6) fill = '#e0f2fe'
      if (u >= 1 && u <= 4 && v >= -11 && v <= -9) fill = '#dcfce7'
      if (u >= 9 && u <= 14 && v >= -12 && v <= -10) fill = '#e2e8f0'

      if (u >= -1 && u <= 3 && v >= -1 && v <= 3) fill = '#e2e8f0'
      if (u >= -1 && u <= 3 && v >= -6 && v <= -2) fill = '#cdebfd'
      if (u >= 4 && u <= 8 && v >= -5 && v <= -1) fill = '#fef0c7'
      if (u >= 4 && u <= 9 && v >= -11 && v <= -6) fill = '#ccf5dc'
      if (u >= 10 && u <= 14 && v >= -10 && v <= -6) fill = '#d6dfec'

      addTile(fill, u, v)
    }
  }

  return Array.from(buckets.entries()).map(([fill, paths]) => ({
    fill,
    d: paths.join(' '),
  }))
}

export const FLOOR_TILE_LAYERS = buildFloorTileLayers()

export const FLOOR_PULSE_TILES: FloorPulseTile[] = [
  { d: tileDiamond(0, -6), fill: '#7dd3fc', delay: '0.2s' },
  { d: tileDiamond(1, -6), fill: '#7dd3fc', delay: '0.35s' },
  { d: tileDiamond(2, -6), fill: '#7dd3fc', delay: '0.5s' },
  { d: tileDiamond(0, -7), fill: '#38bdf8', delay: '0.35s' },
  { d: tileDiamond(1, -7), fill: '#38bdf8', delay: '0.55s' },
  { d: tileDiamond(2, -7), fill: '#38bdf8', delay: '0.75s' },

  { d: tileDiamond(3, -10), fill: '#86efac', delay: '1.85s' },
  { d: tileDiamond(2, -10), fill: '#4ade80', delay: '2.0s' },
  { d: tileDiamond(1, -10), fill: '#4ade80', delay: '2.2s' },

  { d: tileDiamond(10, -10), fill: '#94a3b8', delay: '3.25s' },
  { d: tileDiamond(11, -10), fill: '#7dd3fc', delay: '3.45s' },
  { d: tileDiamond(12, -10), fill: '#94a3b8', delay: '3.65s' },
  { d: tileDiamond(13, -10), fill: '#fcd34d', delay: '3.85s' },
  { d: tileDiamond(10, -11), fill: '#64748b', delay: '3.4s' },
  { d: tileDiamond(11, -11), fill: '#38bdf8', delay: '3.6s' },
  { d: tileDiamond(12, -11), fill: '#64748b', delay: '3.8s' },
  { d: tileDiamond(13, -11), fill: '#fbbf24', delay: '4.0s' },
]

const RAIL_POINTS = [
  iso(1.45, 1.25, 0.06),
  iso(1.45, -3.1, 0.06),
  iso(6.55, -3.1, 0.06),
  iso(6.55, -7.8, 0.06),
  iso(12.0, -7.8, 0.06),
]

export const RAIL_FULL_PATH = `M ${RAIL_POINTS.map(([x, y]) => `${x} ${y}`).join(' L ')}`

export const TRACK_SEGMENTS = [
  {
    from: RAIL_POINTS[0],
    to: RAIL_POINTS[1],
    flowFrom: iso(1.45, 0.15, 0.1),
    flowTo: iso(1.45, -2.25, 0.1),
    cubeTop: '#ffffff',
    cubeLeft: '#cbd5e1',
    cubeRight: '#94a3b8',
  },
  {
    from: RAIL_POINTS[1],
    to: RAIL_POINTS[2],
    flowFrom: iso(3.05, -3.1, 0.1),
    flowTo: iso(5.05, -3.1, 0.1),
    cubeTop: '#7dd3fc',
    cubeLeft: '#0284c7',
    cubeRight: '#0369a1',
  },
  {
    from: RAIL_POINTS[2],
    to: RAIL_POINTS[3],
    flowFrom: iso(6.55, -4.05, 0.1),
    flowTo: iso(6.55, -6.45, 0.1),
    cubeTop: '#fde68a',
    cubeLeft: '#d97706',
    cubeRight: '#92400e',
  },
  {
    from: RAIL_POINTS[3],
    to: RAIL_POINTS[4],
    flowFrom: iso(8.85, -7.8, 0.1),
    flowTo: iso(10.75, -7.8, 0.1),
    cubeTop: '#86efac',
    cubeLeft: '#16a34a',
    cubeRight: '#166534',
  },
]

export const BELT_U0 = 1.8
export const BELT_U1 = 6.75
export const BELT_V0 = 1.46
export const BELT_V1 = 2.16
export const BELT_H = 0.14
export const BELT_SLAT_US = [3.15, 3.55, 3.95, 4.35, 4.75, 5.15, 5.55, 5.95, 6.35]

export const INTAKE_START_U = 6.08
export const INTAKE_END_U = 2.25
export const INTAKE_V = 1.55
export const INTAKE_SIZE = 0.52
export const INTAKE_H = 0.45
export const INTAKE_FLOW_DX = Math.round((INTAKE_END_U - INTAKE_START_U) * UX * 10) / 10
export const INTAKE_FLOW_DY = Math.round((INTAKE_END_U - INTAKE_START_U) * UY * 10) / 10

export const INTAKE_CUBES = [
  { top: '#ffffff', left: '#cbd5e1', right: '#94a3b8', delay: 0 },
  { top: '#e0f2fe', left: '#7dd3fc', right: '#0284c7', delay: -1.8 },
  { top: '#ffffff', left: '#cbd5e1', right: '#94a3b8', delay: -3.6 },
  { top: '#fef3c7', left: '#fbbf24', right: '#b45309', delay: -5.4 },
  { top: '#e0f2fe', left: '#7dd3fc', right: '#0284c7', delay: -7.2 },
]

export const PORTAL_L_BOT = iso(2.9, 2.09, BELT_H)
export const PORTAL_L_TOP = iso(2.9, 2.09, BELT_H + 0.56)
export const PORTAL_R_TOP = iso(2.9, 1.53, BELT_H + 0.56)
export const PORTAL_R_BOT = iso(2.9, 1.53, BELT_H)
export const TAIL_L_BOT = iso(6.67, 2.09, BELT_H)
export const TAIL_R_BOT = iso(6.67, 1.53, BELT_H)

export const FLOOR_CUBES: FloorCube[] = [
  { u: 0.25, v: -7.35, size: 0.56, h: 0.58, top: '#bae6fd', left: '#0284c7', right: '#075985', pressDelay: '0.35s' },
  { u: 1.22, v: -7.35, size: 0.56, h: 0.88, top: '#7dd3fc', left: '#0369a1', right: '#0c4a6e', pressDelay: '0.55s' },
  { u: 2.2, v: -7.35, size: 0.56, h: 0.48, top: '#e0f2fe', left: '#38bdf8', right: '#0284c7', pressDelay: '0.75s' },

  { u: 1.22, v: -10.35, size: 0.58, h: 0.7, top: '#86efac', left: '#16a34a', right: '#166534', pressDelay: '2.0s' },
  { u: 2.22, v: -10.35, size: 0.58, h: 0.7, top: '#4ade80', left: '#15803d', right: '#14532d', pressDelay: '2.25s' },

  { u: 10.22, v: -11.45, size: 0.54, h: 0.56, top: '#475569', left: '#1e293b', right: '#0b1220', pressDelay: '3.4s' },
  { u: 11.2, v: -11.45, size: 0.54, h: 0.56, top: '#38bdf8', left: '#0369a1', right: '#0c4a6e', pressDelay: '3.6s' },
  { u: 12.18, v: -11.45, size: 0.54, h: 0.56, top: '#475569', left: '#1e293b', right: '#0b1220', pressDelay: '3.8s' },
  { u: 13.16, v: -11.45, size: 0.54, h: 0.56, top: '#fcd34d', left: '#d97706', right: '#92400e', pressDelay: '4.0s' },
]

export const DRAW_ORDER = [1, 3, 0, 2, 4]
