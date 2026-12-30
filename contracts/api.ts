// Shared API contract for Ledgino (21 endpoints).
// Source of truth: plan/PRD.md (Chapters 4-9). Updated to align with FE extensions.

export type UUID = string;
export type IsoTimestamp = string;

export type SourceChannel = "META_WA" | "WEB_SIMULATOR";

export type ProcessingStatus =
  | "UNPROCESSED"
  | "PROCESSING"
  | "AWAITING_APPROVAL"
  | "ALLOCATED"
  | "RESCHEDULE_OFFERED"
  | "HOLD_VERIFICATION"
  | "REJECTED";

export type RunStatus =
  | "RUNNING"
  | "AWAITING_HUMAN"
  | "COMPLETED"
  | "FAILED"
  | "MAX_STEPS_REACHED";

export type RiskLevel = "MEDIUM" | "HIGH";

export type GatedToolName =
  | "propose_confirm_and_allocate"
  | "propose_reschedule_offer"
  | "propose_fraud_hold_and_report";

export type ReadToolName =
  | "get_pending_chats"
  | "inspect_receipt_image"
  | "verify_bank_mutation"
  | "check_kitchen_inventory"
  | "find_fallback_slot_or_menu";

export type AgentToolName = ReadToolName | GatedToolName;

export type ApprovalStatus = "PENDING" | "APPROVED" | "REJECTED";

export type DecisionType =
  | "APPROVED_AS_IS"
  | "APPROVED_WITH_EDIT"
  | "REJECTED_BY_HUMAN";

export type OutboundDeliveryStatus =
  | "PENDING"
  | "SENT"
  | "FAILED"
  | "SIMULATOR_LOGGED"
  | "NOT_APPLICABLE";

export type AnomalyCategory =
  | "UNVERIFIED_MUTATION"
  | "AMOUNT_DISCREPANCY"
  | "DUPLICATE_CLAIM"
  | "SUSPECTED_TAMPERING";

export type ScenarioTag = "SCENARIO_A" | "SCENARIO_B" | "SCENARIO_C";

export type ApiErrorCode =
  | "VALIDATION_ERROR"
  | "UNAUTHORIZED"
  | "NOT_FOUND"
  | "CONFLICT"
  | "RATE_LIMITED"
  | "INTERNAL";

export interface ApiErrorEnvelope {
  error: {
    code: ApiErrorCode;
    message: string;
  };
}

// === 1. GET /api/health ===
export interface HealthResponse {
  status: "ok" | "degraded";
  db: "up" | "down";
}

// === 2. POST /api/auth/login ===
export interface LoginRequest {
  email: string;
  password: string;
}

// === 2b. POST /api/auth/register ===
export interface RegisterRequest {
  full_name: string;
  email: string;
  password: string;
}

export interface DemoOwnerProfile {
  email: string;
  display_name: string;
  role: "UMKM_OWNER";
}

export interface LoginResponse {
  token: string;
  expires_at: IsoTimestamp;
  owner: DemoOwnerProfile;
}

// === 3. GET /api/auth/session ===
export interface SessionResponse {
  authenticated: true;
  expires_at: IsoTimestamp;
  owner: DemoOwnerProfile;
}

// === 4. POST /api/auth/logout ===
export interface LogoutResponse {
  logged_out: true;
}

// === 4b. GET & PUT /api/profile ===
export interface UmkmProfile {
  business_name: string;
  category: string;
  whatsapp_number: string;
  ewallet_provider: string;
  ewallet_number: string;
}

export type UpdateProfileRequest = UmkmProfile;

// === Domain Entities ===
export interface KitchenStock {
  id: UUID;
  sku_code: string;
  menu_name: string;
  category: string;
  po_slot: string;
  unit_price_idr: number;
  quota_total: number;
  quota_allocated: number;
  quota_remaining: number;
  updated_at: IsoTimestamp;
}

// === 6b. POST /api/stocks ===
export interface CreateStockRequest {
  sku_code: string;
  menu_name: string;
  category?: string;
  po_slot: string;
  unit_price_idr: number;
  quota_total: number;
}

