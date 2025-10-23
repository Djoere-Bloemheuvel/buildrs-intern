-- Migration: Fix empty array filtering in RPC functions
-- Issue: Empty arrays [] are treated as strict filters instead of "no filter"
-- This causes "all or nothing" behavior in segments modal
-- Fix: Treat empty arrays the same as NULL (no filtering)

-- =====================================================================
-- FIX AVAILABLE_LEADS_LIST FUNCTION
-- =====================================================================

CREATE OR REPLACE FUNCTION available_leads_list(
  target_client_id UUID,
  q TEXT DEFAULT NULL,
  function_groups TEXT[] DEFAULT NULL,
  industries TEXT[] DEFAULT NULL,
  sub_industries TEXT[] DEFAULT NULL,
  locations TEXT[] DEFAULT NULL,
  market_segments TEXT[] DEFAULT NULL,
  business_models TEXT[] DEFAULT NULL,
  company_size_min INTEGER DEFAULT NULL,
  company_size_max INTEGER DEFAULT NULL,
  page INTEGER DEFAULT 1,
  page_size INTEGER DEFAULT 25
)
RETURNS TABLE(
  -- Lead data
  lead_id UUID,
  company_id UUID,
  first_name TEXT,
  last_name TEXT,
  email TEXT,
  job_title TEXT,
  function_group TEXT,
  verified BOOLEAN,
  conversions INTEGER,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ,
  -- Company data  
  company_name TEXT,
  company_domain TEXT,
  company_size INTEGER,
  industry TEXT,
  sub_industry TEXT,
  location TEXT,
  market_segment TEXT,
  business_model TEXT,
  -- Metadata
  total_count BIGINT
) 
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
DECLARE
  offset_val INTEGER := (page - 1) * page_size;
BEGIN
  -- Parameter validation
  IF page < 1 THEN page := 1; END IF;
  IF page_size < 1 OR page_size > 1000 THEN page_size := 25; END IF;
  
  -- Single query with window function for total_count
  -- Query directly from leads and companies with client-specific contact filtering
  RETURN QUERY
  SELECT 
    l.id as lead_id,
    l.company_id,
    l.first_name,
    l.last_name,
    l.email,
    l.job_title,
    l.function_group,
    l.verified,
    l.conversions,
    l.created_at,
    l.updated_at,
    -- Company details
    c.name as company_name,
    c.domain as company_domain,
    c.size as company_size,
    c.industry,
    c.sub_industry,
    c.location,
    c.market_segment,
    c.business_model,
    COUNT(*) OVER() as total_count  -- Window function for efficient total count
  FROM leads l
  INNER JOIN companies c ON c.id = l.company_id
  WHERE 1=1
    -- CLIENT-SPECIFIC contact filtering: only exclude leads that are contacts for THIS client
    AND NOT EXISTS (
      SELECT 1 FROM contacts ct 
      WHERE ct.lead_id = l.id 
      AND ct.client_id = target_client_id
    )
    -- Free text search (fuzzy search on names and company)
    AND (q IS NULL OR (
      l.first_name ILIKE '%' || q || '%' OR
      l.last_name ILIKE '%' || q || '%' OR
      c.name ILIKE '%' || q || '%'
    ))
    -- FIXED: Exact match filters using array operators - treat empty arrays as NULL
    AND (function_groups IS NULL OR array_length(function_groups, 1) IS NULL OR l.function_group = ANY(function_groups))
    AND (industries IS NULL OR array_length(industries, 1) IS NULL OR c.industry = ANY(industries))
    AND (sub_industries IS NULL OR array_length(sub_industries, 1) IS NULL OR c.sub_industry = ANY(sub_industries))
    AND (locations IS NULL OR array_length(locations, 1) IS NULL OR c.location = ANY(locations))
    AND (market_segments IS NULL OR array_length(market_segments, 1) IS NULL OR c.market_segment = ANY(market_segments))
    AND (business_models IS NULL OR array_length(business_models, 1) IS NULL OR c.business_model = ANY(business_models))
    -- Company size range filters
    AND (company_size_min IS NULL OR c.size >= company_size_min)
    AND (company_size_max IS NULL OR c.size <= company_size_max)
  -- FIXED priority ordering - NEVER changes, consistent across all interfaces
  ORDER BY 
    l.conversions ASC NULLS LAST,    -- Lowest conversions first (most valuable)
    l.verified DESC NULLS LAST,      -- Verified leads get priority
    l.created_at DESC                -- Newest leads when other factors equal
  LIMIT page_size 
  OFFSET offset_val;
