export interface ProblemLayer {
  id: string
  num: string
  shortLabel: string
  title: string
  summary: string
  panelBg: string
  panelFg: string
  panelMuted: string
  panelDivider: string
  isDarkPanel: boolean
  activeDot: string
  slab: {
    topActive: [string, string]
    leftActive: [string, string]
    rightActive: [string, string]
    topIdle: [string, string]
    leftIdle: string
    rightIdle: string
  }
  chips: Array<{ label: string; value: string }>
  measureText: string
}

export const PROBLEM_LAYERS: ProblemLayer[] = [
  {
    id: 'struk-masuk',
    num: '01',
    shortLabel: 'Struk Masuk',
    title: 'Struk Masuk',
    summary:
      'Puluhan foto bukti transfer datang bersamaan di chat menjelang tutup PO tanpa sempat dicocokkan satu per satu.',
    panelBg: '#bae6fd',
    panelFg: '#0b1220',
    panelMuted: '#1e3a5f',
    panelDivider: 'rgba(11, 18, 32, 0.2)',
    isDarkPanel: false,
    activeDot: '#38bdf8',
    slab: {
      topActive: ['#38bdf8', '#22b0f2'],
      leftActive: ['#0369a1', '#075985'],
      rightActive: ['#075985', '#0c4a6e'],
      topIdle: ['#f8fafc', '#f1f5f9'],
      leftIdle: '#e2e8f0',
      rightIdle: '#cbd5e1',
    },
    chips: [
      { label: 'Foto tanpa cek mutasi', value: '04' },
      { label: 'Tangkapan layar editan', value: '01' },
    ],
    measureText: 'Nominal hanya dibaca dari gambar chat, bukan dari kredit bank.',
  },
  {
    id: 'kuota-terpotong',
    num: '02',
    shortLabel: 'Kuota Terpotong',
    title: 'Kuota Terpotong',
    summary:
      'Satu bukti transfer editan tanpa mutasi masuk terlanjur dicatat sebagai pesanan sah dan langsung memakan 8 box.',
    panelBg: '#fde077',
    panelFg: '#0f172a',
    panelMuted: '#5c3c00',
    panelDivider: 'rgba(15, 23, 42, 0.22)',
    isDarkPanel: false,
    activeDot: '#f59e0b',
    slab: {
      topActive: ['#fcd34d', '#f5b92a'],
      leftActive: ['#d97706', '#b45309'],
      rightActive: ['#b45309', '#92400e'],
      topIdle: ['#f8fafc', '#f1f5f9'],
      leftIdle: '#e2e8f0',
      rightIdle: '#cbd5e1',
    },
    chips: [
      { label: 'Klaim tanpa mutasi', value: 'Rp 350rb' },
      { label: 'Jatah dapur terpotong', value: '08 box' },
    ],
    measureText: 'Stok dapur berkurang sebelum uang benar-benar masuk rekening.',
  },
  {
    id: 'slot-hilang',
    num: '03',
    shortLabel: 'Slot Hilang',
    title: 'Slot Pelanggan Asli Hilang',
    summary:
      'Bahan segar terlanjur dimasak untuk pesanan fiktif sementara pembeli sah yang sudah transfer terpaksa ditolak.',
    panelBg: '#0b1220',
    panelFg: '#f8fafc',
    panelMuted: '#cbd5e1',
    panelDivider: 'rgba(248, 250, 252, 0.18)',
    isDarkPanel: true,
    activeDot: '#f87171',
    slab: {
      topActive: ['#f87171', '#ef4444'],
      leftActive: ['#dc2626', '#b91c1c'],
      rightActive: ['#b91c1c', '#991b1b'],
      topIdle: ['#f8fafc', '#f1f5f9'],
      leftIdle: '#e2e8f0',
      rightIdle: '#cbd5e1',
    },
    chips: [
      { label: 'Bahan fiktif terlanjur masak', value: '08 box' },
      { label: 'Pembeli sah tertolak', value: '05 box' },
    ],
    measureText: 'Biaya bahan hangus sekaligus omzet pelanggan asli melayang.',
  },
]

