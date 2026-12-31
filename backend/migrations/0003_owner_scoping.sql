-- 0003_owner_scoping.sql
-- Multi-tenant isolation via owner_email so each registered owner has an empty real workspace
-- while the judge demo account keeps its isolated synthetic sandbox.

ALTER TABLE kitchen_stocks
    ADD COLUMN IF NOT EXISTS owner_email VARCHAR(160) NOT NULL DEFAULT 'demo-juri@ledgino';

ALTER TABLE bank_mutations
    ADD COLUMN IF NOT EXISTS owner_email VARCHAR(160) NOT NULL DEFAULT 'demo-juri@ledgino';

ALTER TABLE incoming_chats
    ADD COLUMN IF NOT EXISTS owner_email VARCHAR(160) NOT NULL DEFAULT 'demo-juri@ledgino';

ALTER TABLE agent_runs
    ADD COLUMN IF NOT EXISTS owner_email VARCHAR(160) NOT NULL DEFAULT 'demo-juri@ledgino';

ALTER TABLE pending_approvals
    ADD COLUMN IF NOT EXISTS owner_email VARCHAR(160) NOT NULL DEFAULT 'demo-juri@ledgino';

ALTER TABLE executed_orders_audit
    ADD COLUMN IF NOT EXISTS owner_email VARCHAR(160) NOT NULL DEFAULT 'demo-juri@ledgino';

-- Scope uniqueness per owner so different UMKM accounts can use the same SKU/slot or reference codes
ALTER TABLE kitchen_stocks DROP CONSTRAINT IF EXISTS uq_menu_slot;
ALTER TABLE kitchen_stocks ADD CONSTRAINT uq_menu_slot UNIQUE (owner_email, sku_code, po_slot);

ALTER TABLE bank_mutations DROP CONSTRAINT IF EXISTS bank_mutations_reference_code_key;
ALTER TABLE bank_mutations DROP CONSTRAINT IF EXISTS uq_bank_mutations_owner_ref;
ALTER TABLE bank_mutations ADD CONSTRAINT uq_bank_mutations_owner_ref UNIQUE (owner_email, reference_code);

ALTER TABLE incoming_chats DROP CONSTRAINT IF EXISTS incoming_chats_external_message_id_key;
ALTER TABLE incoming_chats DROP CONSTRAINT IF EXISTS uq_incoming_chats_owner_ext_id;
ALTER TABLE incoming_chats ADD CONSTRAINT uq_incoming_chats_owner_ext_id UNIQUE (owner_email, external_message_id);

-- Indexes for per-owner workspace and agent queries
CREATE INDEX IF NOT EXISTS idx_kitchen_stocks_owner ON kitchen_stocks (owner_email, po_slot, sku_code);
CREATE INDEX IF NOT EXISTS idx_bank_mutations_owner ON bank_mutations (owner_email, mutation_time DESC);
CREATE INDEX IF NOT EXISTS idx_incoming_chats_owner ON incoming_chats (owner_email, processing_status, received_at DESC);
CREATE INDEX IF NOT EXISTS idx_agent_runs_owner ON agent_runs (owner_email, started_at DESC);
CREATE INDEX IF NOT EXISTS idx_pending_approvals_owner ON pending_approvals (owner_email, approval_status, created_at);
CREATE INDEX IF NOT EXISTS idx_executed_orders_audit_owner ON executed_orders_audit (owner_email, executed_at DESC);

-- Prevent new registered accounts from inheriting demo default profile values
ALTER TABLE owner_accounts ALTER COLUMN business_name SET DEFAULT '';
ALTER TABLE owner_accounts ALTER COLUMN whatsapp_number SET DEFAULT '';
ALTER TABLE owner_accounts ALTER COLUMN ewallet_number SET DEFAULT '';
