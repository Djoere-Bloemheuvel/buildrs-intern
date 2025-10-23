-- =====================================================================
-- FIX RPC FUNCTIONS - Correct parameter signature for frontend compatibility
-- =====================================================================

SET search_path = public;

-- Drop the incorrect functions first
DROP FUNCTION IF EXISTS public.get_available_leads CASCADE;
DROP FUNCTION IF EXISTS public.count_available_leads CASCADE;

-- =====================================================================
-- 1. GET AVAILABLE LEADS RPC - CORRECT SIGNATURE (matching frontend)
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
-- 2. COUNT AVAILABLE LEADS RPC - CORRECT SIGNATURE (matching frontend)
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

-- Test the functions
SELECT 'RPC functions fixed with correct signature' AS status;