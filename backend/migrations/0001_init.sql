-- 1. Kuota stok dapur per menu dan sesi slot Pre-Order
CREATE TABLE kitchen_stocks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sku_code VARCHAR(40) NOT NULL,
    menu_name VARCHAR(120) NOT NULL,
    po_slot VARCHAR(60) NOT NULL,
    unit_price_idr BIGINT NOT NULL CHECK (unit_price_idr > 0),
    quota_total INT NOT NULL CHECK (quota_total >= 0),
    quota_allocated INT NOT NULL DEFAULT 0 CHECK (quota_allocated >= 0),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_menu_slot UNIQUE (sku_code, po_slot),
    CONSTRAINT chk_quota_not_exceeded CHECK (quota_allocated <= quota_total)
);

-- 2. Catatan mutasi kredit rekening bank (100% sintetis)
CREATE TABLE bank_mutations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reference_code VARCHAR(64) NOT NULL UNIQUE,
    sender_bank_name VARCHAR(80) NOT NULL,
    sender_account_masked VARCHAR(40) NOT NULL,
    amount_idr BIGINT NOT NULL CHECK (amount_idr > 0),
    mutation_time TIMESTAMPTZ NOT NULL,
    raw_description TEXT NOT NULL,
    claimed_by_chat_id UUID UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_mutations_lookup ON bank_mutations (amount_idr, mutation_time)
    WHERE claimed_by_chat_id IS NULL;

-- 3. Antrean pesan pesanan masuk (Meta WA & Simulator Web)
CREATE TABLE incoming_chats (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    source_channel VARCHAR(20) NOT NULL CHECK (source_channel IN ('META_WA', 'WEB_SIMULATOR')),
    external_message_id VARCHAR(128) NOT NULL UNIQUE,
    sender_phone VARCHAR(32) NOT NULL,
    sender_display_name VARCHAR(120) NOT NULL,
    message_text TEXT NOT NULL,
    receipt_image_data TEXT,
    receipt_sha256 VARCHAR(64),
    extracted_receipt_cache JSONB,
    processing_status VARCHAR(32) NOT NULL DEFAULT 'UNPROCESSED'
        CHECK (processing_status IN ('UNPROCESSED', 'PROCESSING', 'AWAITING_APPROVAL', 'ALLOCATED', 'RESCHEDULE_OFFERED', 'HOLD_VERIFICATION', 'REJECTED')),
    received_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_incoming_chats_status_received ON incoming_chats (processing_status, received_at DESC);
CREATE INDEX idx_incoming_chats_receipt_sha256 ON incoming_chats (receipt_sha256)
    WHERE receipt_sha256 IS NOT NULL;

-- 4. Riwayat sesi penalaran agen, jejak langkah SSE ber-seq atomik, & metrik token
CREATE TABLE agent_runs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    goal_prompt TEXT NOT NULL,
    scenario_tag VARCHAR(50),
    run_status VARCHAR(24) NOT NULL DEFAULT 'RUNNING'
        CHECK (run_status IN ('RUNNING', 'AWAITING_HUMAN', 'COMPLETED', 'FAILED', 'MAX_STEPS_REACHED')),
    steps_taken INT NOT NULL DEFAULT 0 CHECK (steps_taken <= 6),
    tool_calls_count INT NOT NULL DEFAULT 0,
    prompt_tokens INT NOT NULL DEFAULT 0,
    completion_tokens INT NOT NULL DEFAULT 0,
    replan_triggered BOOLEAN NOT NULL DEFAULT FALSE,
    trace_events JSONB NOT NULL DEFAULT '[]'::jsonb,
    client_ip_hash VARCHAR(64),
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    finished_at TIMESTAMPTZ
);
CREATE INDEX idx_agent_runs_running ON agent_runs (started_at DESC)
    WHERE run_status = 'RUNNING';

-- 5. Gerbang antrean persetujuan manusia (Risk-Tiered HITL)
CREATE TABLE pending_approvals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    agent_run_id UUID NOT NULL REFERENCES agent_runs(id) ON DELETE RESTRICT,
    chat_id UUID NOT NULL REFERENCES incoming_chats(id) ON DELETE RESTRICT,
    matched_mutation_id UUID REFERENCES bank_mutations(id) ON DELETE RESTRICT,
    target_stock_id UUID REFERENCES kitchen_stocks(id) ON DELETE RESTRICT,
    risk_level VARCHAR(12) NOT NULL CHECK (risk_level IN ('MEDIUM', 'HIGH')),
    tool_name VARCHAR(64) NOT NULL CHECK (tool_name IN (
        'propose_confirm_and_allocate',
        'propose_reschedule_offer',
        'propose_fraud_hold_and_report'
    )),
    agent_proposed_payload JSONB NOT NULL,
    agent_reasoning TEXT NOT NULL,
    approval_status VARCHAR(20) NOT NULL DEFAULT 'PENDING'
        CHECK (approval_status IN ('PENDING', 'APPROVED', 'REJECTED')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    decided_at TIMESTAMPTZ
);
CREATE UNIQUE INDEX uq_one_pending_approval_per_chat
    ON pending_approvals (chat_id) WHERE approval_status = 'PENDING';
CREATE INDEX idx_pending_approvals_run_id ON pending_approvals (agent_run_id);
CREATE INDEX idx_pending_approvals_status_risk ON pending_approvals (approval_status, risk_level, created_at);

-- 6. Audit permanen eksekusi, status pengiriman outbox, & perbandingan Usulan Agen vs Koreksi Manusia
CREATE TABLE executed_orders_audit (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    approval_id UUID NOT NULL UNIQUE REFERENCES pending_approvals(id) ON DELETE RESTRICT,
    agent_run_id UUID NOT NULL REFERENCES agent_runs(id) ON DELETE RESTRICT,
    chat_id UUID NOT NULL REFERENCES incoming_chats(id) ON DELETE RESTRICT,
    decision_type VARCHAR(24) NOT NULL CHECK (decision_type IN ('APPROVED_AS_IS', 'APPROVED_WITH_EDIT', 'REJECTED_BY_HUMAN')),
    agent_original_payload JSONB NOT NULL,
    human_final_payload JSONB NOT NULL,
    human_edit_diff JSONB NOT NULL DEFAULT '{}'::jsonb,
    outbound_channel VARCHAR(20) NOT NULL,
    outbound_delivery_status VARCHAR(24) NOT NULL
        CHECK (outbound_delivery_status IN ('PENDING', 'SENT', 'FAILED', 'SIMULATOR_LOGGED', 'NOT_APPLICABLE')),
    outbound_payload_log JSONB NOT NULL,
    iasc_pdf_ready BOOLEAN NOT NULL DEFAULT FALSE,
    executed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_executed_orders_audit_run_id ON executed_orders_audit (agent_run_id);
CREATE INDEX idx_executed_orders_audit_chat_id ON executed_orders_audit (chat_id);

-- Lock down PostgREST public access; backend Rust connects via Postgres role directly
ALTER TABLE kitchen_stocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE bank_mutations ENABLE ROW LEVEL SECURITY;
ALTER TABLE incoming_chats ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE pending_approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE executed_orders_audit ENABLE ROW LEVEL SECURITY;
