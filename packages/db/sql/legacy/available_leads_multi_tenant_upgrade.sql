-- =====================================================================
-- AVAILABLE LEADS - MULTI-TENANT UPGRADE
-- =====================================================================
-- Run this AFTER adding client_id columns to leads and companies tables
-- This will upgrade the single-tenant version to full multi-tenant support
-- =====================================================================

-- IMPORTANT: Only run this AFTER the following columns are added:
-- ALTER TABLE leads ADD COLUMN client_id uuid REFERENCES clients(id) NOT NULL;
-- ALTER TABLE companies ADD COLUMN client_id uuid REFERENCES clients(id) NOT NULL;

SET search_path = public;

-- =====================================================================
-- 1. UPGRADE VIEW - Add client_id and multi-tenant safety
-- =====================================================================

DROP VIEW IF EXISTS available_leads CASCADE;

CREATE VIEW available_leads AS
SELECT
  -- Lead fields with client_id
  l.id                           AS lead_id,
  l.client_id                    AS client_id,  -- Now available
  l.company_id                   AS company_id,
  COALESCE(
    NULLIF(TRIM(l.full_name), ''),
    TRIM(CONCAT(
      l.first_name, 
      CASE WHEN l.last_name IS NOT NULL AND TRIM(l.last_name) != '' 
           THEN ' ' || l.last_name 
           ELSE '' END
    ))
  )                              AS full_name,
  l.first_name                   AS first_name,
  l.last_name                    AS last_name,
  l.email                        AS email,
  l.phone                        AS phone,
  l.job_title                    AS job_title,
  l.function_group               AS function_group,
  l.verified                     AS verified,
  l.conversions                  AS conversions,
  l.created_at                   AS created_at,
  l.updated_at                   AS updated_at,
  
  -- Company fields
  c.name                         AS company_name,
  c.domain                       AS company_domain,
  c.size                         AS company_size,
  c.industry                     AS industry,
  c.sub_industry                 AS sub_industry,
  c.location                     AS location,
  c.linkedin_url                 AS company_linkedin_url,
  c.website_url                  AS company_website,
  c.company_summary              AS company_summary,
  c.short_summary                AS company_short_summary,
  c.keywords                     AS keywords

FROM leads l
JOIN companies c ON c.id = l.company_id
-- Multi-tenant safety: ensure both tables have same client_id
WHERE l.client_id = c.client_id;

-- =====================================================================
-- 2. UPGRADE INDEXES - Add client_id to all indexes
-- =====================================================================

-- Replace single-tenant indexes with multi-tenant versions
DROP INDEX IF EXISTS idx_contacts_lead_exclusion;
DROP INDEX IF EXISTS idx_contacts_email_exclusion;

-- Multi-tenant contact exclusion indexes
CREATE INDEX IF NOT EXISTS idx_contacts_client_lead_exclusion 
  ON contacts (client_id, lead_id) 
  WHERE lead_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_contacts_client_email_exclusion 
  ON contacts (client_id, lower(email)) 
  WHERE email IS NOT NULL AND email != '';

