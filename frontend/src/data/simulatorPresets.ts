export type SimulatorPresetKind = 'VALID' | 'MISMATCH'

export interface SimulatorPreset {
  kind: SimulatorPresetKind
  senderName: string
  senderPhone: string
  buyerMessage: string
  sampleReply: string
}

export const SIMULATOR_PRESETS: Record<SimulatorPresetKind, SimulatorPreset> = {
  VALID: {
    kind: 'VALID',
    senderName: 'Rina Kartika [DATA SINTETIS DEMO]',
    senderPhone: '6281200000101',
    buyerMessage:
      'Kak pesan Nasi Kebuli Ayam 6 box untuk PO Sabtu Pagi ya, sudah transfer Rp270.000 (ref REF-SBA-001).',
    sampleReply:
      'Halo Kak Rina, pesanan 6 box Nasi Kebuli Ayam (PO Sabtu Pagi) sudah cocok dengan mutasi Rp270.000. Kuota sudah kami kunci ya.',
  },
  MISMATCH: {
    kind: 'MISMATCH',
    senderName: 'Hendra Wijaya [DATA SINTETIS DEMO]',
    senderPhone: '6281200000103',
    buyerMessage:
      'Pesan cepat Nasi Kebuli Ayam 8 box PO Sabtu Pagi, ini struk transfer Rp360.000 ref REF-FAKE-999 tolong segera dimasak!',
    sampleReply:
      'Halo Pak Hendra, mohon maaf mutasi Rp360.000 (ref REF-FAKE-999) belum ditemukan di rekening kami. Mohon kirim ulang bukti transfer asli atau mutasi ya.',
  },
}
