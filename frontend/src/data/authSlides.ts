export interface AuthSlide {
  titleLine1: string
  titleLine2: string
  caption: string
  accent: string
  chip: string
  metric: string
}

export const AUTH_SLIDES: readonly AuthSlide[] = [
  {
    titleLine1: 'Cocokkan Struk.',
    titleLine2: 'Kunci Kuota Dapur.',
    caption:
      'Baca foto bukti transfer dan cocokkan mutasi e-wallet sebelum bahan segar terlanjur dimasak.',
    accent: '#38bdf8',
    chip: '01 · Cek Mutasi',
    metric: '17 / 18 box sah',
  },
  {
    titleLine1: 'Tahan Selisih.',
    titleLine2: 'Tetap Tenang.',
    caption:
      'Pesanan tanpa mutasi masuk otomatis dipisahkan ke gerbang tinjau 1-per-1 beserta bukti.',
    accent: '#fbbf24',
    chip: '02 · Tahan Rawan',
    metric: '1 struk ditahan',
  },
  {
    titleLine1: 'Keputusan Akhir',
    titleLine2: 'Tetap di Pemilik.',
    caption:
      'Agen menyiapkan usulan alokasi kloter harian; persetujuan final selalu di tangan Anda.',
    accent: '#34d399',
    chip: '03 · Kendali Pemilik',
    metric: '0 porsi terbuang',
  },
] as const
