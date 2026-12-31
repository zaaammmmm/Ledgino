// Shared API primitive enums, error envelopes, and auth/health contracts.

export type UUID = string
export type IsoTimestamp = string

export type SourceChannel = 'META_WA' | 'WEB_SIMULATOR'

export type ProcessingStatus =
  | 'UNPROCESSED'
  | 'PROCESSING'
  | 'AWAITING_APPROVAL'
  | 'ALLOCATED'
  | 'RESCHEDULE_OFFERED'
  | 'HOLD_VERIFICATION'
  | 'REJECTED'

export type RunStatus =
  | 'RUNNING'
  | 'AWAITING_HUMAN'
  | 'COMPLETED'
  | 'FAILED'
  | 'MAX_STEPS_REACHED'

export type RiskLevel = 'MEDIUM' | 'HIGH'

export type GatedToolName =
  | 'propose_confirm_and_allocate'
  | 'propose_reschedule_offer'
  | 'propose_fraud_hold_and_report'

export type ReadToolName =
  | 'get_pending_chats'
  | 'inspect_receipt_image'
  | 'verify_bank_mutation'
  | 'check_kitchen_inventory'
  | 'find_fallback_slot_or_menu'

export type AgentToolName = ReadToolName | GatedToolName

export type ApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED'

export type DecisionType =
  | 'APPROVED_AS_IS'
  | 'APPROVED_WITH_EDIT'
  | 'REJECTED_BY_HUMAN'

export type OutboundDeliveryStatus =
  | 'PENDING'
  | 'SENT'
  | 'FAILED'
  | 'SIMULATOR_LOGGED'
  | 'NOT_APPLICABLE'

export type AnomalyCategory =
  | 'UNVERIFIED_MUTATION'
  | 'AMOUNT_DISCREPANCY'
  | 'DUPLICATE_CLAIM'
  | 'SUSPECTED_TAMPERING'

export type ScenarioTag = 'SCENARIO_A' | 'SCENARIO_B' | 'SCENARIO_C'

export type ApiErrorCode =
  | 'VALIDATION_ERROR'
  | 'UNAUTHORIZED'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'RATE_LIMITED'
  | 'INTERNAL'

export interface ApiErrorEnvelope {
  error: {
    code: ApiErrorCode
    message: string
  }
}

export interface HealthResponse {
  status: 'ok' | 'degraded'
  db: 'up' | 'down'
}

export interface LoginRequest {
  email: string
  password: string
}

export interface RegisterRequest {
  full_name: string
  email: string
  password: string
}

export interface DemoOwnerProfile {
  email: string
  display_name: string
  role: 'UMKM_OWNER'
  is_demo?: boolean
}

export interface LoginResponse {
  token: string
  expires_at: IsoTimestamp
  owner: DemoOwnerProfile
}

export interface SessionResponse {
  authenticated: true
  expires_at: IsoTimestamp
  owner: DemoOwnerProfile
}

export interface LogoutResponse {
  logged_out: true
}

export interface UmkmProfile {
  business_name: string
  category: string
  whatsapp_number: string
  ewallet_provider: string
  ewallet_number: string
}

export type UpdateProfileRequest = UmkmProfile
