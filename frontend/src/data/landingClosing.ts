export interface ClosingDemoTile {
  id: string
  u: number
  v: number
  label: string
  sub: string
  category: string
  meta: string
  summary: string
  tone: 'safe' | 'risk' | 'wait' | 'info'
  top: string
  left: string
  right: string
  activeTop: string
  activeLeft: string
  activeRight: string
  ink: string
  activeInk: string
}

// 4 cohesive pastel-to-vivid tile palettes inside the dark tray (painter's order u + v ascending)
const MINT = {
  top: '#a7f3d0',
  left: '#34d399',
  right: '#10b981',
  activeTop: '#22c55e',
  activeLeft: '#15803d',
  activeRight: '#166534',
  ink: '#064e3b',
  activeInk: '#ffffff',
}

const AMBER = {
  top: '#fde68a',
  left: '#fbbf24',
  right: '#d97706',
  activeTop: '#f59e0b',
  activeLeft: '#b45309',
  activeRight: '#92400e',
  ink: '#451a03',
  activeInk: '#ffffff',
}

const CORAL = {
  top: '#fecaca',
  left: '#f87171',
  right: '#dc2626',
  activeTop: '#dc2626',
  activeLeft: '#991b1b',
  activeRight: '#7f1d1d',
  ink: '#450a0a',
  activeInk: '#ffffff',
}

const ICE = {
  top: '#e0f2fe',
  left: '#7dd3fc',
  right: '#0284c7',
  activeTop: '#ffffff',
  activeLeft: '#94a3b8',
  activeRight: '#64748b',
  ink: '#082f49',
  activeInk: '#0f172a',
}

