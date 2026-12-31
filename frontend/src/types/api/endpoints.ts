import type {
  DecisionType,
  IsoTimestamp,
  OutboundDeliveryStatus,
  ProcessingStatus,
  ScenarioTag,
  SourceChannel,
  UUID,
} from './enums'
import type {
  AgentRunSummary,
  AgentTraceEvent,
  BankMutation,
  ExecutedOrderAudit,
  ExtractedReceiptCache,
  IncomingChatSummary,
  KitchenStock,
  KitchenTicket,
  PendingApproval,
} from './entities'

export interface PreviewShowcaseResponse {
  label: '[DATA SINTETIS DEMO]'
  scenario_title: string
  summary: string
  replan_highlight: string
  metrics: {
    steps_taken: number
    max_steps: 6
    total_tokens: number
    quota_total: number
    quota_allocated: number
    held_orders: number
  }
  sample_trace: AgentTraceEvent[]
  sample_fraud_comparison: {
    sender_display_name: string
    sender_phone_masked: string
    claimed_amount_idr: number
    claimed_reference_code: string
    mutation_match_status: 'UNVERIFIED_MUTATION'
    discrepancy_evidence: string
  }
  sample_audit_diff: {
    decision_type: DecisionType
    agent_original_payload: Record<string, unknown>
    human_final_payload: Record<string, unknown>
    human_edit_diff: Record<string, unknown>
  }
}

export interface WorkspaceStateResponse {
  is_demo?: boolean
  auto_run_enabled?: boolean
  active_scenario: ScenarioTag | null
  latest_run: AgentRunSummary | null
  chats: IncomingChatSummary[]
  mutations: BankMutation[]
  stocks: KitchenStock[]
  pending_approvals: PendingApproval[]
  kitchen_tickets: KitchenTicket[]
  audit_logs: ExecutedOrderAudit[]
}

export interface AutoRunResponse {
  auto_run_enabled: boolean
}

export interface CreateStockRequest {
  sku_code: string
  menu_name: string
  category?: string
  po_slot: string
  unit_price_idr: number
  quota_total: number
}

export interface ChatReceiptResponse {
  chat_id: UUID
  receipt_image_data: string
  receipt_sha256: string | null
  extracted_receipt_cache: ExtractedReceiptCache | null
}

export interface DemoResetRequest {
  scenario: ScenarioTag
}

export interface DemoResetResponse {
  scenario: ScenarioTag
  chats_seeded: number
  mutations_seeded: number
  stocks_seeded: number
}

export interface NormalizedIncomingMessage {
  source_channel: SourceChannel
  external_message_id: string
  sender_phone: string
  sender_display_name: string
  message_text: string
  receipt_image_base64?: string | null
  receipt_sha256?: string | null
  received_at?: IsoTimestamp
}

export interface IncomingWebhookResponse {
  chat_id: UUID
  processing_status: ProcessingStatus
  receipt_sha256: string | null
}

export interface StartAgentRunRequest {
  goal_prompt: string
  scenario_tag?: ScenarioTag
}

export interface StartAgentRunResponse {
  run_id: UUID
  run_status: 'RUNNING'
  stream_url: string
}

export interface MediumApprovalDecisionItem {
  approval_id: UUID
  action: 'APPROVE' | 'REJECT'
  allocated_qty?: number
  target_stock_id?: UUID
  kitchen_note?: string
  draft_reply_message?: string
}

export interface BatchMediumApprovalRequest {
  decisions: MediumApprovalDecisionItem[]
}

export interface BatchMediumApprovalResponse {
  processed: Array<{
    approval_id: UUID
    audit_id: UUID
    decision_type: DecisionType
    outbound_delivery_status: OutboundDeliveryStatus
  }>
}

export interface HighApprovalDecisionRequest {
  action: 'APPROVE_HOLD' | 'REJECT'
  draft_hold_reply?: string
}

export interface HighApprovalDecisionResponse {
  approval_id: UUID
  audit_id: UUID
  decision_type: DecisionType
  outbound_delivery_status: OutboundDeliveryStatus
  iasc_pdf_ready: boolean
}

export interface RetryOutboundResponse {
  audit_id: UUID
  outbound_delivery_status: OutboundDeliveryStatus
}
