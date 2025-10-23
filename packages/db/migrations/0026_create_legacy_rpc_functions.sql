-- Legacy RPC Functions for Database Module Compatibility
-- These functions provide backward compatibility with existing frontend code

-- Function for available_leads_list (used by database module)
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
) RETURNS TABLE (
  lead_id UUID,
  contact_id UUID,
  first_name TEXT,
  last_name TEXT,
  email TEXT,
  phone TEXT,
  job_title TEXT,
  function_group TEXT,
  verified BOOLEAN,
  linkedin_url TEXT,
  company_id UUID,
  company_name TEXT,
  company_domain TEXT,
  company_size INTEGER,
  industry TEXT,
  sub_industry TEXT,
  location TEXT,
  city TEXT,
  state TEXT,
  company_linkedin_url TEXT,
  market_segment TEXT,
  business_model TEXT,
  total_count BIGINT
) LANGUAGE plpgsql AS $$
DECLARE
  offset_val INTEGER;
  total_count_val BIGINT;
BEGIN
  -- Calculate offset
  offset_val := (page - 1) * page_size;
  
  -- Get total count first
  SELECT COUNT(DISTINCT l.id) INTO total_count_val
  FROM leads l
  JOIN companies c ON l.company_id = c.id
  LEFT JOIN contacts ct ON ct.company_id = c.id AND ct.client_id = target_client_id
  WHERE c.client_id = target_client_id
    AND (
      function_groups IS NULL OR 
      ct.job_title ILIKE ANY(function_groups)
    )
    AND (
      industries IS NULL OR 
      c.industry = ANY(industries)
    )
    AND (
      sub_industries IS NULL OR 
      c.sub_industry = ANY(sub_industries)
    )
    AND (
      locations IS NULL OR 
      c.location = ANY(locations)
    )
    AND (
      market_segments IS NULL OR 
      c.industry = ANY(market_segments) -- Fallback to industry for now
    )
    AND (
      business_models IS NULL OR 
      c.industry = ANY(business_models) -- Fallback to industry for now
    )
    AND (
      company_size_min IS NULL OR c.employees_count >= company_size_min
    )
    AND (
      company_size_max IS NULL OR c.employees_count <= company_size_max
    )
    AND (
      q IS NULL OR 
      (
        c.name ILIKE '%' || q || '%' OR
        ct.name ILIKE '%' || q || '%' OR
        ct.email ILIKE '%' || q || '%' OR
        c.domain ILIKE '%' || q || '%'
      )
    );

  -- Return paginated results with total count
  RETURN QUERY
  SELECT 
    l.id as lead_id,
    COALESCE(ct.id, l.id) as contact_id,
    COALESCE(split_part(ct.name, ' ', 1), 'Unknown') as first_name,
    COALESCE(split_part(ct.name, ' ', 2), '') as last_name,
    ct.email,
    ct.phone,
    ct.job_title,
    ct.job_title as function_group, -- Use job_title as function_group
    COALESCE(ct.verified, false) as verified,
    ct.linkedin_url,
    c.id as company_id,
    c.name as company_name,
    c.domain as company_domain,
    c.employees_count as company_size,
    c.industry,
    c.sub_industry,
    c.location,
    c.location as city, -- Use location as city for now
    NULL::TEXT as state,
    NULL::TEXT as company_linkedin_url,
    c.industry as market_segment, -- Fallback to industry
    c.industry as business_model, -- Fallback to industry
    total_count_val as total_count
  FROM leads l
  JOIN companies c ON l.company_id = c.id
  LEFT JOIN contacts ct ON ct.company_id = c.id AND ct.client_id = target_client_id
  WHERE c.client_id = target_client_id
    AND (
      function_groups IS NULL OR 
      ct.job_title ILIKE ANY(function_groups)
    )
    AND (
      industries IS NULL OR 
      c.industry = ANY(industries)
    )
    AND (
      sub_industries IS NULL OR 
      c.sub_industry = ANY(sub_industries)
    )
    AND (
      locations IS NULL OR 
      c.location = ANY(locations)
    )
    AND (
      market_segments IS NULL OR 
      c.industry = ANY(market_segments)
    )
    AND (
      business_models IS NULL OR 
      c.industry = ANY(business_models)
    )
    AND (
      company_size_min IS NULL OR c.employees_count >= company_size_min
    )
    AND (
      company_size_max IS NULL OR c.employees_count <= company_size_max
    )
    AND (
      q IS NULL OR 
      (
        c.name ILIKE '%' || q || '%' OR
        ct.name ILIKE '%' || q || '%' OR
        ct.email ILIKE '%' || q || '%' OR
        c.domain ILIKE '%' || q || '%'
      )
    )
  ORDER BY c.name, ct.name
  LIMIT page_size
  OFFSET offset_val;
END;
$$;

-- Function for get_my_credit_balances (credits system stub)
CREATE OR REPLACE FUNCTION get_my_credit_balances()
RETURNS TABLE (
  credit_type TEXT,
  balance INTEGER,
  last_updated TIMESTAMP WITH TIME ZONE,
  last_activity TIMESTAMP WITH TIME ZONE
) LANGUAGE plpgsql AS $$
BEGIN
  -- Return empty result set to prevent errors
  -- Credits system has been removed but some components may still call this
  RETURN;
END;
$$;

-- Grant execute permissions to authenticated users
GRANT EXECUTE ON FUNCTION available_leads_list(UUID, TEXT, TEXT[], TEXT[], TEXT[], TEXT[], TEXT[], TEXT[], INTEGER, INTEGER, INTEGER, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION get_my_credit_balances() TO authenticated;