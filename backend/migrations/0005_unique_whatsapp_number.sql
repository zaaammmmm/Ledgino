-- 0005_unique_whatsapp_number.sql
-- SEC-01: Prevent multi-tenant Meta WhatsApp webhook hijacking by enforcing uniqueness
-- on normalized E.164 Indonesian digits for non-empty owner_accounts.whatsapp_number.
--
-- Pre-apply check (run on live DB before applying if test accounts exist):
--   SELECT normalized, COUNT(*) FROM (
--     SELECT CASE
--       WHEN regexp_replace(whatsapp_number, '[^0-9]', '', 'g') = '' THEN NULL
--       WHEN regexp_replace(whatsapp_number, '[^0-9]', '', 'g') LIKE '0%'
--         THEN '62' || ltrim(regexp_replace(whatsapp_number, '[^0-9]', '', 'g'), '0')
--       ELSE regexp_replace(whatsapp_number, '[^0-9]', '', 'g')
--     END AS normalized
--     FROM owner_accounts WHERE whatsapp_number <> ''
--   ) t GROUP BY normalized HAVING COUNT(*) > 1;

CREATE UNIQUE INDEX IF NOT EXISTS uq_owner_accounts_wa_normalized
    ON owner_accounts ((
        CASE
            WHEN regexp_replace(whatsapp_number, '[^0-9]', '', 'g') = '' THEN NULL
            WHEN regexp_replace(whatsapp_number, '[^0-9]', '', 'g') LIKE '0%'
                THEN '62' || ltrim(regexp_replace(whatsapp_number, '[^0-9]', '', 'g'), '0')
            ELSE regexp_replace(whatsapp_number, '[^0-9]', '', 'g')
        END
    ))
    WHERE whatsapp_number <> '';
