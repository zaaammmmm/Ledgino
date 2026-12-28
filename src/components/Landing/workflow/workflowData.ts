export interface WorkflowScenario {
  id: 'defisit-semu' | 'kuota-penuh' | 'klaim-ganda'
  kicker: string
  title: string
  summary: string
  chips: Array<{
    tone: 'safe' | 'risk' | 'info'
    text: string
  }>
}

export const WORKFLOW_SCENARIOS: WorkflowScenario[] = [
  {
    id: 'defisit-semu',
    kicker: 'STRUK EDITAN',
    title: 'Saring struk palsu sebelum kuota terpotong.',
    summary:
      'Semua bukti transfer dicocokkan dulu ke mutasi bank. Struk tanpa uang masuk langsung dikarantina agar pesanan pembeli sah tetap terpenuhi.',
    chips: [
      { tone: 'safe', text: '17 / 18 box sah aman' },
      { tone: 'risk', text: '1 struk fiktif ditahan' },
    ],
  },
  {
    id: 'kuota-penuh',
    kicker: 'KUOTA PENUH',
    title: 'Pindahkan pesanan sah ke kloter berikutnya.',
    summary:
      'Saat seluruh transfer valid melebihi kapasitas pagi, Ledgino otomatis mencari kloter sore yang masih longgar dan menyiapkan tawaran geser untuk pemilik.',
    chips: [
      { tone: 'safe', text: '15 box masuk kloter pagi' },
      { tone: 'info', text: '5 box siap geser ke sore' },
    ],
  },
  {
    id: 'klaim-ganda',
    kicker: 'KLAIM GANDA',
    title: 'Blokir bukti transfer yang dikirim ulang.',
    summary:
      'Satu mutasi bank hanya berlaku untuk pengirim pertama. Begitu foto transfer yang sama dikirim nomor lain, sistem langsung mengunci klaim kedua.',
    chips: [
      { tone: 'safe', text: 'Pengirim pertama sah' },
      { tone: 'risk', text: 'Klaim ulang diblokir' },
    ],
  },
]