END;
$$ LANGUAGE plpgsql;

-- =====================================================================
-- FIX COUNT_EMAIL_READY_LEADS FUNCTION
-- =====================================================================

CREATE OR REPLACE FUNCTION public.count_email_ready_leads(
  q text DEFAULT NULL,
  function_groups text[] DEFAULT NULL,
  industries text[] DEFAULT NULL,
  sub_industries text[] DEFAULT NULL,
  market_segments text[] DEFAULT NULL,
  business_models text[] DEFAULT NULL,
  countries text[] DEFAULT NULL,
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
    FROM email_ready_leads erl
    WHERE 
      -- Text search across key fields
      (q IS NULL OR (
        COALESCE(erl.full_name, '')     ILIKE '%' || q || '%' OR
        COALESCE(erl.email, '')         ILIKE '%' || q || '%' OR
        COALESCE(erl.company_name, '')  ILIKE '%' || q || '%' OR
        COALESCE(erl.job_title, '')     ILIKE '%' || q || '%'
      ))
      -- FIXED: Function group filter - treat empty arrays as NULL
      AND (
        function_groups IS NULL OR 
        array_length(function_groups, 1) IS NULL OR
        lower(trim(COALESCE(erl.function_group, ''))) = ANY(
          SELECT lower(trim(unnest(function_groups)))
        )
      )
      -- FIXED: Industry filter - treat empty arrays as NULL
      AND (
        industries IS NULL OR
        array_length(industries, 1) IS NULL OR
        lower(trim(COALESCE(erl.ai_industry, ''))) = ANY(
          SELECT lower(trim(unnest(industries)))
        )
      )
      -- FIXED: Sub-industry filter - treat empty arrays as NULL
      AND (
        sub_industries IS NULL OR
        array_length(sub_industries, 1) IS NULL OR
        lower(trim(COALESCE(erl.ai_subindustry, ''))) = ANY(
          SELECT lower(trim(unnest(sub_industries)))
        )
      )
      -- FIXED: Market segment filter - treat empty arrays as NULL
      AND (
        market_segments IS NULL OR
        array_length(market_segments, 1) IS NULL OR
        lower(trim(COALESCE(erl.market_segment, ''))) = ANY(
          SELECT lower(trim(unnest(market_segments)))
        )
      )
      -- FIXED: Business model filter - treat empty arrays as NULL
      AND (
        business_models IS NULL OR
        array_length(business_models, 1) IS NULL OR
        lower(trim(COALESCE(erl.business_model, ''))) = ANY(
          SELECT lower(trim(unnest(business_models)))
        )
      )
      -- FIXED: Country filter - treat empty arrays as NULL
      AND (
        countries IS NULL OR
        array_length(countries, 1) IS NULL OR
        lower(trim(COALESCE(erl.country, ''))) = ANY(
          SELECT lower(trim(unnest(countries)))
        )
      )
      -- Company size filters (parse employee_count text field)
      AND (
        company_size_min IS NULL OR 
        CASE 
          WHEN erl.employee_count ~ '^[0-9]+$' THEN erl.employee_count::int >= company_size_min
          WHEN erl.employee_count ~ '^[0-9]+-[0-9]+$' THEN 
            split_part(erl.employee_count, '-', 2)::int >= company_size_min
          ELSE true
        END
      )
      AND (
        company_size_max IS NULL OR 
        CASE 
          WHEN erl.employee_count ~ '^[0-9]+$' THEN erl.employee_count::int <= company_size_max
          WHEN erl.employee_count ~ '^[0-9]+-[0-9]+$' THEN 
            split_part(erl.employee_count, '-', 1)::int <= company_size_max
          ELSE true
        END
      )
  ) counted;
