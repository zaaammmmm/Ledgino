import type { ScenarioTag, WorkspaceStateResponse } from '../types/api'

const SCENARIO_A_MOCK: WorkspaceStateResponse = {
  active_scenario: 'SCENARIO_A',
  stocks: [
    {
      id: 'stk-sabtu-pagi',
      sku_code: 'KBL-AYM-SP',
      menu_name: 'Nasi Kebuli Ayam',
      category: 'Makanan Berat',
      po_slot: 'SABTU_PAGI',
      unit_price_idr: 45000,
      quota_total: 18,
      quota_allocated: 17,
      quota_remaining: 1,
      updated_at: '2026-12-27T08:12:00Z',
    },
    {
      id: 'stk-sabtu-sore',
      sku_code: 'KBL-AYM-SS',
      menu_name: 'Nasi Kebuli Ayam',
      category: 'Makanan Berat',
      po_slot: 'SABTU_SORE',
      unit_price_idr: 45000,
      quota_total: 15,
      quota_allocated: 9,
      quota_remaining: 6,
      updated_at: '2026-12-27T08:12:00Z',
    },
    {
      id: 'stk-minggu-pagi',
      sku_code: 'DMS-MNT-MP',
      menu_name: 'Dimsum Mentai Isi 8',
      category: 'Camilan & Dimsum',
      po_slot: 'MINGGU_PAGI',
      unit_price_idr: 38000,
      quota_total: 20,
      quota_allocated: 12,
      quota_remaining: 8,
      updated_at: '2026-12-27T08:12:00Z',
    },
  ],
  chats: [
    {
      id: 'chat-a1',
      source_channel: 'META_WA',
      external_message_id: 'wamid.demo.a1',
      sender_phone_masked: '62812****0101',
      sender_display_name: 'Budi Santoso [SINTETIS]',
      message_text:
        'Halo Bu, saya pesan 8 box Nasi Kebuli Ayam untuk Sabtu Pagi ya. Ini bukti transfer Rp 350.000.',
      has_receipt_image: true,
      receipt_sha256: 'demo-sha-a1',
      extracted_receipt_cache: {
        claimed_amount_idr: 350000,
        claimed_sender_name: 'Budi Santoso',
        claimed_reference_code: 'TRF-2027-FAKE01',
        claimed_timestamp: '2026-12-27T07:55:00Z',
        visual_anomaly_notes: 'Font nominal berbeda tipis dari tanggal transaksi',
      },
      processing_status: 'HOLD_VERIFICATION',
      received_at: '2026-12-27T07:56:00Z',
    },
    {
      id: 'chat-a2',
      source_channel: 'META_WA',
      external_message_id: 'wamid.demo.a2',
      sender_phone_masked: '62813****0202',
      sender_display_name: 'Ibu Ratna [SINTETIS]',
      message_text:
        'Bu Sari, pesan 6 box Kebuli Ayam Sabtu Pagi, sambal dipisah ya. Sudah transfer Rp 270.000.',
      has_receipt_image: true,
      receipt_sha256: 'demo-sha-a2',
      extracted_receipt_cache: {
        claimed_amount_idr: 270000,
        claimed_sender_name: 'Ratna Kusuma',
        claimed_reference_code: 'TRF-2027-OK01',
        claimed_timestamp: '2026-12-27T07:58:00Z',
        visual_anomaly_notes: null,
      },
      processing_status: 'ALLOCATED',
      received_at: '2026-12-27T07:59:00Z',
    },
    {
      id: 'chat-a3',
      source_channel: 'WEB_SIMULATOR',
      external_message_id: 'sim.demo.a3',
      sender_phone_masked: '62857****0303',
      sender_display_name: 'Pak Hendra [SINTETIS]',
      message_text:
        'Pesan 6 box Nasi Kebuli Ayam Sabtu Pagi untuk arisan RT. Transfer lunas Rp 270.000.',
      has_receipt_image: true,
      receipt_sha256: 'demo-sha-a3',
      extracted_receipt_cache: {
        claimed_amount_idr: 270000,
        claimed_sender_name: 'Hendra Wijaya',
        claimed_reference_code: 'TRF-2027-OK02',
        claimed_timestamp: '2026-12-27T08:02:00Z',
        visual_anomaly_notes: null,
      },
      processing_status: 'ALLOCATED',
      received_at: '2026-12-27T08:03:00Z',
    },
    {
      id: 'chat-a4',
      source_channel: 'META_WA',
      external_message_id: 'wamid.demo.a4',
      sender_phone_masked: '62819****0404',
      sender_display_name: 'Mbak Nadia [SINTETIS]',
      message_text:
        'Assalamualaikum Bu, ikut PO 5 box Kebuli Ayam Sabtu Pagi ya. Bukti bayar Rp 225.000 terlampir.',
      has_receipt_image: true,
      receipt_sha256: 'demo-sha-a4',
      extracted_receipt_cache: {
        claimed_amount_idr: 225000,
        claimed_sender_name: 'Nadia Putri',
        claimed_reference_code: 'TRF-2027-OK03',
        claimed_timestamp: '2026-12-27T08:05:00Z',
        visual_anomaly_notes: null,
      },
      processing_status: 'AWAITING_APPROVAL',
      received_at: '2026-12-27T08:06:00Z',
    },
  ],
  mutations: [
    {
      id: 'mut-01',
      reference_code: 'GPY-2027-OK01',
      sender_bank_name: 'GoPay [SINTETIS]',
      sender_account_masked: '0813****0202',
      amount_idr: 270000,
      mutation_time: '2026-12-27T07:58:12Z',
      raw_description: 'GOPAY MASUK RATNA KUSUMA',
      claimed_by_chat_id: 'chat-a2',
    },
    {
      id: 'mut-02',
      reference_code: 'SPY-2027-OK02',
      sender_bank_name: 'ShopeePay [SINTETIS]',
      sender_account_masked: '0857****0303',
      amount_idr: 270000,
      mutation_time: '2026-12-27T08:02:20Z',
      raw_description: 'SHOPEEPAY MASUK HENDRA WIJAYA',
      claimed_by_chat_id: 'chat-a3',
    },
    {
      id: 'mut-03',
      reference_code: 'DNA-2027-OK03',
      sender_bank_name: 'DANA [SINTETIS]',
      sender_account_masked: '0819****0404',
      amount_idr: 225000,
      mutation_time: '2026-12-27T08:05:08Z',
      raw_description: 'DANA MASUK NADIA PUTRI',
      claimed_by_chat_id: null,
    },
  ],
  pending_approvals: [
    {
      id: 'apr-high-1',
      agent_run_id: 'run-demo-a',
      chat_id: 'chat-a1',
      matched_mutation_id: null,
      target_stock_id: 'stk-sabtu-pagi',
      risk_level: 'HIGH',
      tool_name: 'propose_fraud_hold_and_report',
      agent_proposed_payload: {
        anomaly_category: 'UNVERIFIED_MUTATION',
        claimed_amount_idr: 350000,
        discrepancy_evidence:
          'Nominal Rp 350.000 dengan kode referensi TRF-2027-FAKE01 tidak ditemukan di catatan mutasi kredit masuk.',
        draft_hold_reply:
          'Halo Pak Budi, terima kasih sudah memesan. Kami belum menemukan mutasi masuk sebesar Rp 350.000 (ref TRF-2027-FAKE01) di e-wallet kami. Mohon kirim ulang mutasi atau bukti transfer asli agar pesanan bisa kami lanjutkan.',
      },
      agent_reasoning:
        'Permintaan 8 box tidak memiliki mutasi masuk yang cocok. Tahan sementara agar tidak memotong kuota pelanggan sah.',
      approval_status: 'PENDING',
      created_at: '2026-12-27T08:08:10Z',
      decided_at: null,
    },
    {
      id: 'apr-med-1',
      agent_run_id: 'run-demo-a',
      chat_id: 'chat-a4',
      matched_mutation_id: 'mut-03',
      target_stock_id: 'stk-sabtu-pagi',
      risk_level: 'MEDIUM',
      tool_name: 'propose_confirm_and_allocate',
      agent_proposed_payload: {
        allocated_qty: 5,
        kitchen_note: 'Sabtu Pagi standar',
        draft_reply_message:
          'Halo Mbak Nadia, transfer Rp 225.000 sudah masuk dan cocok. Pesanan 5 box Nasi Kebuli Ayam untuk Sabtu Pagi kami catat ya.',
      },
      agent_reasoning:
        'Mutasi Rp 225.000 (TRF-2027-OK03) cocok dan belum diklaim. Kuota Sabtu Pagi mencukupi.',
      approval_status: 'PENDING',
      created_at: '2026-12-27T08:08:12Z',
      decided_at: null,
    },
  ],
  kitchen_tickets: [
    {
      stock_id: 'stk-sabtu-pagi',
      sku_code: 'KBL-AYM-SP',
      menu_name: 'Nasi Kebuli Ayam',
      po_slot: 'SABTU_PAGI',
      confirmed_qty: 12,
      quota_total: 18,
      orders: [
        {
          chat_id: 'chat-a2',
          sender_display_name: 'Ibu Ratna [SINTETIS]',
          sender_phone_masked: '62813****0202',
          allocated_qty: 6,
          kitchen_note: 'Sambal dipisah',
          executed_at: '2026-12-27T08:10:00Z',
        },
        {
          chat_id: 'chat-a3',
          sender_display_name: 'Pak Hendra [SINTETIS]',
          sender_phone_masked: '62857****0303',
          allocated_qty: 6,
          kitchen_note: 'Untuk arisan RT, kirim pukul 08.30',
          executed_at: '2026-12-27T08:10:05Z',
        },
      ],
    },
  ],
  audit_logs: [
    {
      id: 'aud-01',
      approval_id: 'apr-done-1',
      agent_run_id: 'run-demo-a',
      chat_id: 'chat-a2',
      decision_type: 'APPROVED_WITH_EDIT',
      agent_original_payload: {
        allocated_qty: 6,
        kitchen_note: 'Standar',
      },
      human_final_payload: {
        allocated_qty: 6,
        kitchen_note: 'Sambal dipisah',
      },
      human_edit_diff: {
        kitchen_note: 'Standar -> Sambal dipisah',
      },
      outbound_channel: 'META_WA',
      outbound_delivery_status: 'SENT',
      outbound_payload_log: {
        to_masked: '62813****0202',
        body: 'Pesanan 6 box Nasi Kebuli Ayam (sambal dipisah) untuk Sabtu Pagi sudah terkonfirmasi.',
      },
      iasc_pdf_ready: false,
      executed_at: '2026-12-27T08:10:00Z',
    },
    {
      id: 'aud-02',
      approval_id: 'apr-done-2',
      agent_run_id: 'run-demo-a',
      chat_id: 'chat-a3',
      decision_type: 'APPROVED_AS_IS',
      agent_original_payload: {
        allocated_qty: 6,
        kitchen_note: 'Untuk arisan RT, kirim pukul 08.30',
      },
      human_final_payload: {
        allocated_qty: 6,
        kitchen_note: 'Untuk arisan RT, kirim pukul 08.30',
      },
      human_edit_diff: {},
      outbound_channel: 'WEB_SIMULATOR',
      outbound_delivery_status: 'SIMULATOR_LOGGED',
      outbound_payload_log: {
        to_masked: '62857****0303',
        body: 'Pesanan 6 box Nasi Kebuli Ayam untuk Sabtu Pagi sudah tercatat.',
      },
      iasc_pdf_ready: false,
      executed_at: '2026-12-27T08:10:05Z',
    },
  ],
  latest_run: {
    id: 'run-demo-a',
    goal_prompt:
      'Rekonsiliasi seluruh pesanan kloter SABTU_PAGI: periksa bukti transfer terhadap mutasi e-wallet, cegah struk tidak cocok memotong kuota, lalu ajukan alokasi yang valid.',
    scenario_tag: 'SCENARIO_A',
    run_status: 'AWAITING_HUMAN',
    steps_taken: 5,
    tool_calls_count: 8,
    prompt_tokens: 1320,
    completion_tokens: 522,
    total_tokens: 1842,
    replan_triggered: true,
    started_at: '2026-12-27T08:07:55Z',
    finished_at: '2026-12-27T08:08:12Z',
    trace_events: [
      {
        seq: 1,
        timestamp: '2026-12-27T08:07:55Z',
        event_type: 'RUN_STARTED',
        step: 1,
        summary: 'Membaca 4 pesan masuk dan memeriksa kuota Sabtu Pagi (18 box).',
      },
      {
        seq: 2,
        timestamp: '2026-12-27T08:07:59Z',
        event_type: 'TOOL_CALL',
        step: 2,
        tool_name: 'inspect_receipt_image',
        summary: 'Membaca nominal dan kode referensi dari 4 foto bukti transfer.',
      },
      {
        seq: 3,
        timestamp: '2026-12-27T08:08:03Z',
        event_type: 'REPLAN',
        step: 3,
        summary:
          'Permintaan awal 25 box melebihi stok 18 box. Agen menunda penolakan dan mencocokkan semua struk ke catatan e-wallet lebih dulu.',
      },
      {
        seq: 4,
        timestamp: '2026-12-27T08:08:07Z',
        event_type: 'TOOL_RESULT',
        step: 4,
        tool_name: 'verify_bank_mutation',
        summary:
          '3 pesanan (17 box) cocok mutasi e-wallet; 1 pesanan (8 box, TRF-2027-FAKE01) tidak ditemukan di mutasi.',
      },
      {
        seq: 5,
        timestamp: '2026-12-27T08:08:12Z',
        event_type: 'PROPOSAL_QUEUED',
        step: 5,
        tool_name: 'propose_fraud_hold_and_report',
        summary:
          'Menyiapkan 1 item verifikasi risiko tinggi dan 1 alokasi valid di halaman Perlu Dicek.',
      },
    ],
  },
}

