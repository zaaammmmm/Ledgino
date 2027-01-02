import type { AgentTraceEvent, PreviewShowcaseResponse } from '../types/api'

export interface PreviewOrderSnapshot {
  id: string
  sender_display_name: string
  sender_phone_masked: string
  source_label: 'WhatsApp' | 'Inbox Web'
  received_clock: string
  box_qty: number
  menu_slot: string
  message_text: string
  claimed_amount_idr: number
  claimed_reference_code: string
  wallet_label: string
  status: 'HOLD_VERIFICATION' | 'ALLOCATED'
  visual_anomaly_note?: string
}

export interface PreviewCatalogSlot {
  po_slot: string
  slot_label: string
  menu_name: string
  unit_price_idr: number
  quota_total: number
  quota_allocated: number
}

export const PREVIEW_DEFAULT_CHECK_PROMPT =
  'Periksa semua pesanan masuk, cocokkan foto bukti transfer ke mutasi e-wallet, dan tahan struk yang selisih atau tidak cocok.'

/**
 * Exact Scenario A customer chats & mutations seeded by backend/src/demo.rs
 * so `/preview` mirrors what judges see right after signing in to `/dashboard`.
 */
export const PREVIEW_SCENARIO_A_ORDERS: PreviewOrderSnapshot[] = [
  {
    id: 'demo-a1',
    sender_display_name: 'Budi Santoso',
    sender_phone_masked: '62812****0101',
    source_label: 'WhatsApp',
    received_clock: '08:12',
    box_qty: 8,
    menu_slot: 'Nasi Kebuli Ayam · Sabtu Pagi',
    message_text:
      'Halo Bu, saya pesan 8 box Nasi Kebuli Ayam untuk Sabtu Pagi ya. Ini bukti transfer Rp 350.000.',
    claimed_amount_idr: 350000,
    claimed_reference_code: 'GPY-2027-FAKE01',
    wallet_label: 'GoPay',
    status: 'HOLD_VERIFICATION',
    visual_anomaly_note: 'Font nominal berbeda tipis dari tanggal transaksi',
  },
  {
    id: 'demo-a2',
    sender_display_name: 'Ibu Ratna',
    sender_phone_masked: '62813****0202',
    source_label: 'WhatsApp',
    received_clock: '08:15',
    box_qty: 6,
    menu_slot: 'Nasi Kebuli Ayam · Sabtu Pagi',
    message_text:
      'Bu Sari, pesan 6 box Kebuli Ayam Sabtu Pagi, sambal dipisah ya. Sudah transfer Rp 270.000.',
    claimed_amount_idr: 270000,
    claimed_reference_code: 'GPY-2027-OK01',
    wallet_label: 'GoPay',
    status: 'ALLOCATED',
  },
  {
    id: 'demo-a3',
    sender_display_name: 'Pak Hendra',
    sender_phone_masked: '62857****0303',
    source_label: 'Inbox Web',
    received_clock: '08:25',
    box_qty: 6,
    menu_slot: 'Nasi Kebuli Ayam · Sabtu Pagi',
    message_text:
      'Pesan 6 box Nasi Kebuli Ayam Sabtu Pagi untuk arisan RT. Transfer lunas Rp 270.000.',
    claimed_amount_idr: 270000,
    claimed_reference_code: 'SPY-2027-OK02',
    wallet_label: 'ShopeePay',
    status: 'ALLOCATED',
  },
  {
    id: 'demo-a4',
    sender_display_name: 'Mbak Nadia',
    sender_phone_masked: '62819****0404',
    source_label: 'WhatsApp',
    received_clock: '08:40',
    box_qty: 5,
    menu_slot: 'Nasi Kebuli Ayam · Sabtu Pagi',
    message_text:
      'Assalamualaikum Bu, ikut PO 5 box Kebuli Ayam Sabtu Pagi ya. Bukti bayar Rp 225.000 terlampir.',
    claimed_amount_idr: 225000,
    claimed_reference_code: 'DNA-2027-OK03',
    wallet_label: 'DANA',
    status: 'ALLOCATED',
  },
]

export const PREVIEW_SCENARIO_A_SLOTS: PreviewCatalogSlot[] = [
  {
    po_slot: 'SABTU_PAGI',
    slot_label: 'Sabtu Pagi',
    menu_name: 'Nasi Kebuli Ayam',
    unit_price_idr: 45000,
    quota_total: 18,
    quota_allocated: 17,
  },
  {
    po_slot: 'SABTU_SORE',
    slot_label: 'Sabtu Sore',
    menu_name: 'Nasi Kebuli Ayam',
    unit_price_idr: 45000,
    quota_total: 15,
    quota_allocated: 0,
  },
  {
    po_slot: 'MINGGU_PAGI',
    slot_label: 'Minggu Pagi',
    menu_name: 'Dimsum Mentai Isi 8',
    unit_price_idr: 38000,
    quota_total: 20,
    quota_allocated: 0,
  },
]

