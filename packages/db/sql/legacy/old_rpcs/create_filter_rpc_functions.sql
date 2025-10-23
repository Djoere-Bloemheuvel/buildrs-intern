-- =====================================================================
-- CREATE FILTER RPC FUNCTIONS - Market Segment and Business Model
-- =====================================================================

SET search_path = public;

-- =====================================================================
-- 1. GET AVAILABLE MARKET SEGMENTS RPC
-- =====================================================================

CREATE OR REPLACE FUNCTION public.get_available_market_segments()
RETURNS TABLE(market_segment text)
LANGUAGE sql
STABLE
SECURITY INVOKER
AS $$
  SELECT DISTINCT c.market_segment
  FROM companies c
  WHERE c.market_segment IS NOT NULL 
    AND TRIM(c.market_segment) != ''
  ORDER BY c.market_segment;
$$;

-- =====================================================================
-- 2. GET AVAILABLE BUSINESS MODELS RPC
-- =====================================================================

CREATE OR REPLACE FUNCTION public.get_available_business_models()
RETURNS TABLE(business_model text)
LANGUAGE sql
STABLE
SECURITY INVOKER
AS $$
  SELECT DISTINCT c.business_model
  FROM companies c
  WHERE c.business_model IS NOT NULL 
    AND TRIM(c.business_model) != ''
  ORDER BY c.business_model;
$$;

-- =====================================================================
-- 3. UPDATE GET_AVAILABLE_LEADS RPC - Add new filter parameters
-- =====================================================================

CREATE OR REPLACE FUNCTION public.get_available_leads(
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
    WHERE TRUE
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
    -- Contact exclusion - simplified for now since we don't have client filtering
    SELECT bf.*
    FROM base_filtered bf
    WHERE NOT EXISTS (
      SELECT 1 FROM contacts c
      WHERE (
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
-- 4. UPDATE COUNT_AVAILABLE_LEADS RPC - Add new filter parameters
-- =====================================================================

CREATE OR REPLACE FUNCTION public.count_available_leads(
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
    WHERE TRUE
      -- Same filtering logic as get_available_leads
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
      AND (
        market_segments IS NULL OR
        lower(trim(COALESCE(al.market_segment, ''))) = ANY(
          SELECT lower(trim(unnest(market_segments)))
        )
      )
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
        WHERE (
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

-- Test the new functions
SELECT 'Filter RPC functions created successfully' AS status;
SELECT 'Available market segments:', COUNT(*) FROM get_available_market_segments();
SELECT 'Available business models:', COUNT(*) FROM get_available_business_models();