const SCENARIO_B_MOCK: WorkspaceStateResponse = {
  ...SCENARIO_A_MOCK,
  active_scenario: 'SCENARIO_B',
  stocks: [
    {
      id: 'stk-minggu-pagi',
      sku_code: 'DMS-MNT-MP',
      menu_name: 'Dimsum Mentai Isi 8',
      category: 'Camilan & Dimsum',
      po_slot: 'MINGGU_PAGI',
      unit_price_idr: 38000,
      quota_total: 15,
      quota_allocated: 15,
      quota_remaining: 0,
      updated_at: '2026-12-27T09:00:00Z',
    },
    {
      id: 'stk-minggu-sore',
      sku_code: 'DMS-MNT-MS',
      menu_name: 'Dimsum Mentai Isi 8',
      category: 'Camilan & Dimsum',
      po_slot: 'MINGGU_SORE',
      unit_price_idr: 38000,
      quota_total: 12,
      quota_allocated: 4,
      quota_remaining: 8,
      updated_at: '2026-12-27T09:00:00Z',
    },
  ],
  pending_approvals: [
    {
      id: 'apr-med-b1',
      agent_run_id: 'run-demo-b',
      chat_id: 'chat-a4',
      matched_mutation_id: 'mut-03',
      target_stock_id: 'stk-minggu-sore',
      risk_level: 'MEDIUM',
      tool_name: 'propose_reschedule_offer',
      agent_proposed_payload: {
        offered_qty: 5,
        offered_slot: 'MINGGU_SORE',
        kitchen_note: 'Pindah ke jadwal Minggu Sore',
        draft_offer_message:
          'Halo Mbak Nadia, transfer sudah cocok, namun jadwal Minggu Pagi sudah penuh. Apakah berkenan 5 box Dimsum Mentai kami alihkan ke jadwal Minggu Sore?',
      },
      agent_reasoning:
        'Mutasi valid 100%, namun Minggu Pagi sudah penuh (15/15). Minggu Sore masih tersisa 8 box.',
      approval_status: 'PENDING',
      created_at: '2026-12-27T09:02:00Z',
      decided_at: null,
    },
  ],
}