export const FALLBACK_SHOWCASE: PreviewShowcaseResponse = {
  label: '[DATA SINTETIS DEMO]',
  scenario_title:
    'Skenario A: Defisit semu Sabtu Pagi & penyaringan struk bermasalah',
  summary:
    'Stok Nasi Kebuli Ayam kloter Sabtu Pagi tersisa 18 box sementara 4 chat masuk dengan total 25 box. Satu pesanan (8 box) melampirkan foto struk yang tidak tercatat di mutasi e-wallet.',
  replan_highlight:
    'Permintaan awal 25 box melebihi stok 18 box. Agen menunda pemotongan kuota untuk mencocokkan seluruh mutasi e-wallet lebih dulu, sehingga 17 box pembeli sah aman penuh (sisa 1 box) dan klaim 8 box ditahan 1-per-1.',
  metrics: {
    steps_taken: 5,
    max_steps: 6,
    total_tokens: 1842,
    quota_total: 18,
    quota_allocated: 17,
    held_orders: 1,
  },
  sample_trace: [
    {
      seq: 1,
      timestamp: '2026-12-27T08:07:55Z',
      event_type: 'RUN_STARTED',
      step: 1,
      summary:
        'Memulai rekonsiliasi kloter SABTU_PAGI untuk stok Kebuli Ayam (18 box).',
    },
    {
      seq: 2,
      timestamp: '2026-12-27T08:07:59Z',
      event_type: 'TOOL_CALL',
      step: 2,
      tool_name: 'verify_bank_mutation',
      summary:
        'Memeriksa mutasi e-wallet terhadap 4 referensi struk pada antrean.',
    },
    {
      seq: 3,
      timestamp: '2026-12-27T08:08:03Z',
      event_type: 'REPLAN',
      step: 3,
      summary:
        'Re-plan adaptif: permintaan 25 box melebihi stok 18 box; tunda pemotongan kuota hingga seluruh struk dicocokkan dengan mutasi e-wallet.',
    },
    {
      seq: 4,
      timestamp: '2026-12-27T08:08:07Z',
      event_type: 'PROPOSAL_QUEUED',
      step: 4,
      tool_name: 'propose_fraud_hold_and_report',
      summary:
        'Menahan 1 pesanan (8 box) tanpa mutasi e-wallet ke gerbang verifikasi 1-per-1.',
    },
    {
      seq: 5,
      timestamp: '2026-12-27T08:08:12Z',
      event_type: 'PROPOSAL_QUEUED',
      step: 5,
      tool_name: 'propose_confirm_and_allocate',
      summary:
        'Mengantrekan alokasi 17 box untuk 3 pesanan sah menuju persetujuan pemilik.',
    },
  ],
  sample_fraud_comparison: {
    sender_display_name: 'Budi Santoso [SINTETIS]',
    sender_phone_masked: '62812****0101',
    claimed_amount_idr: 350000,
    claimed_reference_code: 'GPY-2027-FAKE01',
    mutation_match_status: 'UNVERIFIED_MUTATION',
    discrepancy_evidence:
      'Nominal Rp 350.000 dengan referensi GPY-2027-FAKE01 tidak ditemukan pada mutasi masuk e-wallet usaha sepanjang jendela waktu kloter.',
  },
  sample_audit_diff: {
    decision_type: 'APPROVED_WITH_EDIT',
    agent_original_payload: {
      allocated_qty: 7,
      kitchen_note: 'Kloter Sabtu Pagi standar',
    },
    human_final_payload: {
      allocated_qty: 6,
      kitchen_note: 'Kloter Sabtu Pagi, sambal dipisah',
    },
    human_edit_diff: {
      allocated_qty: '7 -> 6',
      kitchen_note: 'ditambahkan catatan sambal dipisah',
    },
  },
}

export const PREVIEW_EVENT_LABELS: Record<AgentTraceEvent['event_type'], string> = {
  RUN_STARTED: 'Mulai Rekonsiliasi',
  THINKING: 'Analisis Antrean',
  REPLAN: 'Adaptasi Rencana (Re-plan)',
  TOOL_CALL: 'Pemanggilan Tool',
  TOOL_RESULT: 'Hasil Pemeriksaan',
  PROPOSAL_QUEUED: 'Usulan ke Pemilik',
  RUN_FINISHED: 'Rekonsiliasi Selesai',
  RUN_FAILED: 'Pemeriksaan Terhenti',
}

export const PREVIEW_PAYLOAD_FIELD_LABELS: Record<string, string> = {
  allocated_qty: 'Jumlah Kuota',
  offered_qty: 'Kuota Ditawarkan',
  kitchen_note: 'Catatan Dapur',
  po_slot: 'Kloter Masak',
  reply_draft: 'Draf Balasan',
}