export const FIELD_EVIDENCE = {
  iasc: {
    source: 'OJK & IASC',
    period: '2024-2026',
    metric: '~800 ribu',
    metricUnit: 'Laporan penipuan',
    lossMetric: '> Rp 9,1 T',
    lossLabel: 'Total kerugian',
    detail: 'Skala kasus penipuan transaksi keuangan nasional yang tercatat di IASC.',
    blockedMetric: '> 790 ribu',
    blockedLabel: 'Rekening penipuan diblokir',
    blockedDetail: 'Rekening terkait penipuan yang telah ditindak sepanjang pencatatan IASC.',
    links: [{ label: 'iasc.ojk.go.id', href: 'https://iasc.ojk.go.id/' }],
  },
  biAspi: {
    source: 'BI & ASPI',
    period: '2024-2025',
    metric: 'Peringatan resmi',
    detail:
      'Imbauan waspada modus struk transfer editan pada pedagang kuliner saat antrean padat.',
    links: [
      { label: 'bi.go.id', href: 'https://www.bi.go.id/' },
      { label: 'aspi-indonesia.or.id', href: 'https://www.aspi-indonesia.or.id/' },
    ],
  },
  umkmCase: {
    source: 'PO Kuliner UMKM',
    period: '2024-2025',
    metric: 'Kerugian ganda',
    detail:
      'Bahan segar terlanjur dimasak untuk pesanan fiktif, sementara slot pembeli asli ikut tertutup.',
    impacts: [
      { label: 'Biaya bahan', note: 'Porsi fiktif terlanjur dimasak' },
      { label: 'Slot kuota', note: 'Pembeli sah gagal masuk kloter' },
    ],
  },
} as const

// Isometric diamond slab geometry (desktop viewBox 0 0 560 440; compact viewBox 228 18 312 408)
export const SLAB_CX = 376
export const SLAB_YS = [104, 214, 324] as const
export const SLAB_RX = 136
export const SLAB_RY = 76
export const SLAB_THICK = 16

export function diamondPts(cx: number, cy: number, rx: number, ry: number) {
  return `${cx},${cy - ry} ${cx + rx},${cy} ${cx},${cy + ry} ${cx - rx},${cy}`
}

// Local 30° isometric projection relative to a slab center (safe interior: u, v in [-4.3, 4.3])
export function sIso(
  cx: number,
  cy: number,
  u: number,
  v: number,
  z = 0,
): [number, number] {
  return [
    Math.round((cx + (u - v) * 15.4) * 10) / 10,
    Math.round((cy + (u + v) * 8.5 - z * 13.5) * 10) / 10,
  ]
}

export function pts(coords: Array<[number, number]>) {
  return coords.map(([x, y]) => `${x},${y}`).join(' ')
}

export function boxFaces(
  cx: number,
  cy: number,
  u0: number,
  u1: number,
  v0: number,
  v1: number,
  z0: number,
  z1: number,
) {
  const t0 = sIso(cx, cy, u0, v0, z1)
  const t1 = sIso(cx, cy, u1, v0, z1)
  const t2 = sIso(cx, cy, u1, v1, z1)
  const t3 = sIso(cx, cy, u0, v1, z1)
  const b1 = sIso(cx, cy, u1, v0, z0)
  const b2 = sIso(cx, cy, u1, v1, z0)
  const b3 = sIso(cx, cy, u0, v1, z0)
  return {
    top: pts([t0, t1, t2, t3]),
    left: pts([t3, t2, b2, b3]),
    right: pts([t2, t1, b1, b2]),
    ridge: pts([t3, t2, t1]),
  }
}

// Generates a realistic serrated-edge thermal paper receipt polygon in exact isometric plane
export function serratedReceiptPts(
  cx: number,
  cy: number,
  u0: number,
  u1: number,
  v0: number,
  v1: number,
  z: number,
  teeth = 6,
) {
  const out: Array<[number, number]> = []
  const step = (u1 - u0) / teeth
  for (let i = 0; i < teeth; i++) {
    out.push(sIso(cx, cy, u0 + i * step, v0, z))
    out.push(sIso(cx, cy, u0 + (i + 0.5) * step, v0 + 0.14, z))
  }
  out.push(sIso(cx, cy, u1, v0, z))
  for (let i = teeth; i > 0; i--) {
    out.push(sIso(cx, cy, u0 + i * step, v1, z))
    out.push(sIso(cx, cy, u0 + (i - 0.5) * step, v1 - 0.14, z))
  }
  out.push(sIso(cx, cy, u0, v1, z))
  return pts(out)
}
