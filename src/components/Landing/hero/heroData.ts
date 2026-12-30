export interface StageNode {
  id: string
  num: string
  title: string
  subLines: string[]
  targetHash: string
  briefIndex: number
  u0: number
  u1: number
  v0: number
  v1: number
  h: number
  palette: {
    top: string
    left: string
    right: string
    topGrad: [string, string]
    leftGrad: [string, string]
    rightGrad: [string, string]
    rimLight: string
    pad: string
    padStroke: string
    inkTop: string
    inkSide: string
    cellFill: string
    cellLit: string
  }
  variant: 'receipt' | 'ledger' | 'gate' | 'quota' | 'decision'
}

export interface HeroBrief {
  tag: string
  code: string
  slot: string
  tone: 'risk' | 'safe' | 'wait' | 'info'
  claimAmount: string
  claimDetail: string
  bankResult: string
  bankDetail: string
  verdict: string
  stageIndex: number
}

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

export const STAGE_NODES: StageNode[] = [
  {
    id: 'struk',
    num: '01',
    title: 'Struk',
    subLines: ['FOTO BAYAR', 'BACA NOMINAL'],
    targetHash: '#masalah',
    briefIndex: 0,
    u0: 0,
    u1: 2.9,
    v0: 0,
    v1: 2.5,
    h: 1.5,
    palette: {
      top: '#ffffff',
      left: '#dde5ee',
      right: '#b8c6d6',
      topGrad: ['#ffffff', '#eef3f8'],
      leftGrad: ['#e6edf5', '#c5d1df'],
      rightGrad: ['#becbd9', '#99aabe'],
      rimLight: 'rgba(255, 255, 255, 0.92)',
      pad: 'rgba(15, 23, 42, 0.045)',
      padStroke: 'rgba(15, 23, 42, 0.1)',
      inkTop: '#0f172a',
      inkSide: '#334155',
      cellFill: '#94a3b8',
      cellLit: '#0284c7',
    },
    variant: 'receipt',
  },
  {
    id: 'mutasi',
    num: '02',
    title: 'Mutasi',
    subLines: ['CEK UANG MASUK', 'COCOKKAN BANK'],
    targetHash: '#cara-kerja',
    briefIndex: 1,
    u0: 0,
    u1: 3.2,
    v0: -4.8,
    v1: -2.1,
    h: 2.3,
    palette: {
      top: '#38bdf8',
      left: '#0369a1',
      right: '#075985',
      topGrad: ['#67d1fb', '#1ba0df'],
      leftGrad: ['#0b76b4', '#054c78'],
      rightGrad: ['#075585', '#033556'],
      rimLight: 'rgba(224, 242, 254, 0.72)',
      pad: 'rgba(3, 105, 161, 0.09)',
      padStroke: 'rgba(3, 105, 161, 0.18)',
      inkTop: '#082032',
      inkSide: '#e0f2fe',
      cellFill: '#7dd3fc',
      cellLit: '#ffffff',
    },
    variant: 'ledger',
  },
  {
    id: 'risiko',
    num: '03',
    title: 'Risiko',
    subLines: ['TAHAN SELISIH', 'CEGAH GANDA'],
    targetHash: '#alur-verifikasi',
    briefIndex: 2,
    u0: 4.9,
    u1: 8.2,
    v0: -4.2,
    v1: -1.6,
    h: 1.5,
    palette: {
      top: '#fcd34d',
      left: '#d97706',
      right: '#92400e',
      topGrad: ['#fde077', '#f0b62a'],
      leftGrad: ['#de870e', '#a95b05'],
      rightGrad: ['#a35607', '#713803'],
      rimLight: 'rgba(255, 251, 235, 0.78)',
      pad: 'rgba(217, 119, 6, 0.09)',
      padStroke: 'rgba(217, 119, 6, 0.2)',
      inkTop: '#1c1917',
      inkSide: '#fffbeb',
      cellFill: '#fde68a',
      cellLit: '#ef4444',
    },
    variant: 'gate',
  },
  {
    id: 'kuota',
    num: '04',
    title: 'Kuota Dapur',
    subLines: ['STOK 18 BOX', 'KUNCI PORSI'],
    targetHash: '#cara-kerja',
    briefIndex: 3,
    u0: 4.8,
    u1: 9.0,
    v0: -10.0,
    v1: -6.3,
    h: 2.9,
    palette: {
      top: '#4ade80',
      left: '#15803d',
      right: '#166534',
      topGrad: ['#5cd991', '#27b368'],
      leftGrad: ['#1c8d4c', '#116031'],
      rightGrad: ['#146b38', '#0a4422'],
      rimLight: 'rgba(240, 253, 244, 0.68)',
      pad: 'rgba(22, 101, 52, 0.09)',
      padStroke: 'rgba(22, 101, 52, 0.18)',
      inkTop: '#052e16',
      inkSide: '#f0fdf4',
      cellFill: '#86efac',
      cellLit: '#dcfce7',
    },
    variant: 'quota',
  },
  {
    id: 'keputusan',
    num: '05',
    title: 'Keputusan',
    subLines: ['SETUJUI CEPAT', 'ATAU TINJAU'],
    targetHash: '#alur-verifikasi',
    briefIndex: 4,
    u0: 10.6,
    u1: 13.4,
    v0: -9.5,
    v1: -6.3,
    h: 1.8,
    palette: {
      top: '#334155',
      left: '#1e293b',
      right: '#0b1220',
      topGrad: ['#475569', '#253244'],
      leftGrad: ['#233042', '#101826'],
      rightGrad: ['#141d2c', '#060a12'],
      rimLight: 'rgba(226, 232, 240, 0.35)',
      pad: 'rgba(15, 23, 42, 0.08)',
      padStroke: 'rgba(15, 23, 42, 0.16)',
      inkTop: '#f8fafc',
      inkSide: '#cbd5e1',
      cellFill: '#475569',
      cellLit: '#38bdf8',
    },
    variant: 'decision',
  },
]

