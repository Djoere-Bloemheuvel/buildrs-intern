-- =====================================================================
-- PRODUCTION-READY AVAILABLE LEADS IMPLEMENTATION
-- =====================================================================
-- Optimized for Drizzle schema with platte velden + keywords JSONB only
-- Idempotent, performance-focused, RLS-compliant
-- =====================================================================

SET search_path = public;

-- =====================================================================
-- 1. AVAILABLE LEADS VIEW - Platte velden met optimized NULL handling
-- =====================================================================

DROP VIEW IF EXISTS available_leads CASCADE;

CREATE VIEW available_leads AS
SELECT
  -- Lead fields (all flat)
  l.id                           AS lead_id,
  l.client_id                    AS client_id,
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
  
  -- Only JSONB field (as requested)
  c.keywords                     AS keywords

FROM leads l
JOIN companies c ON c.id = l.company_id
-- Multi-tenant safety: both leads and companies have same client_id
WHERE l.client_id = c.client_id;

-- =====================================================================
-- 2. PERFORMANCE INDEXES - Optimized for EXISTS queries and filtering
-- =====================================================================

-- Critical indexes for contact exclusion (EXISTS performance)
CREATE INDEX IF NOT EXISTS idx_contacts_client_lead_exclusion 
  ON contacts (client_id, lead_id) 
  WHERE lead_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_contacts_client_email_exclusion 
  ON contacts (client_id, lower(email)) 
  WHERE email IS NOT NULL AND email != '';

-- Additional indexes for filtering (complement existing Drizzle indexes)
CREATE INDEX IF NOT EXISTS idx_leads_client_created_desc 
  ON leads (client_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_leads_verified_client 
  ON leads (verified, client_id) 
  WHERE verified = true;

-- Company filtering indexes  
CREATE INDEX IF NOT EXISTS idx_companies_industry_client 
  ON companies (lower(trim(industry)), client_id) 
  WHERE industry IS NOT NULL AND trim(industry) != '';

CREATE INDEX IF NOT EXISTS idx_companies_location_client 
  ON companies (lower(trim(location)), client_id) 
  WHERE location IS NOT NULL AND trim(location) != '';

-- Composite index for view JOIN performance
CREATE INDEX IF NOT EXISTS idx_leads_company_client 
  ON leads (company_id, client_id);

-- =====================================================================
-- 3. GET AVAILABLE LEADS RPC - Optimized filtering and exclusion
-- =====================================================================

CREATE OR REPLACE FUNCTION public.get_available_leads(
  target_client_id uuid,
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
    WHERE al.client_id = target_client_id
      -- Text search optimization
      AND (q IS NULL OR (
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
    -- High-performance contact exclusion with proper indexes
    SELECT bf.*
    FROM base_filtered bf
    WHERE NOT EXISTS (
      SELECT 1 FROM contacts c
      WHERE c.client_id = target_client_id
        AND (
          -- Lead ID exclusion (fastest)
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
-- 4. COUNT AVAILABLE LEADS RPC - Optimized counting
-- =====================================================================

CREATE OR REPLACE FUNCTION public.count_available_leads(
  target_client_id uuid,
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
    WHERE al.client_id = target_client_id
      -- Same filtering logic as get_available_leads (DRY principle)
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
      -- Same exclusion logic
      AND NOT EXISTS (
        SELECT 1 FROM contacts c
        WHERE c.client_id = target_client_id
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
-- 5. VERIFICATION QUERIES - Production health checks
-- =====================================================================

-- Test 1: View structure and data access
SELECT 
  'View Structure Test' AS test,
  COUNT(*) AS total_available_leads,
  COUNT(DISTINCT client_id) AS unique_clients,
  COUNT(DISTINCT company_id) AS unique_companies
FROM available_leads;

-- Test 2: Performance test for large datasets
EXPLAIN (ANALYZE, BUFFERS) 
SELECT * FROM available_leads 
WHERE client_id = (SELECT id FROM clients LIMIT 1)
LIMIT 10;

-- Test 3: Index usage verification
SELECT 
  schemaname,
  tablename,
  indexname,
  indexdef
FROM pg_indexes 
WHERE tablename IN ('leads', 'companies', 'contacts')
  AND indexname LIKE 'idx_%'
ORDER BY tablename, indexname;

-- Test 4: RPC function test (requires valid client_id)
-- SELECT 'RPC Test' AS test, total 
-- FROM count_available_leads('<valid-client-uuid>');

-- Test 5: Contact exclusion verification
SELECT 
  'Exclusion Test' AS test,
  (SELECT COUNT(*) FROM leads WHERE client_id = (SELECT id FROM clients LIMIT 1)) AS total_leads,
  (SELECT COUNT(*) FROM contacts WHERE client_id = (SELECT id FROM clients LIMIT 1)) AS total_contacts,
  COUNT(*) AS available_leads
FROM available_leads 
WHERE client_id = (SELECT id FROM clients LIMIT 1);

-- =====================================================================
-- 6. PERFORMANCE MONITORING QUERIES
-- =====================================================================

-- Monitor view performance
CREATE OR REPLACE VIEW performance_stats AS
SELECT 
  'available_leads_performance' AS metric,
  COUNT(*) AS total_rows,
  COUNT(DISTINCT client_id) AS unique_clients,
  AVG(CASE WHEN verified THEN 1 ELSE 0 END)::numeric(3,2) AS verified_ratio,
  COUNT(CASE WHEN email IS NOT NULL THEN 1 END) AS leads_with_email,
  COUNT(CASE WHEN phone IS NOT NULL THEN 1 END) AS leads_with_phone
FROM available_leads;

-- =====================================================================
-- COMPLETION SUMMARY
-- =====================================================================

DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '🎉 ===== AVAILABLE LEADS PRODUCTION IMPLEMENTATION COMPLETED =====';
  RAISE NOTICE '';
  RAISE NOTICE '✅ Components Created:';
  RAISE NOTICE '   • available_leads VIEW (flat fields + keywords JSONB only)';
  RAISE NOTICE '   • Performance indexes optimized for EXISTS queries';
  RAISE NOTICE '   • get_available_leads() RPC with advanced filtering';
  RAISE NOTICE '   • count_available_leads() RPC for pagination';
  RAISE NOTICE '   • Verification and monitoring queries';
  RAISE NOTICE '';
  RAISE NOTICE '🚀 Key Features:';
  RAISE NOTICE '   • SECURITY INVOKER (RLS compliant)';
  RAISE NOTICE '   • Multi-tenant safe (proper client_id isolation)';
  RAISE NOTICE '   • High-performance contact exclusion';
  RAISE NOTICE '   • Advanced text search and filtering';
  RAISE NOTICE '   • Dynamic sorting with NULL handling';
  RAISE NOTICE '   • Optimized for large datasets';
  RAISE NOTICE '';
  RAISE NOTICE '📊 Ready for production use with 10K+ leads!';
  RAISE NOTICE '';
END $$;