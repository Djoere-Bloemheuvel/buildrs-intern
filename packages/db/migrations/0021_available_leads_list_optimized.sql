-- Migration: Optimized available_leads_list RPC - Single Source of Truth
-- This migration creates ONE definitive RPC function for all lead fetching
-- Uses COUNT(*) OVER() for better performance
-- Fixed priority sort order: conversions ASC → verified DESC → created_at DESC
-- Returns both data and total_count in single efficient query

-- Drop ALL existing RPC variants to avoid conflicts
DROP FUNCTION IF EXISTS get_available_leads CASCADE;
DROP FUNCTION IF EXISTS count_available_leads CASCADE;
DROP FUNCTION IF EXISTS available_leads_with_filters CASCADE;
DROP FUNCTION IF EXISTS search_available_leads CASCADE;
DROP FUNCTION IF EXISTS available_leads_list CASCADE; -- Drop existing to recreate

-- Create optimized available_leads_list function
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
  RETURN QUERY
  SELECT 
    al.lead_id,
    al.company_id,
    al.first_name,
    al.last_name,
    al.email,
    al.job_title,
    al.function_group,
    al.verified,
    al.conversions,
    al.created_at,
    al.updated_at,
    al.company_name,
    al.company_domain,
    al.company_size,
    al.industry,
    al.sub_industry,
    al.location,
    al.market_segment,
    al.business_model,
    COUNT(*) OVER() as total_count  -- Window function for efficient total count
  FROM available_leads al
  WHERE 1=1
    -- Free text search (fuzzy search on names and company)
    AND (q IS NULL OR (
      al.first_name ILIKE '%' || q || '%' OR
      al.last_name ILIKE '%' || q || '%' OR
      al.company_name ILIKE '%' || q || '%'
    ))
    -- Exact match filters using array operators
    AND (function_groups IS NULL OR al.function_group = ANY(function_groups))
    AND (industries IS NULL OR al.industry = ANY(industries))
    AND (sub_industries IS NULL OR al.sub_industry = ANY(sub_industries))
    AND (locations IS NULL OR al.location = ANY(locations))
    AND (market_segments IS NULL OR al.market_segment = ANY(market_segments))
    AND (business_models IS NULL OR al.business_model = ANY(business_models))
    -- Company size range filters
    AND (company_size_min IS NULL OR al.company_size >= company_size_min)
    AND (company_size_max IS NULL OR al.company_size <= company_size_max)
  -- FIXED priority ordering - NEVER changes, consistent across all interfaces
  ORDER BY 
    al.conversions ASC NULLS LAST,    -- Lowest conversions first (most valuable)
    al.verified DESC NULLS LAST,      -- Verified leads get priority
    al.created_at DESC                -- Newest leads when other factors equal
  LIMIT page_size 
  OFFSET offset_val;
END;
$$ LANGUAGE plpgsql;

-- Grant necessary permissions
GRANT SELECT ON available_leads TO authenticated;
GRANT SELECT ON available_leads TO service_role;
GRANT EXECUTE ON FUNCTION available_leads_list TO authenticated;
GRANT EXECUTE ON FUNCTION available_leads_list TO service_role;
GRANT EXECUTE ON FUNCTION available_leads_list TO anon;

-- Add comprehensive documentation
COMMENT ON FUNCTION available_leads_list IS 
'CANONICAL RPC for fetching available leads with fixed priority sorting.
This is the ONLY function for lead retrieval - used by frontend, n8n, and all consumers.

Priority Order (FIXED, never override):
1. conversions ASC - Leads with lowest conversions first (most valuable)
2. verified DESC - Verified leads get priority within same conversion count  
3. created_at DESC - Newest leads when other factors are equal

Features:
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

-- Add table comment for reference
COMMENT ON TABLE available_leads IS 
'View of leads not yet converted to contacts. Used by available_leads_list RPC.
Sorted by priority: conversions ASC, verified DESC, created_at DESC.';