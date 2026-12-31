import type { WorkspaceStateResponse } from '@/types/api'
import { MOCK_IDS, MOCK_SHA256 } from './ids'
import { SCENARIO_A_MOCK } from './scenarioA'

export const SCENARIO_C_MOCK: WorkspaceStateResponse = {
  is_demo: true,
  active_scenario: 'SCENARIO_C',
  stocks: structuredClone(SCENARIO_A_MOCK.stocks),
  chats: [
    {
      id: MOCK_IDS.chats.c1,
      source_channel: 'META_WA',
      external_message_id: 'wamid.demo.c1',
      sender_phone_masked: '62821****0505',
      sender_display_name: 'Rudi Hartono [SINTETIS]',
      message_text:
        'Halo Bu, saya pesan 6 box Nasi Kebuli Ayam Sabtu Pagi. Bukti bayar GoPay Rp 270.000 sudah saya kirim ya.',
      has_receipt_image: true,
      receipt_sha256: MOCK_SHA256.a2,
      extracted_receipt_cache: {
        claimed_amount_idr: 270000,
        claimed_sender_name: 'Ratna Kusuma',
        claimed_reference_code: 'GPY-2027-OK01',
        claimed_timestamp: '2026-12-27T07:58:00Z',
        visual_anomaly_notes:
          'Hash file dan kode referensi identik dengan struk pesanan Ibu Ratna',
      },
      processing_status: 'HOLD_VERIFICATION',
      received_at: '2026-12-27T08:04:00Z',
    },
    structuredClone(SCENARIO_A_MOCK.chats[1]),
    structuredClone(SCENARIO_A_MOCK.chats[2]),
    structuredClone(SCENARIO_A_MOCK.chats[3]),
  ],
  mutations: structuredClone(SCENARIO_A_MOCK.mutations),
  pending_approvals: [
    {
      id: MOCK_IDS.approvals.cHigh1,
      agent_run_id: MOCK_IDS.runs.scenarioC,
      chat_id: MOCK_IDS.chats.c1,
      matched_mutation_id: MOCK_IDS.mutations.a1,
      target_stock_id: MOCK_IDS.stocks.sabtuPagi,
      risk_level: 'HIGH',
      tool_name: 'propose_fraud_hold_and_report',
      agent_proposed_payload: {
        anomaly_category: 'DUPLICATE_CLAIM',
        claimed_amount_idr: 270000,
        discrepancy_evidence:
          'Kode referensi GPY-2027-OK01 (Rp 270.000) sudah diklaim oleh pesanan Ibu Ratna sebelumnya.',
        draft_hold_reply:
          'Halo Pak Rudi, kode referensi GoPay GPY-2027-OK01 sudah tercatat pada pesanan lain. Mohon kirim bukti transfer milik Anda sendiri agar kami bisa memproses pesanan.',
      },
      agent_reasoning:
        'Klaim ulang kode referensi e-wallet GPY-2027-OK01 terdeteksi. Tahan klaim kedua secara terpisah agar kuota tidak terpotong ganda.',
      approval_status: 'PENDING',
      created_at: '2026-12-27T08:09:10Z',
      decided_at: null,
    },
    {
      ...structuredClone(SCENARIO_A_MOCK.pending_approvals[1]),
      id: MOCK_IDS.approvals.cMed1,
      agent_run_id: MOCK_IDS.runs.scenarioC,
    },
  ],
  kitchen_tickets: structuredClone(SCENARIO_A_MOCK.kitchen_tickets),
  audit_logs: [
    {
      ...structuredClone(SCENARIO_A_MOCK.audit_logs[0]),
      id: MOCK_IDS.audits.c1,
      agent_run_id: MOCK_IDS.runs.scenarioC,
    },
    {
      ...structuredClone(SCENARIO_A_MOCK.audit_logs[1]),
      id: MOCK_IDS.audits.c2,
      agent_run_id: MOCK_IDS.runs.scenarioC,
    },
  ],
  latest_run: {
    id: MOCK_IDS.runs.scenarioC,
    goal_prompt:
      'Deteksi klaim ulang bukti transfer e-wallet pada kloter SABTU_PAGI dan tahan pesanan duplikat sebelum memotong kuota dapur.',
    scenario_tag: 'SCENARIO_C',
    run_status: 'AWAITING_HUMAN',
    steps_taken: 4,
    tool_calls_count: 7,
    prompt_tokens: 1240,
    completion_tokens: 468,
    total_tokens: 1708,
    replan_triggered: false,
    started_at: '2026-12-27T08:08:50Z',
    finished_at: '2026-12-27T08:09:10Z',
    trace_events: [
      {
        seq: 1,
        timestamp: '2026-12-27T08:08:50Z',
        event_type: 'RUN_STARTED',
        step: 1,
        summary: 'Memeriksa 4 pesan masuk kloter Sabtu Pagi terhadap riwayat klaim e-wallet.',
      },
      {
        seq: 2,
        timestamp: '2026-12-27T08:08:56Z',
        event_type: 'TOOL_CALL',
        step: 2,
        tool_name: 'inspect_receipt_image',
        summary: 'Menemukan kode referensi GPY-2027-OK01 muncul pada dua pesan berbeda.',
      },
      {
        seq: 3,
        timestamp: '2026-12-27T08:09:03Z',
        event_type: 'TOOL_RESULT',
        step: 3,
        tool_name: 'verify_bank_mutation',
        summary:
          'Mutasi GPY-2027-OK01 sudah diklaim Ibu Ratna; klaim kedua oleh Rudi Hartono ditandai DUPLICATE_CLAIM.',
      },
      {
        seq: 4,
        timestamp: '2026-12-27T08:09:10Z',
        event_type: 'PROPOSAL_QUEUED',
        step: 4,
        tool_name: 'propose_fraud_hold_and_report',
        summary:
          'Menahan klaim duplikat (6 box) untuk putusan 1-per-1 dan mengajukan alokasi valid 5 box Mbak Nadia.',
      },
    ],
  },
}
