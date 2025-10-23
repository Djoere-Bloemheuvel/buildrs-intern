-- Migration: Single RPC for Available Leads - Canonical Version
-- This migration creates ONE definitive RPC function to replace all variants
-- Fixed sort order: conversions ASC → verified DESC → created_at DESC
-- Returns both data and total_count in one call

-- Drop ALL existing RPC variants to avoid conflicts
DROP FUNCTION IF EXISTS get_available_leads CASCADE;
DROP FUNCTION IF EXISTS count_available_leads CASCADE;
DROP FUNCTION IF EXISTS available_leads_with_filters CASCADE;
DROP FUNCTION IF EXISTS search_available_leads CASCADE;

-- Single source of truth: available_leads_list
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
SET search_path = public
AS $$
DECLARE
  offset_val INTEGER := (page - 1) * page_size;
  total_rows BIGINT;
BEGIN
  -- First count total with same filters
  SELECT COUNT(*) INTO total_rows
  FROM available_leads al
  WHERE 1=1
    -- Free search query (fuzzy search)
    AND (q IS NULL OR (
      al.first_name ILIKE '%' || q || '%' OR
      al.last_name ILIKE '%' || q || '%' OR
      al.company_name ILIKE '%' || q || '%'
    ))
    -- Exact match filters
    AND (function_groups IS NULL OR al.function_group = ANY(function_groups))
    AND (industries IS NULL OR al.industry = ANY(industries))
    AND (sub_industries IS NULL OR al.sub_industry = ANY(sub_industries))
    AND (locations IS NULL OR al.location = ANY(locations))
    AND (market_segments IS NULL OR al.market_segment = ANY(market_segments))
    AND (business_models IS NULL OR al.business_model = ANY(business_models))
    AND (company_size_min IS NULL OR al.company_size >= company_size_min)
    AND (company_size_max IS NULL OR al.company_size <= company_size_max);

  -- Then fetch data with FIXED priority ordering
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
    total_rows as total_count
  FROM available_leads al
  WHERE 1=1
    -- Same filters as count query
    AND (q IS NULL OR (
      al.first_name ILIKE '%' || q || '%' OR
      al.last_name ILIKE '%' || q || '%' OR
      al.company_name ILIKE '%' || q || '%'
    ))
    AND (function_groups IS NULL OR al.function_group = ANY(function_groups))
    AND (industries IS NULL OR al.industry = ANY(industries))
    AND (sub_industries IS NULL OR al.sub_industry = ANY(sub_industries))
    AND (locations IS NULL OR al.location = ANY(locations))
    AND (market_segments IS NULL OR al.market_segment = ANY(market_segments))
    AND (business_models IS NULL OR al.business_model = ANY(business_models))
    AND (company_size_min IS NULL OR al.company_size >= company_size_min)
    AND (company_size_max IS NULL OR al.company_size <= company_size_max)
  -- FIXED priority ordering - NEVER changes
  ORDER BY 
    al.conversions ASC NULLS LAST,
    al.verified DESC NULLS LAST,
    al.created_at DESC
  LIMIT page_size 
  OFFSET offset_val;
END;
$$ LANGUAGE plpgsql;

-- Set proper permissions
GRANT SELECT ON available_leads TO authenticated;
GRANT EXECUTE ON FUNCTION available_leads_list TO authenticated;
GRANT EXECUTE ON FUNCTION available_leads_list TO anon;

-- Add comment for documentation
COMMENT ON FUNCTION available_leads_list IS 
'Single RPC for fetching available leads with fixed priority sorting: 
1. conversions ASC (lowest first) 
2. verified DESC (verified first) 
3. created_at DESC (newest first)
Returns both data and total_count. This is the ONLY RPC for leads - do not create alternatives.';