export interface BankMutation {
  id: UUID;
  reference_code: string;
  sender_bank_name: string;
  sender_account_masked: string;
  amount_idr: number;
  mutation_time: IsoTimestamp;
  raw_description: string;
  claimed_by_chat_id: UUID | null;
}

export interface ExtractedReceiptCache {
  claimed_amount_idr: number | null;
  claimed_sender_name: string | null;
  claimed_reference_code: string | null;
  claimed_timestamp: string | null;
  visual_anomaly_notes: string | null;
}

/** Excludes receipt_image_data (base64) for lightweight workspace polling. */
export interface IncomingChatSummary {
  id: UUID;
  source_channel: SourceChannel;
  external_message_id: string;
  sender_phone_masked: string;
  sender_display_name: string;
  message_text: string;
  has_receipt_image: boolean;
  receipt_sha256: string | null;
  extracted_receipt_cache: ExtractedReceiptCache | null;
  processing_status: ProcessingStatus;
  received_at: IsoTimestamp;
}

export interface AgentTraceEvent {
  seq: number;
  timestamp: IsoTimestamp;
  event_type:
    | "RUN_STARTED"
    | "THINKING"
    | "REPLAN"
    | "TOOL_CALL"
    | "TOOL_RESULT"
    | "PROPOSAL_QUEUED"
    | "RUN_FINISHED"
    | "RUN_FAILED";
  step: number;
  tool_name?: AgentToolName;
  summary: string;
  detail?: Record<string, unknown>;
}

export interface AgentRunSummary {
  id: UUID;
  goal_prompt: string;
  scenario_tag: ScenarioTag | null;
  run_status: RunStatus;
  steps_taken: number;
  tool_calls_count: number;
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
  replan_triggered: boolean;
  trace_events: AgentTraceEvent[];
  started_at: IsoTimestamp;
  finished_at: IsoTimestamp | null;
}

export interface PendingApproval {
  id: UUID;
  agent_run_id: UUID;
  chat_id: UUID;
  matched_mutation_id: UUID | null;
  target_stock_id: UUID | null;
  risk_level: RiskLevel;
  tool_name: GatedToolName;
  agent_proposed_payload: Record<string, unknown>;
  agent_reasoning: string;
  approval_status: ApprovalStatus;
  created_at: IsoTimestamp;
  decided_at: IsoTimestamp | null;
}

export interface ExecutedOrderAudit {
  id: UUID;
  approval_id: UUID;
  agent_run_id: UUID;
  chat_id: UUID;
  decision_type: DecisionType;
  agent_original_payload: Record<string, unknown>;
  human_final_payload: Record<string, unknown>;
  human_edit_diff: Record<string, unknown>;
  outbound_channel: SourceChannel;
  outbound_delivery_status: OutboundDeliveryStatus;
  outbound_payload_log: Record<string, unknown>;
  iasc_pdf_ready: boolean;
  executed_at: IsoTimestamp;
}

export interface KitchenTicket {
  stock_id: UUID;
  sku_code: string;
  menu_name: string;
  po_slot: string;
  confirmed_qty: number;
  quota_total: number;
  orders: Array<{
    chat_id: UUID;
    sender_display_name: string;
    sender_phone_masked: string;
    allocated_qty: number;
    kitchen_note: string;
    executed_at: IsoTimestamp;
  }>;
}

// === 5. GET /api/preview/showcase (Public Read-Only) ===
export interface PreviewShowcaseResponse {
  label: "[DATA SINTETIS DEMO]";
  scenario_title: string;
  summary: string;
  replan_highlight: string;
  metrics: {
    steps_taken: number;
    max_steps: 6;
    total_tokens: number;
    quota_total: number;
    quota_allocated: number;
    held_orders: number;
  };
  sample_trace: AgentTraceEvent[];
  sample_fraud_comparison: {
    sender_display_name: string;
    sender_phone_masked: string;
    claimed_amount_idr: number;
    claimed_reference_code: string;
    mutation_match_status: "UNVERIFIED_MUTATION";
    discrepancy_evidence: string;
  };
  sample_audit_diff: {
    decision_type: DecisionType;
    agent_original_payload: Record<string, unknown>;
    human_final_payload: Record<string, unknown>;
    human_edit_diff: Record<string, unknown>;
  };
}