export const HERO_BRIEFS: HeroBrief[] = [
  {
    tag: 'STRUK MASUK',
    code: 'TRF-2027-IN08',
    slot: 'SABTU_PAGI',
    tone: 'info',
    claimAmount: 'Rp 350.000',
    claimDetail: '8 box · Kebuli Ayam',
    bankResult: 'Menunggu cek',
    bankDetail: 'Nominal dibaca dari foto',
    verdict: 'Diteruskan ke pencocokan mutasi bank',
    stageIndex: 0,
  },
  {
    tag: 'COCOK BANK',
    code: 'TRF-2027-OK12',
    slot: 'SABTU_PAGI',
    tone: 'safe',
    claimAmount: 'Rp 270.000',
    claimDetail: '6 box · Kebuli Ayam',
    bankResult: 'Rp 270.000',
    bankDetail: 'Kredit masuk cocok',
    verdict: 'Mutasi cocok · Lanjut ke kuota dapur',
    stageIndex: 1,
  },
  {
    tag: 'SELISIH MUTASI',
    code: 'TRF-2027-FAKE01',
    slot: 'SABTU_PAGI',
    tone: 'risk',
    claimAmount: 'Rp 350.000',
    claimDetail: '8 box · Kebuli Ayam',
    bankResult: 'Tidak ditemukan',
    bankDetail: '0 mutasi kredit cocok',
    verdict: 'Ditahan 1-per-1 · Kuota sah aman',
    stageIndex: 2,
  },
  {
    tag: 'KUOTA PENUH',
    code: 'TRF-2027-VALID09',
    slot: 'MINGGU_PAGI',
    tone: 'info',
    claimAmount: 'Rp 225.000',
    claimDetail: '20 box valid / stok 15',
    bankResult: 'Rp 225.000',
    bankDetail: 'Slot utama penuh',
    verdict: 'Usul geser 5 box ke MINGGU_SORE',
    stageIndex: 3,
  },
  {
    tag: 'SIAP PUTUSKAN',
    code: 'TRF-2027-DUP03',
    slot: 'KLOTER PO',
    tone: 'wait',
    claimAmount: 'Rp 210.000',
    claimDetail: '5 box · klaim ganda',
    bankResult: 'Sudah diklaim',
    bankDetail: '1 mutasi, 2 pengirim',
    verdict: 'Pemilik tinjau 1-per-1 · Bundel IASC',
    stageIndex: 4,
  },
]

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

