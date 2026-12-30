import type { AgentTraceEvent, PreviewShowcaseResponse } from '../types/api'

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
  TOOL_CALL: 'Cek Mutasi E-Wallet',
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
