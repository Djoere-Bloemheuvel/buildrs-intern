-- =====================================================================
-- AVAILABLE LEADS - CURRENT SCHEMA COMPATIBLE VERSION
-- =====================================================================
-- Works with existing database schema (without client_id columns)
-- Can be updated later when client_id columns are added
-- =====================================================================

SET search_path = public;

-- =====================================================================
-- 1. AVAILABLE LEADS VIEW - Compatible with current schema
-- =====================================================================

DROP VIEW IF EXISTS available_leads CASCADE;

CREATE VIEW available_leads AS
SELECT
  -- Lead fields (all flat) - using actual column names
  l.id                           AS lead_id,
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
  
  -- Company fields (all flat except keywords)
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
  
  -- JSONB field
  c.keywords                     AS keywords

FROM leads l
JOIN companies c ON c.id = l.company_id;

-- =====================================================================
-- 2. BASIC INDEXES - For current schema
-- =====================================================================

-- Contact exclusion indexes
CREATE INDEX IF NOT EXISTS idx_contacts_lead_exclusion 
  ON contacts (lead_id) 
  WHERE lead_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_contacts_email_exclusion 
  ON contacts (lower(email)) 
  WHERE email IS NOT NULL AND email != '';

-- Lead filtering indexes
CREATE INDEX IF NOT EXISTS idx_leads_created_desc 
  ON leads (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_leads_verified 
  ON leads (verified) 
  WHERE verified = true;

-- Company filtering indexes  
CREATE INDEX IF NOT EXISTS idx_companies_industry_lower 
  ON companies (lower(trim(industry))) 
  WHERE industry IS NOT NULL AND trim(industry) != '';

CREATE INDEX IF NOT EXISTS idx_companies_location_lower 
  ON companies (lower(trim(location))) 
  WHERE location IS NOT NULL AND trim(location) != '';

-- =====================================================================
-- 3. GET AVAILABLE LEADS RPC - Single tenant version (for now)
-- =====================================================================

CREATE OR REPLACE FUNCTION public.get_available_leads(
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
    WHERE 
      -- Text search optimization
      (q IS NULL OR (
        COALESCE(al.full_name, '')     ILIKE '%' || q || '%' OR
        COALESCE(al.email, '')         ILIKE '%' || q || '%' OR
        COALESCE(al.company_name, '')  ILIKE '%' || q || '%' OR
        COALESCE(al.job_title, '')     ILIKE '%' || q || '%'
      ))
      -- Boolean filters
      AND (verified IS NULL OR al.verified = verified)
      -- Array filters with proper normalization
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
      -- Numeric range filters
      AND (company_size_min IS NULL OR COALESCE(al.company_size, 0) >= company_size_min)
      AND (company_size_max IS NULL OR COALESCE(al.company_size, 999999) <= company_size_max)
  ),
  excluded_leads AS (
    -- Contact exclusion (single tenant for now)
    SELECT bf.*
    FROM base_filtered bf
    WHERE NOT EXISTS (
      SELECT 1 FROM contacts c
      WHERE 
        -- Lead ID exclusion
        (c.lead_id IS NOT NULL AND c.lead_id = bf.lead_id)
        OR 
        -- Email exclusion (case-insensitive, null-safe)
        (c.email IS NOT NULL 
         AND bf.email IS NOT NULL 
         AND trim(c.email) != '' 
         AND trim(bf.email) != ''
         AND lower(trim(c.email)) = lower(trim(bf.email)))
    )
  )
  SELECT *
  FROM excluded_leads
  ORDER BY
    -- Dynamic sorting with proper NULL handling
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
    -- Default fallback sort
    created_at DESC
  OFFSET GREATEST((page - 1), 0) * page_size
  LIMIT page_size;
$$;

-- =====================================================================
-- 4. COUNT AVAILABLE LEADS RPC - Single tenant version
-- =====================================================================

CREATE OR REPLACE FUNCTION public.count_available_leads(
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
    WHERE 
      -- Same filtering logic as get_available_leads
      (q IS NULL OR (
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
      -- Same exclusion logic
      AND NOT EXISTS (
        SELECT 1 FROM contacts c
        WHERE 
          (c.lead_id IS NOT NULL AND c.lead_id = al.lead_id)
          OR 
          (c.email IS NOT NULL 
           AND al.email IS NOT NULL 
           AND trim(c.email) != '' 
           AND trim(al.email) != ''
           AND lower(trim(c.email)) = lower(trim(al.email)))
      )
  ) counted;
$$;

-- =====================================================================
-- 5. VERIFICATION QUERIES
-- =====================================================================

-- Test 1: View structure and data
SELECT 
  'View Test' AS test,
  COUNT(*) AS total_leads,
  COUNT(DISTINCT company_id) AS unique_companies
FROM available_leads;

-- Test 2: Basic RPC test  
SELECT 'RPC Test' AS test, * 
FROM get_available_leads(NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'created_at', 'desc', 1, 5);

-- Test 3: Count test
SELECT 'Count Test' AS test, total 
FROM count_available_leads();

-- Test 4: Index verification
SELECT 
  'Index Check' AS test,
  COUNT(*) as index_count
FROM pg_indexes 
WHERE tablename IN ('leads', 'companies', 'contacts')
  AND indexname LIKE 'idx_%';

-- =====================================================================
-- COMPLETION MESSAGE
-- =====================================================================

DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '✅ AVAILABLE LEADS (Current Schema Compatible) - COMPLETED';
  RAISE NOTICE '';
  RAISE NOTICE 'Components Created:';
  RAISE NOTICE '• available_leads view (flat fields + keywords JSONB)';
  RAISE NOTICE '• get_available_leads() RPC function';  
  RAISE NOTICE '• count_available_leads() RPC function';
  RAISE NOTICE '• Performance indexes';
  RAISE NOTICE '';
  RAISE NOTICE '⚠️  Note: Single tenant mode (client_id columns not in current schema)';
  RAISE NOTICE '🔄 Can be upgraded to multi-tenant when schema is updated';
  RAISE NOTICE '';
END $$;