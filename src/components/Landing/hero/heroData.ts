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

function makeFloorGridLines() {
  const lines: Array<{ x1: number; y1: number; x2: number; y2: number }> = []
  for (let u = -2; u <= 16; u += 1.5) {
    const [x1, y1] = iso(u, -13, 0)
    const [x2, y2] = iso(u, 6, 0)
    lines.push({ x1, y1, x2, y2 })
  }
  for (let v = -13; v <= 6; v += 1.5) {
    const [x1, y1] = iso(-2, v, 0)
    const [x2, y2] = iso(16, v, 0)
    lines.push({ x1, y1, x2, y2 })
  }
  return lines
}

export const FLOOR_GRID = makeFloorGridLines()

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

// 5 staggered receipt cubes riding on top of the 3D belt (z = BELT_H) straight into 01 Struk
export const INTAKE_START_U = 6.02
export const INTAKE_END_U = 2.35
export const INTAKE_V = 1.55
export const INTAKE_SIZE = 0.52
export const INTAKE_H = 0.45
export const INTAKE_FLOW_DX = Math.round((INTAKE_END_U - INTAKE_START_U) * UX * 10) / 10
export const INTAKE_FLOW_DY = Math.round((INTAKE_END_U - INTAKE_START_U) * UY * 10) / 10

export const INTAKE_CUBES = [
  { top: '#ffffff', left: '#cbd5e1', right: '#94a3b8', delay: 0 },
  { top: '#e0f2fe', left: '#7dd3fc', right: '#0284c7', delay: -0.9 },
  { top: '#ffffff', left: '#cbd5e1', right: '#94a3b8', delay: -1.8 },
  { top: '#fef3c7', left: '#fbbf24', right: '#b45309', delay: -2.7 },
  { top: '#e0f2fe', left: '#7dd3fc', right: '#0284c7', delay: -3.6 },
]

// Exact 3D portal occlusion clipPath aligned with 01 Struk's right-front wall (u = 2.9, v = 1.53..2.09)
export const PORTAL_L_BOT = iso(2.9, 2.09, BELT_H)
export const PORTAL_L_TOP = iso(2.9, 2.09, BELT_H + 0.56)
export const PORTAL_R_TOP = iso(2.9, 1.53, BELT_H + 0.56)
export const PORTAL_R_BOT = iso(2.9, 1.53, BELT_H)

// Grounded auxiliary isometric cube stacks (no endless bounce; separated cleanly from block walls)
export const FLOOR_CUBES: FloorCube[] = [
  // Mini bank-statement stacks cleanly behind 02 Mutasi (3 cubes, spaced cleanly)
  { u: 0.4, v: -7.1, size: 0.54, h: 0.5, top: '#bae6fd', left: '#0284c7', right: '#075985' },
  { u: 1.35, v: -7.1, size: 0.54, h: 0.85, top: '#7dd3fc', left: '#0369a1', right: '#0c4a6e' },
  { u: 2.3, v: -7.1, size: 0.54, h: 0.42, top: '#e0f2fe', left: '#38bdf8', right: '#0284c7' },

  // Kitchen quota box stacks cleanly left-above 04 Kuota Dapur (2 separated stacks, zero corner overlap)
  { u: 1.35, v: -10.35, size: 0.58, h: 0.66, top: '#86efac', left: '#16a34a', right: '#166534' },
  { u: 2.35, v: -10.35, size: 0.58, h: 0.66, top: '#4ade80', left: '#15803d', right: '#14532d' },

  // Outgoing decision cubes cleanly above 05 Keputusan (4 spaced cubes: 3 verified + 1 held review)
  { u: 10.2, v: -11.4, size: 0.5, h: 0.48, top: '#475569', left: '#1e293b', right: '#0b1220' },
  { u: 11.05, v: -11.4, size: 0.5, h: 0.48, top: '#38bdf8', left: '#0369a1', right: '#0c4a6e' },
  { u: 11.9, v: -11.4, size: 0.5, h: 0.48, top: '#475569', left: '#1e293b', right: '#0b1220' },
  { u: 12.75, v: -11.4, size: 0.5, h: 0.48, top: '#fcd34d', left: '#d97706', right: '#92400e' },
]

// Painter's algorithm draw order: back (lowest u+v) -> front (highest u+v)
export const DRAW_ORDER = [1, 3, 0, 2, 4]