// Wide architectural floor tiles filling the entire 1400×580 hero canvas + 3-tier tinted station zones (aifordevs.org pattern)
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

      // Outer halo rings (broad soft zone around each station + satellite flank)
      if (u >= -2 && u <= 7 && v >= -2 && v <= 4) fill = '#f1f5f9'
      if (u >= -2 && u <= 4 && v >= -9 && v <= -1) fill = '#eef8ff'
      if (u >= 3 && u <= 9 && v >= -6 && v <= 0) fill = '#fffbeb'
      if (u >= 0 && u <= 10 && v >= -12 && v <= -5) fill = '#effdf4'
      if (u >= 9 && u <= 15 && v >= -13 && v <= -5) fill = '#f1f5f9'

      // Satellite trail strips (mid tint underneath satellite clusters & intake belt)
      if (u >= 3 && u <= 7 && v >= 0 && v <= 2) fill = '#e8eef5'
      if (u >= -1 && u <= 3 && v >= -8 && v <= -6) fill = '#e0f2fe'
      if (u >= 1 && u <= 4 && v >= -11 && v <= -9) fill = '#dcfce7'
      if (u >= 9 && u <= 14 && v >= -12 && v <= -10) fill = '#e2e8f0'

      // Core station zones (1 tile wider than each block on all sides)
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

// Paired glowing floor-tile pulses leading into each satellite cluster right before its mechanical press
export const FLOOR_PULSE_TILES: FloorPulseTile[] = [
  // Behind 02 Mutasi -> 3 blue satellite cubes
  { d: tileDiamond(0, -6), fill: '#7dd3fc', delay: '0.2s' },
  { d: tileDiamond(1, -6), fill: '#7dd3fc', delay: '0.35s' },
  { d: tileDiamond(2, -6), fill: '#7dd3fc', delay: '0.5s' },
  { d: tileDiamond(0, -7), fill: '#38bdf8', delay: '0.35s' },
  { d: tileDiamond(1, -7), fill: '#38bdf8', delay: '0.55s' },
  { d: tileDiamond(2, -7), fill: '#38bdf8', delay: '0.75s' },

  // Beside 04 Kuota Dapur -> 2 green satellite cubes
  { d: tileDiamond(3, -10), fill: '#86efac', delay: '1.85s' },
  { d: tileDiamond(2, -10), fill: '#4ade80', delay: '2.0s' },
  { d: tileDiamond(1, -10), fill: '#4ade80', delay: '2.2s' },

  // Above 05 Keputusan -> 4 outgoing decision cubes
  { d: tileDiamond(10, -10), fill: '#94a3b8', delay: '3.25s' },
  { d: tileDiamond(11, -10), fill: '#7dd3fc', delay: '3.45s' },
  { d: tileDiamond(12, -10), fill: '#94a3b8', delay: '3.65s' },
  { d: tileDiamond(13, -10), fill: '#fcd34d', delay: '3.85s' },
  { d: tileDiamond(10, -11), fill: '#64748b', delay: '3.4s' },
  { d: tileDiamond(11, -11), fill: '#38bdf8', delay: '3.6s' },
  { d: tileDiamond(12, -11), fill: '#64748b', delay: '3.8s' },
  { d: tileDiamond(13, -11), fill: '#fbbf24', delay: '4.0s' },
]

