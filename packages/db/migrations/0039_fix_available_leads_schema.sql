-- Fix available_leads_list function to match current schema
-- Issue: Function references non-existent l.verified column
-- Fix: Use proper email_status field and remove non-existent fields

-- Drop and recreate function to change return type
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
  email_status TEXT,
  contact_conversions INTEGER,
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
    l.email_status,
    l.contact_conversions,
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
    l.contact_conversions ASC NULLS LAST,    -- Lowest conversions first (most valuable)
    CASE WHEN l.email_status = 'verified' THEN 0 ELSE 1 END ASC, -- Verified emails first
    l.created_at DESC                        -- Newest leads when other factors equal
  LIMIT page_size 
  OFFSET offset_val;
END;
$$ LANGUAGE plpgsql;