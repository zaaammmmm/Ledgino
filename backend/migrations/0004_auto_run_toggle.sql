-- 0004_auto_run_toggle.sql
-- Per-owner toggle for Real-Time auto-run on incoming webhooks (defaults to Manual / false).

ALTER TABLE owner_accounts
    ADD COLUMN IF NOT EXISTS auto_run_enabled BOOLEAN NOT NULL DEFAULT FALSE;
