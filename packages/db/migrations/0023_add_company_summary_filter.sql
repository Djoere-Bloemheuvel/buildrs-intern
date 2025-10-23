-- Migration: Add company_summary filter to available_leads_list RPC
-- This migration adds a filter to only show leads where the company has a non-empty summary

-- Update the available_leads_list RPC function to include company_summary filter
DROP FUNCTION IF EXISTS available_leads_list CASCADE;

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
    -- NEW: Company must have a non-empty summary
    AND c.company_summary IS NOT NULL 
    AND c.company_summary != ''
    AND LENGTH(TRIM(c.company_summary)) > 0
    -- Free text search (fuzzy search on names and company)
    AND (q IS NULL OR (
      l.first_name ILIKE '%' || q || '%' OR
      l.last_name ILIKE '%' || q || '%' OR
      c.name ILIKE '%' || q || '%'
    ))
    -- Exact match filters using array operators
    AND (function_groups IS NULL OR l.function_group = ANY(function_groups))
    AND (industries IS NULL OR c.industry = ANY(industries))
    AND (sub_industries IS NULL OR c.sub_industry = ANY(sub_industries))
    AND (locations IS NULL OR c.location = ANY(locations))
    AND (market_segments IS NULL OR c.market_segment = ANY(market_segments))
    AND (business_models IS NULL OR c.business_model = ANY(business_models))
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

-- Grant necessary permissions
GRANT EXECUTE ON FUNCTION available_leads_list TO authenticated;
GRANT EXECUTE ON FUNCTION available_leads_list TO service_role;
GRANT EXECUTE ON FUNCTION available_leads_list TO anon;

-- Update function documentation
COMMENT ON FUNCTION available_leads_list IS 
'CANONICAL RPC for fetching available leads with client-specific contact filtering.
This is the ONLY function for lead retrieval - used by frontend, n8n, and all consumers.

Key Features:
- Client-specific contact filtering using target_client_id
- Company summary quality filter: only shows leads from companies with non-empty summaries
- Single query with COUNT(*) OVER() for efficient total counting

Priority Order (FIXED, never override):
1. conversions ASC - Leads with lowest conversions first (most valuable)
2. verified DESC - Verified leads get priority within same conversion count  
3. created_at DESC - Newest leads when other factors are equal

Other Features:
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

Quality Control:
- Only shows leads from companies with complete company_summary data
- Ensures users see high-quality, well-documented companies

DO NOT create alternative lead fetching functions.';