// === 6. GET /api/workspace/state ===
export interface WorkspaceStateResponse {
  active_scenario: ScenarioTag | null;
  latest_run: AgentRunSummary | null;
  chats: IncomingChatSummary[];
  mutations: BankMutation[];
  stocks: KitchenStock[];
  pending_approvals: PendingApproval[];
  kitchen_tickets: KitchenTicket[];
  audit_logs: ExecutedOrderAudit[];
}

// === 7. GET /api/chats/:id/receipt ===
export interface ChatReceiptResponse {
  chat_id: UUID;
  receipt_image_data: string;
  receipt_sha256: string | null;
  extracted_receipt_cache: ExtractedReceiptCache | null;
}

// === 8. POST /api/demo/reset ===
export interface DemoResetRequest {
  scenario: ScenarioTag;
}

export interface DemoResetResponse {
  scenario: ScenarioTag;
  chats_seeded: number;
  mutations_seeded: number;
  stocks_seeded: number;
}

// === 9. POST /api/webhooks/incoming (Simulator Web) ===
export interface NormalizedIncomingMessage {
  source_channel: SourceChannel;
  external_message_id: string;
  sender_phone: string;
  sender_display_name: string;
  message_text: string;
  receipt_image_base64?: string | null;
  receipt_sha256?: string | null;
  received_at?: IsoTimestamp;
}

export interface IncomingWebhookResponse {
  chat_id: UUID;
  processing_status: ProcessingStatus;
  receipt_sha256: string | null;
}

// === 10-11. GET & POST /api/webhooks/meta (Meta WA Cloud API) ===
// Handled directly by Meta webhook verification and signature validation.

// === 12. POST /api/agent/run ===
export interface StartAgentRunRequest {
  goal_prompt: string;
  scenario_tag?: ScenarioTag;
}

export interface StartAgentRunResponse {
  run_id: UUID;
  run_status: "RUNNING";
  stream_url: string;
}

// === 13. GET /api/agent/runs/:id/stream (SSE) ===
// Supports Authorization: Bearer <token> OR ?token=<token> (for browser EventSource).
// Supports Last-Event-ID header for replay by seq.
// Each SSE frame emits id: <seq>, event: <event_type>, data: JSON.stringify(AgentTraceEvent).

// === 14. POST /api/approvals/batch-medium ===
export interface MediumApprovalDecisionItem {
  approval_id: UUID;
  action: "APPROVE" | "REJECT";
  allocated_qty?: number;
  target_stock_id?: UUID;
  kitchen_note?: string;
  draft_reply_message?: string;
}

export interface BatchMediumApprovalRequest {
  decisions: MediumApprovalDecisionItem[];
}

export interface BatchMediumApprovalResponse {
  processed: Array<{
    approval_id: UUID;
    audit_id: UUID;
    decision_type: DecisionType;
    outbound_delivery_status: OutboundDeliveryStatus;
  }>;
}

// === 15. POST /api/approvals/:id/decide-high ===
export interface HighApprovalDecisionRequest {
  action: "APPROVE_HOLD" | "REJECT";
  draft_hold_reply?: string;
}

export interface HighApprovalDecisionResponse {
  approval_id: UUID;
  audit_id: UUID;
  decision_type: DecisionType;
  outbound_delivery_status: OutboundDeliveryStatus;
  iasc_pdf_ready: boolean;
}

// === 16. POST /api/audit-logs/:id/retry-outbound ===
export interface RetryOutboundResponse {
  audit_id: UUID;
  outbound_delivery_status: OutboundDeliveryStatus;
}

// === 17. GET /api/approvals/:id/iasc-bundle.pdf ===
// Binary response with Content-Type: application/pdf.
