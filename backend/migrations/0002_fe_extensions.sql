-- 0002_fe_extensions.sql
-- Extends schema to match frontend features:
-- 1. owner_accounts: supports POST /api/auth/register, DB-backed login, and GET/PUT /api/profile
-- 2. kitchen_stocks.category: supports stock grouping and POST /api/stocks from AddStockDrawer

ALTER TABLE kitchen_stocks
    ADD COLUMN IF NOT EXISTS category VARCHAR(80) NOT NULL DEFAULT 'Produk Utama';

CREATE TABLE IF NOT EXISTS owner_accounts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(160) NOT NULL UNIQUE,
    full_name VARCHAR(120) NOT NULL,
    password_hash VARCHAR(256) NOT NULL,
    business_name VARCHAR(120) NOT NULL DEFAULT 'Dapur Kebuli Ibu Sari',
    category VARCHAR(80) NOT NULL DEFAULT 'F&B / Kuliner',
    whatsapp_number VARCHAR(32) NOT NULL DEFAULT '081234567890',
    ewallet_provider VARCHAR(40) NOT NULL DEFAULT 'GoPay',
    ewallet_number VARCHAR(32) NOT NULL DEFAULT '081234567890',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Lock down PostgREST public access; backend Rust connects via Postgres role directly
ALTER TABLE owner_accounts ENABLE ROW LEVEL SECURITY;