$$;

-- =====================================================================
-- FIX GET_EMAIL_READY_LEADS FUNCTION
-- =====================================================================

CREATE OR REPLACE FUNCTION public.get_email_ready_leads(
  q text DEFAULT NULL,
  function_groups text[] DEFAULT NULL,
  industries text[] DEFAULT NULL,
  sub_industries text[] DEFAULT NULL,
  market_segments text[] DEFAULT NULL,
  business_models text[] DEFAULT NULL,
  countries text[] DEFAULT NULL,
  company_size_min int DEFAULT NULL,
  company_size_max int DEFAULT NULL,
  sort_by text DEFAULT 'lead_created_at',
  direction text DEFAULT 'desc',
  page int DEFAULT 1,
  page_size int DEFAULT 25
)
RETURNS SETOF email_ready_leads
LANGUAGE sql
STABLE
SECURITY INVOKER
AS $$
  WITH base_filtered AS (
    SELECT erl.*
    FROM email_ready_leads erl
    WHERE 
      -- Text search across key fields
      (q IS NULL OR (
        COALESCE(erl.full_name, '')     ILIKE '%' || q || '%' OR
        COALESCE(erl.email, '')         ILIKE '%' || q || '%' OR
        COALESCE(erl.company_name, '')  ILIKE '%' || q || '%' OR
        COALESCE(erl.job_title, '')     ILIKE '%' || q || '%'
      ))
      -- FIXED: Function group filter - treat empty arrays as NULL
      AND (
        function_groups IS NULL OR
        array_length(function_groups, 1) IS NULL OR
        lower(trim(COALESCE(erl.function_group, ''))) = ANY(
          SELECT lower(trim(unnest(function_groups)))
        )
      )
      -- FIXED: Industry filter - treat empty arrays as NULL
      AND (
        industries IS NULL OR
        array_length(industries, 1) IS NULL OR
        lower(trim(COALESCE(erl.ai_industry, ''))) = ANY(
          SELECT lower(trim(unnest(industries)))
        )
      )
      -- FIXED: Sub-industry filter - treat empty arrays as NULL
      AND (
        sub_industries IS NULL OR
        array_length(sub_industries, 1) IS NULL OR
        lower(trim(COALESCE(erl.ai_subindustry, ''))) = ANY(
          SELECT lower(trim(unnest(sub_industries)))
        )
      )
      -- FIXED: Market segment filter - treat empty arrays as NULL
      AND (
        market_segments IS NULL OR
        array_length(market_segments, 1) IS NULL OR
        lower(trim(COALESCE(erl.market_segment, ''))) = ANY(
          SELECT lower(trim(unnest(market_segments)))
        )
      )
      -- FIXED: Business model filter - treat empty arrays as NULL
      AND (
        business_models IS NULL OR
        array_length(business_models, 1) IS NULL OR
        lower(trim(COALESCE(erl.business_model, ''))) = ANY(
          SELECT lower(trim(unnest(business_models)))
        )
      )
      -- FIXED: Country filter - treat empty arrays as NULL
      AND (
        countries IS NULL OR
        array_length(countries, 1) IS NULL OR
        lower(trim(COALESCE(erl.country, ''))) = ANY(
          SELECT lower(trim(unnest(countries)))
        )
      )
      -- Company size filters (parse employee_count text field)
      AND (
        company_size_min IS NULL OR 
        CASE 
          WHEN erl.employee_count ~ '^[0-9]+$' THEN erl.employee_count::int >= company_size_min
          WHEN erl.employee_count ~ '^[0-9]+-[0-9]+$' THEN 
            split_part(erl.employee_count, '-', 2)::int >= company_size_min
          ELSE true
        END
      )
      AND (
        company_size_max IS NULL OR 
        CASE 
          WHEN erl.employee_count ~ '^[0-9]+$' THEN erl.employee_count::int <= company_size_max
          WHEN erl.employee_count ~ '^[0-9]+-[0-9]+$' THEN 
            split_part(erl.employee_count, '-', 1)::int <= company_size_max
          ELSE true
        END
      )
  )
  SELECT *
  FROM base_filtered
  ORDER BY
    -- Dynamic sorting with proper NULL handling
    CASE WHEN sort_by = 'lead_created_at' AND direction = 'asc'
         THEN lead_created_at END ASC NULLS LAST,
    CASE WHEN sort_by = 'lead_created_at' AND direction = 'desc'
         THEN lead_created_at END DESC NULLS LAST,
    CASE WHEN sort_by = 'full_name' AND direction = 'asc'
         THEN lower(full_name) END ASC NULLS LAST,
    CASE WHEN sort_by = 'full_name' AND direction = 'desc'
         THEN lower(full_name) END DESC NULLS LAST,
    CASE WHEN sort_by = 'company_name' AND direction = 'asc'
         THEN lower(company_name) END ASC NULLS LAST,
    CASE WHEN sort_by = 'company_name' AND direction = 'desc'
         THEN lower(company_name) END DESC NULLS LAST,
    CASE WHEN sort_by = 'contact_conversions' AND direction = 'asc'
         THEN contact_conversions END ASC NULLS LAST,
    CASE WHEN sort_by = 'contact_conversions' AND direction = 'desc'
         THEN contact_conversions END DESC NULLS LAST,
    -- Default fallback sort
    lead_created_at DESC
  OFFSET GREATEST((page - 1), 0) * page_size
  LIMIT page_size;