const SCENARIO_C_MOCK: WorkspaceStateResponse = {
  ...SCENARIO_A_MOCK,
  active_scenario: 'SCENARIO_C',
  pending_approvals: [
    {
      ...SCENARIO_A_MOCK.pending_approvals[0],
      id: 'apr-high-c1',
      agent_proposed_payload: {
        anomaly_category: 'DUPLICATE_CLAIM',
        claimed_amount_idr: 270000,
        discrepancy_evidence:
          'Kode referensi TRF-2027-OK01 sudah dipakai oleh pesanan Ibu Ratna sebelumnya.',
        draft_hold_reply:
          'Halo, kode referensi transfer yang dilampirkan sudah tercatat pada pesanan lain. Mohon kirim bukti transfer milik Anda sendiri agar kami bisa memproses pesanan.',
      },
      agent_reasoning:
        'Klaim ulang kode referensi transfer terdeteksi. Tahan klaim kedua secara terpisah.',
    },
  ],
}

export function getMockWorkspace(
  scenario: ScenarioTag = 'SCENARIO_A',
): WorkspaceStateResponse {
  const source =
    scenario === 'SCENARIO_B'
      ? SCENARIO_B_MOCK
      : scenario === 'SCENARIO_C'
        ? SCENARIO_C_MOCK
        : SCENARIO_A_MOCK
  return structuredClone(source)
}
