-- =====================================================================
-- UPDATE AVAILABLE LEADS VIEW - Add market_segment and business_model
-- =====================================================================
-- Adds market_segment and business_model columns from companies table
-- =====================================================================

SET search_path = public;

-- Drop existing view to recreate it with new columns
DROP VIEW IF EXISTS available_leads CASCADE;

-- Recreate the view with market_segment and business_model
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
  l.linkedinurl                  AS linkedin_url,
  l.created_at                   AS created_at,
  l.updated_at                   AS updated_at,
  
  -- Company fields (all flat except keywords)
  c.name                         AS company_name,
  c.domain                       AS company_domain,
  c.size                         AS company_size,
  c.industry                     AS industry,
  c.sub_industry                 AS sub_industry,
  c.location                     AS location,
  c.city                         AS city,
  c.state                        AS state,
  c.linkedin_url                 AS company_linkedin_url,
  c.website_url                  AS company_website,
  c.company_summary              AS company_summary,
  c.short_summary                AS company_short_summary,
  
  -- NEW: Market segment and business model columns
  c.market_segment               AS market_segment,
  c.business_model               AS business_model,
  
  -- Only JSONB field (as requested)
  c.keywords                     AS keywords

FROM leads l
JOIN companies c ON c.id = l.company_id;

-- =====================================================================
-- UPDATE RPC FUNCTIONS - Add market_segment and business_model filtering
-- =====================================================================

-- Update get_available_leads RPC to include market_segment and business_model filtering
CREATE OR REPLACE FUNCTION public.get_available_leads(
  target_client_id uuid,
  q text DEFAULT NULL,
  verified boolean DEFAULT NULL,
  function_groups text[] DEFAULT NULL,
  industries text[] DEFAULT NULL,
  sub_industries text[] DEFAULT NULL,
  locations text[] DEFAULT NULL,
  market_segments text[] DEFAULT NULL,        -- NEW parameter
  business_models text[] DEFAULT NULL,        -- NEW parameter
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
      -- NEW: Market segment filtering
      AND (
        market_segments IS NULL OR
        lower(trim(COALESCE(al.market_segment, ''))) = ANY(
          SELECT lower(trim(unnest(market_segments)))
        )
      )
      -- NEW: Business model filtering
      AND (
        business_models IS NULL OR
        lower(trim(COALESCE(al.business_model, ''))) = ANY(
          SELECT lower(trim(unnest(business_models)))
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

-- Update count_available_leads RPC to include market_segment and business_model filtering
CREATE OR REPLACE FUNCTION public.count_available_leads(
  target_client_id uuid,
  q text DEFAULT NULL,
  verified boolean DEFAULT NULL,
  function_groups text[] DEFAULT NULL,
  industries text[] DEFAULT NULL,
  sub_industries text[] DEFAULT NULL,
  locations text[] DEFAULT NULL,
  market_segments text[] DEFAULT NULL,        -- NEW parameter
  business_models text[] DEFAULT NULL,        -- NEW parameter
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
      -- NEW: Market segment filtering
      AND (
        market_segments IS NULL OR
        lower(trim(COALESCE(al.market_segment, ''))) = ANY(
          SELECT lower(trim(unnest(market_segments)))
        )
      )
      -- NEW: Business model filtering
      AND (
        business_models IS NULL OR
        lower(trim(COALESCE(al.business_model, ''))) = ANY(
          SELECT lower(trim(unnest(business_models)))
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
-- COMPLETION SUMMARY
-- =====================================================================

DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '🎉 ===== AVAILABLE LEADS VIEW UPDATED =====';
  RAISE NOTICE '';
  RAISE NOTICE '✅ Changes Applied:';
  RAISE NOTICE '   • Added market_segment column from companies table';
  RAISE NOTICE '   • Added business_model column from companies table';
  RAISE NOTICE '   • Updated get_available_leads() RPC with new filter parameters';
  RAISE NOTICE '   • Updated count_available_leads() RPC with new filter parameters';
  RAISE NOTICE '';
  RAISE NOTICE '🚀 New Filtering Capabilities:';
  RAISE NOTICE '   • market_segments text[] - Filter by market segment(s)';
  RAISE NOTICE '   • business_models text[] - Filter by business model(s)';
  RAISE NOTICE '';
  RAISE NOTICE '📊 Ready to use with enhanced filtering!';
  RAISE NOTICE '';
END $$;