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
    title: 'Kuota Pesanan',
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
    verdict: 'Mutasi cocok · Lanjut ke kuota pesanan',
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
