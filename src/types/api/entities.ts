import type {
  AgentToolName,
  ApprovalStatus,
  DecisionType,
  GatedToolName,
  IsoTimestamp,
  OutboundDeliveryStatus,
  ProcessingStatus,
  RiskLevel,
  RunStatus,
  ScenarioTag,
  SourceChannel,
  UUID,
} from './enums'

export interface KitchenStock {
  id: UUID
  sku_code: string
  menu_name: string
  category?: string
  po_slot: string
  unit_price_idr: number
  quota_total: number
  quota_allocated: number
  quota_remaining: number
  updated_at: IsoTimestamp
}

export interface BankMutation {
  id: UUID
  reference_code: string
  sender_bank_name: string
  sender_account_masked: string
  amount_idr: number
  mutation_time: IsoTimestamp
  raw_description: string
  claimed_by_chat_id: UUID | null
}

export interface ExtractedReceiptCache {
  claimed_amount_idr: number | null
  claimed_sender_name: string | null
  claimed_reference_code: string | null
  claimed_timestamp: string | null
  visual_anomaly_notes: string | null
}

/** Excludes receipt_image_data (base64) for lightweight workspace polling. */
export interface IncomingChatSummary {
  id: UUID
  source_channel: SourceChannel
  external_message_id: string
  sender_phone_masked: string
  sender_display_name: string
  message_text: string
  has_receipt_image: boolean
  receipt_sha256: string | null
  extracted_receipt_cache: ExtractedReceiptCache | null
  processing_status: ProcessingStatus
  received_at: IsoTimestamp
}

export interface AgentTraceEvent {
  seq: number
  timestamp: IsoTimestamp
  event_type:
    | 'RUN_STARTED'
    | 'THINKING'
    | 'REPLAN'
    | 'TOOL_CALL'
    | 'TOOL_RESULT'
    | 'PROPOSAL_QUEUED'
    | 'RUN_FINISHED'
    | 'RUN_FAILED'
  step: number
  tool_name?: AgentToolName
  summary: string
  detail?: Record<string, unknown>
}

export interface AgentRunSummary {
  id: UUID
  goal_prompt: string
  scenario_tag: ScenarioTag | null
  run_status: RunStatus
  steps_taken: number
  tool_calls_count: number
  prompt_tokens: number
  completion_tokens: number
  total_tokens: number
  replan_triggered: boolean
  trace_events: AgentTraceEvent[]
  started_at: IsoTimestamp
  finished_at: IsoTimestamp | null
}

export interface PendingApproval {
  id: UUID
  agent_run_id: UUID
  chat_id: UUID
  matched_mutation_id: UUID | null
  target_stock_id: UUID | null
  risk_level: RiskLevel
  tool_name: GatedToolName
  agent_proposed_payload: Record<string, unknown>
  agent_reasoning: string
  approval_status: ApprovalStatus
  created_at: IsoTimestamp
  decided_at: IsoTimestamp | null
}

export interface ExecutedOrderAudit {
  id: UUID
  approval_id: UUID
  agent_run_id: UUID
  chat_id: UUID
  decision_type: DecisionType
  agent_original_payload: Record<string, unknown>
  human_final_payload: Record<string, unknown>
  human_edit_diff: Record<string, unknown>
  outbound_channel: SourceChannel
  outbound_delivery_status: OutboundDeliveryStatus
  outbound_payload_log: Record<string, unknown>
  iasc_pdf_ready: boolean
  executed_at: IsoTimestamp
}

export interface KitchenTicket {
  stock_id: UUID
  sku_code: string
  menu_name: string
  po_slot: string
  confirmed_qty: number
  quota_total: number
  orders: Array<{
    chat_id: UUID
    sender_display_name: string
    sender_phone_masked: string
    allocated_qty: number
    kitchen_note: string
    executed_at: IsoTimestamp
  }>
}