-- Multi-tenant lead indexes
CREATE INDEX IF NOT EXISTS idx_leads_client_created 
  ON leads (client_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_leads_client_verified 
  ON leads (client_id, verified) 
  WHERE verified = true;

-- Multi-tenant company indexes
CREATE INDEX IF NOT EXISTS idx_companies_client_industry 
  ON companies (client_id, lower(trim(industry))) 
  WHERE industry IS NOT NULL AND trim(industry) != '';

CREATE INDEX IF NOT EXISTS idx_companies_client_location 
  ON companies (client_id, lower(trim(location))) 
  WHERE location IS NOT NULL AND trim(location) != '';

-- =====================================================================
-- 3. UPGRADE RPC FUNCTIONS - Add client_id parameter
-- =====================================================================

-- Replace single-tenant function with multi-tenant version
CREATE OR REPLACE FUNCTION public.get_available_leads(
  target_client_id uuid,  -- Now required parameter
  q text DEFAULT NULL,
  verified boolean DEFAULT NULL,
  function_groups text[] DEFAULT NULL,
  industries text[] DEFAULT NULL,
  sub_industries text[] DEFAULT NULL,
  locations text[] DEFAULT NULL,
  company_size_min int DEFAULT NULL,
  company_size_max int DEFAULT NULL,
  sort_by text DEFAULT 'created_at',
  direction text DEFAULT 'desc',
  page int DEFAULT 1,
  page_size int DEFAULT 25
)
RETURNS SETOF available_leads
LANGUAGE sql
STABLE
SECURITY INVOKER
AS $$
  WITH base_filtered AS (
    SELECT al.*
    FROM available_leads al
    WHERE al.client_id = target_client_id  -- Multi-tenant filtering
      AND (q IS NULL OR (
        COALESCE(al.full_name, '')     ILIKE '%' || q || '%' OR
        COALESCE(al.email, '')         ILIKE '%' || q || '%' OR
        COALESCE(al.company_name, '')  ILIKE '%' || q || '%' OR
        COALESCE(al.job_title, '')     ILIKE '%' || q || '%'
      ))
      AND (verified IS NULL OR al.verified = verified)
      AND (
        function_groups IS NULL OR
        lower(trim(COALESCE(al.function_group, ''))) = ANY(
          SELECT lower(trim(unnest(function_groups)))
        )
      )
      AND (
        industries IS NULL OR
        lower(trim(COALESCE(al.industry, ''))) = ANY(
          SELECT lower(trim(unnest(industries)))
        )
      )
      AND (
        sub_industries IS NULL OR
        lower(trim(COALESCE(al.sub_industry, ''))) = ANY(
          SELECT lower(trim(unnest(sub_industries)))
        )
      )
      AND (
        locations IS NULL OR
        lower(trim(COALESCE(al.location, ''))) = ANY(
          SELECT lower(trim(unnest(locations)))
        )
      )
      AND (company_size_min IS NULL OR COALESCE(al.company_size, 0) >= company_size_min)
      AND (company_size_max IS NULL OR COALESCE(al.company_size, 999999) <= company_size_max)
  ),
  excluded_leads AS (
    SELECT bf.*
    FROM base_filtered bf
    WHERE NOT EXISTS (
      SELECT 1 FROM contacts c
      WHERE c.client_id = target_client_id  -- Multi-tenant exclusion
        AND (
          (c.lead_id IS NOT NULL AND c.lead_id = bf.lead_id)
          OR 
          (c.email IS NOT NULL 
           AND bf.email IS NOT NULL 
           AND trim(c.email) != '' 
           AND trim(bf.email) != ''
           AND lower(trim(c.email)) = lower(trim(bf.email)))
        )
    )
  )
  SELECT *
  FROM excluded_leads
  ORDER BY
    CASE WHEN sort_by = 'created_at' AND direction = 'asc'
         THEN created_at END ASC NULLS LAST,
    CASE WHEN sort_by = 'created_at' AND direction = 'desc'
         THEN created_at END DESC NULLS LAST,
    CASE WHEN sort_by = 'full_name' AND direction = 'asc'
         THEN lower(full_name) END ASC NULLS LAST,
    CASE WHEN sort_by = 'full_name' AND direction = 'desc'
         THEN lower(full_name) END DESC NULLS LAST,
    CASE WHEN sort_by = 'company_name' AND direction = 'asc'
         THEN lower(company_name) END ASC NULLS LAST,
    CASE WHEN sort_by = 'company_name' AND direction = 'desc'
         THEN lower(company_name) END DESC NULLS LAST,
    CASE WHEN sort_by = 'conversions' AND direction = 'asc'
         THEN conversions END ASC NULLS LAST,
    CASE WHEN sort_by = 'conversions' AND direction = 'desc'
         THEN conversions END DESC NULLS LAST,
    CASE WHEN sort_by = 'verified' AND direction = 'asc'
         THEN verified END ASC NULLS LAST,
    CASE WHEN sort_by = 'verified' AND direction = 'desc'
         THEN verified END DESC NULLS LAST,
    created_at DESC
  OFFSET GREATEST((page - 1), 0) * page_size
  LIMIT page_size;
$$;

-- Upgrade count function
CREATE OR REPLACE FUNCTION public.count_available_leads(
  target_client_id uuid,  -- Now required parameter
  q text DEFAULT NULL,
  verified boolean DEFAULT NULL,
  function_groups text[] DEFAULT NULL,
  industries text[] DEFAULT NULL,
  sub_industries text[] DEFAULT NULL,
  locations text[] DEFAULT NULL,
  company_size_min int DEFAULT NULL,
  company_size_max int DEFAULT NULL
)
RETURNS TABLE(total bigint)
LANGUAGE sql
STABLE
SECURITY INVOKER
AS $$
  SELECT COUNT(*)::bigint AS total
  FROM (
    SELECT 1
    FROM available_leads al
    WHERE al.client_id = target_client_id  -- Multi-tenant filtering
      AND (q IS NULL OR (
        COALESCE(al.full_name, '')     ILIKE '%' || q || '%' OR
        COALESCE(al.email, '')         ILIKE '%' || q || '%' OR
        COALESCE(al.company_name, '')  ILIKE '%' || q || '%' OR
        COALESCE(al.job_title, '')     ILIKE '%' || q || '%'
      ))
      AND (verified IS NULL OR al.verified = verified)
      AND (
        function_groups IS NULL OR
        lower(trim(COALESCE(al.function_group, ''))) = ANY(
          SELECT lower(trim(unnest(function_groups)))
        )
      )
      AND (
        industries IS NULL OR
        lower(trim(COALESCE(al.industry, ''))) = ANY(
          SELECT lower(trim(unnest(industries)))
        )
      )
      AND (
        sub_industries IS NULL OR
        lower(trim(COALESCE(al.sub_industry, ''))) = ANY(
          SELECT lower(trim(unnest(sub_industries)))
        )
      )
      AND (
        locations IS NULL OR
        lower(trim(COALESCE(al.location, ''))) = ANY(
          SELECT lower(trim(unnest(locations)))
        )
      )
      AND (company_size_min IS NULL OR COALESCE(al.company_size, 0) >= company_size_min)
      AND (company_size_max IS NULL OR COALESCE(al.company_size, 999999) <= company_size_max)
      AND NOT EXISTS (
        SELECT 1 FROM contacts c
        WHERE c.client_id = target_client_id  -- Multi-tenant exclusion
          AND (
            (c.lead_id IS NOT NULL AND c.lead_id = al.lead_id)
            OR 
            (c.email IS NOT NULL 
             AND al.email IS NOT NULL 
             AND trim(c.email) != '' 
             AND trim(al.email) != ''
             AND lower(trim(c.email)) = lower(trim(al.email)))
          )
      )
  ) counted;
$$;

-- =====================================================================
-- 4. VERIFICATION FOR MULTI-TENANT VERSION
-- =====================================================================

-- These queries will only work after client_id columns are added
-- 
-- -- Test multi-tenant isolation
-- SELECT 
--   'Multi-tenant Test' AS test,
--   client_id,
--   COUNT(*) as leads_per_client
-- FROM available_leads 
-- GROUP BY client_id 
-- ORDER BY leads_per_client DESC;
--
-- -- Test RPC with client_id parameter
-- SELECT 'Multi-tenant RPC Test' AS test, total 
-- FROM count_available_leads('<valid-client-uuid>');

DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '🔄 MULTI-TENANT UPGRADE PREPARED';
  RAISE NOTICE '';
  RAISE NOTICE '⚠️  This upgrade is ready but NOT applied yet';
  RAISE NOTICE '';
  RAISE NOTICE 'To complete the upgrade:';
  RAISE NOTICE '1. Add client_id columns to leads and companies tables';
  RAISE NOTICE '2. Populate client_id values for existing data';
  RAISE NOTICE '3. Run this script to upgrade view and functions';
  RAISE NOTICE '';
  RAISE NOTICE 'Current status: Single-tenant mode (working)';
  RAISE NOTICE 'After upgrade: Multi-tenant mode (production-ready)';
  RAISE NOTICE '';
END $$;