// Continuous unbroken conveyor polyline through all 5 station interiors
// (prevents visual disconnection when any block lifts -9px on hover)
const RAIL_POINTS = [
  iso(1.45, 1.25, 0.06),
  iso(1.45, -3.1, 0.06),
  iso(6.55, -3.1, 0.06),
  iso(6.55, -7.8, 0.06),
  iso(12.0, -7.8, 0.06),
]

export const RAIL_FULL_PATH = `M ${RAIL_POINTS.map(([x, y]) => `${x} ${y}`).join(' L ')}`

// 4 scroll-drawn trace legs + multi-cube conveyor streams (3 staggered cubes per leg = 12 active cubes)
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

// True 3D isometric intake treadmill slab feeding into 01 Struk (u: 1.8..6.75, v: 1.46..2.16, h: 0.14)
export const BELT_U0 = 1.8
export const BELT_U1 = 6.75
export const BELT_V0 = 1.46
export const BELT_V1 = 2.16
export const BELT_H = 0.14
export const BELT_SLAT_US = [3.15, 3.55, 3.95, 4.35, 4.75, 5.15, 5.55, 5.95, 6.35]

// 5 staggered receipt cubes rising physically at tail roller and marching solid (opacity: 1) into 01 Struk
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

// Exact 3D portal + belt-deck occlusion clipPath (slices flush at 01 Struk wall & belt tail floor, zero opacity fade)
export const PORTAL_L_BOT = iso(2.9, 2.09, BELT_H)
export const PORTAL_L_TOP = iso(2.9, 2.09, BELT_H + 0.56)
export const PORTAL_R_TOP = iso(2.9, 1.53, BELT_H + 0.56)
export const PORTAL_R_BOT = iso(2.9, 1.53, BELT_H)
export const TAIL_L_BOT = iso(6.67, 2.09, BELT_H)
export const TAIL_R_BOT = iso(6.67, 1.53, BELT_H)

// Grounded auxiliary isometric satellite cubes with exact aifordevs.org mechanical floor-press cadence
export const FLOOR_CUBES: FloorCube[] = [
  // Mini bank-statement stacks cleanly behind 02 Mutasi (3 cubes, staggered press wave)
  { u: 0.25, v: -7.35, size: 0.56, h: 0.58, top: '#bae6fd', left: '#0284c7', right: '#075985', pressDelay: '0.35s' },
  { u: 1.22, v: -7.35, size: 0.56, h: 0.88, top: '#7dd3fc', left: '#0369a1', right: '#0c4a6e', pressDelay: '0.55s' },
  { u: 2.2, v: -7.35, size: 0.56, h: 0.48, top: '#e0f2fe', left: '#38bdf8', right: '#0284c7', pressDelay: '0.75s' },

  // Kitchen quota box stacks cleanly left-above 04 Kuota Dapur (2 stacks, staggered press wave)
  { u: 1.22, v: -10.35, size: 0.58, h: 0.7, top: '#86efac', left: '#16a34a', right: '#166534', pressDelay: '2.0s' },
  { u: 2.22, v: -10.35, size: 0.58, h: 0.7, top: '#4ade80', left: '#15803d', right: '#14532d', pressDelay: '2.25s' },

  // Outgoing decision cubes cleanly above 05 Keputusan (4 spaced cubes, staggered press wave)
  { u: 10.22, v: -11.45, size: 0.54, h: 0.56, top: '#475569', left: '#1e293b', right: '#0b1220', pressDelay: '3.4s' },
  { u: 11.2, v: -11.45, size: 0.54, h: 0.56, top: '#38bdf8', left: '#0369a1', right: '#0c4a6e', pressDelay: '3.6s' },
  { u: 12.18, v: -11.45, size: 0.54, h: 0.56, top: '#475569', left: '#1e293b', right: '#0b1220', pressDelay: '3.8s' },
  { u: 13.16, v: -11.45, size: 0.54, h: 0.56, top: '#fcd34d', left: '#d97706', right: '#92400e', pressDelay: '4.0s' },
]

// Painter's algorithm draw order: back (lowest u+v) -> front (highest u+v)
export const DRAW_ORDER = [1, 3, 0, 2, 4]