$$;

-- Update function documentation
COMMENT ON FUNCTION available_leads_list IS 
'CANONICAL RPC for fetching available leads with client-specific contact filtering.
FIXED: Empty arrays [] are now treated as NULL (no filtering) instead of strict filters.

This is the ONLY function for lead retrieval - used by frontend, n8n, and all consumers.

Key Fix: Now properly filters out leads that are contacts for the SPECIFIC client,
not globally. Each client can convert the same lead independently.

ARRAY HANDLING FIX: 
- NULL: no filtering (returns all matching records)
- []: no filtering (same as NULL - FIXED!)
- [value1, value2]: filters to only these values

Priority Order (FIXED, never override):
1. conversions ASC - Leads with lowest conversions first (most valuable)
2. verified DESC - Verified leads get priority within same conversion count  
3. created_at DESC - Newest leads when other factors are equal

Features:
- Client-specific contact filtering using target_client_id
- Single query with COUNT(*) OVER() for efficient total counting
- Exact-match filtering on arrays (function_groups, industries, etc.)
- Range filtering on company_size_min/max
- Free text search on q parameter (names + company)
- Pagination with page/page_size
- Returns both data and total_count

Usage:
- Frontend: buildAvailableLeadsListParams() helper
- n8n: Direct HTTP POST to /rest/v1/rpc/available_leads_list
- Parameters: all optional except target_client_id
- Always omit sort_by/direction - ordering is fixed

DO NOT create alternative lead fetching functions.';

COMMENT ON FUNCTION count_email_ready_leads IS 
'Count email ready leads with filtering (for pagination)
FIXED: Empty arrays [] are now treated as NULL (no filtering) instead of strict filters.

ARRAY HANDLING FIX: 
- NULL: no filtering (returns all matching records)
- []: no filtering (same as NULL - FIXED!)
- [value1, value2]: filters to only these values';

COMMENT ON FUNCTION get_email_ready_leads IS 
'Get email ready leads with filtering, sorting and pagination
FIXED: Empty arrays [] are now treated as NULL (no filtering) instead of strict filters.

ARRAY HANDLING FIX: 
- NULL: no filtering (returns all matching records)
- []: no filtering (same as NULL - FIXED!)
- [value1, value2]: filters to only these values';