export const CLOSING_DEMO_TILES: readonly ClosingDemoTile[] = [
  {
    id: 'mutasi-01',
    u: 0,
    v: 0,
    label: 'MUTASI',
    sub: '07:56',
    category: 'Mutasi bank',
    meta: 'SABTU_PAGI · 07:56',
    summary:
      'Agen menarik mutasi kredit rekening usaha sebagai satu-satunya acuan uang masuk.',
    tone: 'safe',
    ...MINT,
  },
  {
    id: 'geser-02',
    u: 1,
    v: 0,
    label: 'GESER',
    sub: 'SORE',
    category: 'Kuota penuh',
    meta: 'MINGGU_PAGI · +5 BOX',
    summary:
      'Saat kloter pagi 15/15 penuh, 5 box pembeli sah disiapkan geser ke kloter sore.',
    tone: 'wait',
    ...AMBER,
  },
  {
    id: 'struk-03',
    u: 0,
    v: 1,
    label: 'STRUK',
    sub: '07:59',
    category: 'Struk masuk',
    meta: 'SABTU_PAGI · IBU RATNA',
    summary:
      'Foto bukti transfer Rp 270.000 terbaca otomatis beserta jumlah 6 box pesanan.',
    tone: 'info',
    ...ICE,
  },
  {
    id: 'kuota-04',
    u: 2,
    v: 0,
    label: 'KUOTA',
    sub: '17/18',
    category: 'Kuota aman',
    meta: 'KLOTER PAGI · 18 BOX',
    summary:
      '17 box pembeli sah terlindungi penuh, 0 box bocor ke pesanan fiktif, sisa 1 box utuh.',
    tone: 'safe',
    ...MINT,
  },
  {
    id: 'cocok-05',
    u: 1,
    v: 1,
    label: 'COCOK',
    sub: '6 BOX',
    category: 'Mutasi cocok',
    meta: 'PAK HENDRA · RP 270RB',
    summary:
      'Nominal foto struk cocok dengan kredit bank dan langsung masuk daftar siap setujui.',
    tone: 'safe',
    ...MINT,
  },
  {
    id: 'cek-06',
    u: 0,
    v: 2,
    label: 'CEK',
    sub: 'BANK',
    category: 'Verifikasi bank',
    meta: 'OTOMATIS · < 3 DETIK',
    summary:
      'Setiap foto struk dari chat dibandingkan ke mutasi rekening sebelum menyentuh kuota.',
    tone: 'info',
    ...ICE,
  },
  {
    id: 'ganda-07',
    u: 3,
    v: 0,
    label: 'GANDA',
    sub: 'REF 8841',
    category: 'Klaim ganda',
    meta: 'REF-8841 · 2 PENGIRIM',
    summary:
      'Foto bukti transfer yang dikirim ulang langsung ditolak karena mutasi sudah terkunci.',
    tone: 'wait',
    ...AMBER,
  },
  {
    id: 'sore-08',
    u: 2,
    v: 1,
    label: 'KLOTER',
    sub: '5/12',
    category: 'Kloter sore',
    meta: 'MINGGU_SORE · TERSEDIA',
    summary:
      'Draf alokasi pindah kloter disiapkan agen lengkap dengan pesan konfirmasi pembeli.',
    tone: 'wait',
    ...AMBER,
  },
  {
    id: 'sah-09',
    u: 1,
    v: 2,
    label: 'SAH',
    sub: '5 BOX',
    category: 'Pesanan sah',
    meta: 'MBAK NADIA · RP 225RB',
    summary:
      'Pembeli sah yang sudah transfer tetap mendapat slot tanpa tergeser pesanan fiktif.',
    tone: 'safe',
    ...MINT,
  },
  {
    id: 'selisih-10',
    u: 0,
    v: 3,
    label: 'SELISIH',
    sub: 'RP 0',
    category: 'Struk editan',
    meta: 'WAJIB 1-PER-1 · 8 BOX',
    summary:
      'Struk editan Rp 350.000 tanpa mutasi masuk langsung ditahan sebelum memotong kuota pesanan.',
    tone: 'risk',
    ...CORAL,
  },
  {
    id: 'draf-11',
    u: 3,
    v: 1,
    label: 'BALAS',
    sub: 'DRAF',
    category: 'Draf balasan',
    meta: 'SIAP KIRIM CHAT',
    summary:
      'Agen menyiapkan draf konfirmasi sopan untuk pesanan yang perlu dicek ulang.',
    tone: 'wait',
    ...AMBER,
  },
  {
    id: 'tahan-12',
    u: 2,
    v: 2,
    label: 'TAHAN',
    sub: '1×1',
    category: 'Karantina selisih',
    meta: 'TANPA SETUJU MASSAL',
    summary:
      'Pesanan bermasalah tidak pernah bisa disetujui massal dan wajib diperiksa 1-per-1.',
    tone: 'risk',
    ...CORAL,
  },
  {
    id: 'bukti-13',
    u: 1,
    v: 3,
    label: 'BUKTI',
    sub: 'PDF',
    category: 'Berkas bukti',
    meta: 'BUNDEL LAPORAN IASC',
    summary:
      'Perbandingan foto struk dan catatan mutasi dirangkum rapi menjadi berkas bukti PDF.',
    tone: 'safe',
    ...MINT,
  },
  {
    id: 'kunci-14',
    u: 3,
    v: 2,
    label: 'KUNCI',
    sub: 'AMAN',
    category: 'Kunci kuota',
    meta: 'SETUJUI SEKALIGUS',
    summary:
      'Pesanan yang mutasinya cocok dapat dikoreksi porsinya lalu dikunci ke antrean masak.',
    tone: 'safe',
    ...MINT,
  },
  {
    id: 'rekap-15',
    u: 2,
    v: 3,
    label: 'REKAP',
    sub: 'DAPUR',
    category: 'Rekap dapur',
    meta: 'KLOTER PAGI · SIAP MASAK',
    summary:
      'Daftar produksi dapur hanya memuat pesanan sah yang sudah disetujui pemilik.',
    tone: 'info',
    ...ICE,
  },
  {
    id: 'pemilik-16',
    u: 3,
    v: 3,
    label: 'PEMILIK',
    sub: 'PUTUS',
    category: 'Kendali akhir',
    meta: 'KEPUTUSAN PEMILIK',
    summary:
      'Agen bekerja di belakang menyiapkan usulan; keputusan akhir selalu di tangan pemilik.',
    tone: 'wait',
    ...AMBER,
  },
]
