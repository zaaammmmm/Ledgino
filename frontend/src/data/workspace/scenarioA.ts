import type { WorkspaceStateResponse } from '@/types/api'
import { MOCK_IDS } from './ids'
import {
  SCENARIO_A_CHATS,
  SCENARIO_A_MUTATIONS,
  SCENARIO_A_STOCKS,
} from './scenarioAEntities'

export const SCENARIO_A_MOCK: WorkspaceStateResponse = {
  is_demo: true,
  active_scenario: 'SCENARIO_A',
  stocks: SCENARIO_A_STOCKS,
  chats: SCENARIO_A_CHATS,
  mutations: SCENARIO_A_MUTATIONS,
  pending_approvals: [
    {
      id: MOCK_IDS.approvals.aHigh1,
      agent_run_id: MOCK_IDS.runs.scenarioA,
      chat_id: MOCK_IDS.chats.a1,
      matched_mutation_id: null,
      target_stock_id: MOCK_IDS.stocks.sabtuPagi,
      risk_level: 'HIGH',
      tool_name: 'propose_fraud_hold_and_report',
      agent_proposed_payload: {
        anomaly_category: 'UNVERIFIED_MUTATION',
        claimed_amount_idr: 350000,
        discrepancy_evidence:
          'Nominal Rp 350.000 dengan kode referensi GPY-2027-FAKE01 tidak ditemukan di catatan mutasi e-wallet masuk.',
        draft_hold_reply:
          'Halo Pak Budi, terima kasih sudah memesan. Kami belum menemukan mutasi masuk sebesar Rp 350.000 (ref GPY-2027-FAKE01) di e-wallet kami. Mohon kirim ulang mutasi atau bukti transfer asli agar pesanan bisa kami lanjutkan.',
      },
      agent_reasoning:
        'Permintaan 8 box tidak memiliki mutasi e-wallet masuk yang cocok. Tahan sementara agar tidak memotong kuota pelanggan sah.',
      approval_status: 'PENDING',
      created_at: '2026-12-27T08:08:10Z',
      decided_at: null,
    },
    {
      id: MOCK_IDS.approvals.aMed1,
      agent_run_id: MOCK_IDS.runs.scenarioA,
      chat_id: MOCK_IDS.chats.a4,
      matched_mutation_id: MOCK_IDS.mutations.a3,
      target_stock_id: MOCK_IDS.stocks.sabtuPagi,
      risk_level: 'MEDIUM',
      tool_name: 'propose_confirm_and_allocate',
      agent_proposed_payload: {
        allocated_qty: 5,
        kitchen_note: 'Sabtu Pagi standar',
        draft_reply_message:
          'Halo Mbak Nadia, transfer Rp 225.000 sudah masuk dan cocok. Pesanan 5 box Nasi Kebuli Ayam untuk Sabtu Pagi kami catat ya.',
      },
      agent_reasoning:
        'Mutasi Rp 225.000 (DNA-2027-OK03) cocok dan belum diklaim. Kuota Sabtu Pagi tersisa 6 box, cukup untuk alokasi 5 box.',
      approval_status: 'PENDING',
      created_at: '2026-12-27T08:08:12Z',
      decided_at: null,
    },
  ],
  kitchen_tickets: [
    {
      stock_id: MOCK_IDS.stocks.sabtuPagi,
      sku_code: 'KBL-AYM-SP',
      menu_name: 'Nasi Kebuli Ayam',
      po_slot: 'SABTU_PAGI',
      confirmed_qty: 12,
      quota_total: 18,
      orders: [
        {
          chat_id: MOCK_IDS.chats.a2,
          sender_display_name: 'Ibu Ratna [SINTETIS]',
          sender_phone_masked: '62813****0202',
          allocated_qty: 6,
          kitchen_note: 'Sambal dipisah',
          executed_at: '2026-12-27T08:10:00Z',
        },
        {
          chat_id: MOCK_IDS.chats.a3,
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
      id: MOCK_IDS.audits.a1,
      approval_id: MOCK_IDS.approvals.aDone1,
      agent_run_id: MOCK_IDS.runs.scenarioA,
      chat_id: MOCK_IDS.chats.a2,
      decision_type: 'APPROVED_WITH_EDIT',
      agent_original_payload: { allocated_qty: 6, kitchen_note: 'Standar' },
      human_final_payload: { allocated_qty: 6, kitchen_note: 'Sambal dipisah' },
      human_edit_diff: { kitchen_note: 'Standar -> Sambal dipisah' },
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
      id: MOCK_IDS.audits.a2,
      approval_id: MOCK_IDS.approvals.aDone2,
      agent_run_id: MOCK_IDS.runs.scenarioA,
      chat_id: MOCK_IDS.chats.a3,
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
    id: MOCK_IDS.runs.scenarioA,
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
          '3 pesanan (17 box) cocok mutasi e-wallet; 1 pesanan (8 box, GPY-2027-FAKE01) tidak ditemukan di mutasi.',
      },
      {
        seq: 5,
        timestamp: '2026-12-27T08:08:12Z',
        event_type: 'PROPOSAL_QUEUED',
        step: 5,
        tool_name: 'propose_fraud_hold_and_report',
        summary:
          'Menyiapkan 1 item verifikasi risiko tinggi dan 1 alokasi valid (5 box) di halaman Perlu Dicek.',
      },
    ],
  },
}
