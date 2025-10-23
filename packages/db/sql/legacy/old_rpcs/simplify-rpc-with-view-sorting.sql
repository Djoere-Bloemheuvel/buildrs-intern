-- Simplify RPC functions since available_leads view now has built-in priority sorting
-- The view handles the default sorting, RPC only needs to handle custom sort requests

-- Update get_available_leads to rely on view's default sorting
CREATE OR REPLACE FUNCTION get_available_leads(
  target_client_id UUID,
  p_q TEXT DEFAULT NULL,
  p_verified BOOLEAN DEFAULT NULL,
  p_function_groups TEXT[] DEFAULT NULL,
  p_industries TEXT[] DEFAULT NULL,
  p_sub_industries TEXT[] DEFAULT NULL,
  p_locations TEXT[] DEFAULT NULL,
  p_market_segments TEXT[] DEFAULT NULL,
  p_business_models TEXT[] DEFAULT NULL,
  p_company_size_min INTEGER DEFAULT NULL,
  p_company_size_max INTEGER DEFAULT NULL,
  p_sort_by TEXT DEFAULT NULL,
  p_direction TEXT DEFAULT 'asc',
  p_page INTEGER DEFAULT 1,
  p_page_size INTEGER DEFAULT 25
)
RETURNS TABLE(
  lead_id UUID,
  company_id UUID,
  first_name TEXT,
  last_name TEXT,
  email TEXT,
  phone TEXT,
  job_title TEXT,
  function_group TEXT,
  verified BOOLEAN,
  conversions INTEGER,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ,
  linkedin_url TEXT,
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
  business_model TEXT
) AS $$
DECLARE
  offset_val INTEGER := (p_page - 1) * p_page_size;
  order_clause TEXT;
BEGIN
  -- Validate sort direction
  IF p_direction NOT IN ('asc', 'desc') THEN
    p_direction := 'asc';
  END IF;
  
  -- Build order clause - DEFAULT: Use view's built-in priority sorting (no ORDER BY needed)
  IF p_sort_by IS NULL OR p_sort_by = 'conversions' THEN
    -- Use view's default priority sorting (conversions ASC, verified DESC, created_at DESC)
    order_clause := '';  -- Empty = use view's built-in ORDER BY
  ELSE
    -- Custom sorting requested - override view's sorting
    order_clause := 'ORDER BY ' || CASE 
      WHEN p_sort_by = 'first_name' THEN 'al.first_name'
      WHEN p_sort_by = 'last_name' THEN 'al.last_name'
      WHEN p_sort_by = 'company_name' THEN 'al.company_name'
      WHEN p_sort_by = 'verified' THEN 'al.verified'
      WHEN p_sort_by = 'created_at' THEN 'al.created_at'
      WHEN p_sort_by = 'industry' THEN 'al.industry'
      WHEN p_sort_by = 'job_title' THEN 'al.job_title'
      ELSE 'al.created_at'
    END || ' ' || p_direction;
  END IF;

  RETURN QUERY EXECUTE format('
    SELECT 
      al.lead_id,
      al.company_id,
      al.first_name,
      al.last_name,
      al.email,
      NULL::TEXT as phone,
      al.job_title,
      al.function_group,
      al.verified,
      al.conversions,
      al.created_at,
      al.updated_at,
      NULL::TEXT as linkedin_url,
      al.company_name,
      al.company_domain,
      al.company_size,
      al.industry,
      al.sub_industry,
      al.location,
      NULL::TEXT as city,
      NULL::TEXT as state,
      NULL::TEXT as company_linkedin_url,
      NULL::TEXT as market_segment,
      NULL::TEXT as business_model
    FROM available_leads al
    WHERE 1=1
      -- Free search query remains fuzzy (ILIKE) for flexibility
      AND ($1 IS NULL OR (
        al.first_name ILIKE ''%%'' || $1 || ''%%'' OR
        al.last_name ILIKE ''%%'' || $1 || ''%%'' OR
        al.company_name ILIKE ''%%'' || $1 || ''%%''
      ))
      -- All named filters use EXACT matching (no ILIKE)
      AND ($2 IS NULL OR al.verified = $2)
      AND ($3 IS NULL OR al.function_group = ANY($3))
      AND ($4 IS NULL OR al.industry = ANY($4))
      AND ($5 IS NULL OR al.sub_industry = ANY($5))
      AND ($6 IS NULL OR al.location = ANY($6))
      AND ($9 IS NULL OR al.company_size >= $9)
      AND ($10 IS NULL OR al.company_size <= $10)
    %s
    LIMIT $11 OFFSET $12
  ', order_clause)
  USING 
    p_q,
    p_verified,
    p_function_groups,
    p_industries,
    p_sub_industries,
    p_locations,
    p_market_segments,
    p_business_models,
    p_company_size_min,
    p_company_size_max,
    p_page_size,
    offset_val;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant permissions
GRANT EXECUTE ON FUNCTION get_available_leads TO authenticated;
GRANT EXECUTE ON FUNCTION get_available_leads TO anon;

-- Test the simplified RPC
SELECT 
  first_name,
  last_name, 
  company_name,
  conversions,
  verified,
  created_at::date
FROM get_available_leads('00000000-0000-0000-0000-000000000000'::uuid)
LIMIT 8;