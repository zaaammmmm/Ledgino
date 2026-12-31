export interface WorkflowScenario {
  id: 'defisit-semu' | 'kuota-penuh' | 'klaim-ganda'
  num: string
  kicker: string
  title: string
  summary: string
  outcome: string
}

export const WORKFLOW_SCENARIOS: WorkflowScenario[] = [
  {
    id: 'defisit-semu',
    num: '01',
    kicker: 'Struk editan',
    title: 'Saring struk palsu sebelum kuota terpotong.',
    summary:
      'Agen mencocokkan tiap foto struk ke mutasi bank dan langsung menahan klaim tanpa uang masuk.',
    outcome: '17/18 box sah aman · 1 struk fiktif ditahan',
  },
  {
    id: 'kuota-penuh',
    num: '02',
    kicker: 'Kuota penuh',
    title: 'Pindahkan pesanan sah ke kloter berikutnya.',
    summary:
      'Saat pesanan sah melampaui stok pagi, agen menyiapkan usulan geser ke kloter sore yang masih longgar.',
    outcome: '15 box kloter pagi · 5 box geser ke sore',
  },
  {
    id: 'klaim-ganda',
    num: '03',
    kicker: 'Klaim ganda',
    title: 'Blokir bukti transfer yang dikirim ulang.',
    summary:
      'Satu mutasi bank dikunci untuk pengirim pertama sehingga foto transfer yang dikirim ulang otomatis ditolak.',
    outcome: 'Pengirim pertama sah · Klaim ulang diblokir',
  },
]
