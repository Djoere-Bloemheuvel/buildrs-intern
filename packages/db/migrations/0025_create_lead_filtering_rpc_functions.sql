-- RPC Functions for Lead Filtering
-- These functions support the segments functionality by providing filtered lead data

-- Function to get available leads based on filters
CREATE OR REPLACE FUNCTION get_available_leads(
  p_client_id UUID,
  p_filters JSONB DEFAULT '{}',
  p_limit INTEGER DEFAULT 50,
  p_offset INTEGER DEFAULT 0
) RETURNS TABLE (
  lead_id UUID,
  company_id UUID,
  company_name TEXT,
  company_domain TEXT,
  company_industry TEXT,
  company_sub_industry TEXT,
  company_location TEXT,
  company_employees_count INTEGER,
  contact_id UUID,
  contact_name TEXT,
  contact_email TEXT,
  contact_title TEXT,
  contact_linkedin_url TEXT
) LANGUAGE plpgsql AS $$
BEGIN
  RETURN QUERY
  SELECT 
    l.id as lead_id,
    c.id as company_id,
    c.name as company_name,
    c.domain as company_domain,
    c.industry as company_industry,
    c.sub_industry as company_sub_industry,
    c.location as company_location,
    c.employees_count as company_employees_count,
    ct.id as contact_id,
    ct.name as contact_name,
    ct.email as contact_email,
    ct.title as contact_title,
    ct.linkedin_url as contact_linkedin_url
  FROM leads l
  JOIN companies c ON l.company_id = c.id
  LEFT JOIN contacts ct ON ct.company_id = c.id AND ct.client_id = p_client_id
  WHERE c.client_id = p_client_id
    AND (
      p_filters = '{}' OR
      (
        (p_filters->>'industry' IS NULL OR c.industry ILIKE '%' || (p_filters->>'industry') || '%') AND
        (p_filters->>'sub_industry' IS NULL OR c.sub_industry ILIKE '%' || (p_filters->>'sub_industry') || '%') AND
        (p_filters->>'location' IS NULL OR c.location ILIKE '%' || (p_filters->>'location') || '%') AND
        (p_filters->>'min_employees' IS NULL OR c.employees_count >= (p_filters->>'min_employees')::INTEGER) AND
        (p_filters->>'max_employees' IS NULL OR c.employees_count <= (p_filters->>'max_employees')::INTEGER)
      )
    )
  ORDER BY c.name, ct.name
  LIMIT p_limit
  OFFSET p_offset;
END;
$$;

-- Function to count available leads based on filters
CREATE OR REPLACE FUNCTION count_available_leads(
  p_client_id UUID,
  p_filters JSONB DEFAULT '{}'
) RETURNS INTEGER LANGUAGE plpgsql AS $$
DECLARE
  lead_count INTEGER;
BEGIN
  SELECT COUNT(DISTINCT l.id)
  INTO lead_count
  FROM leads l
  JOIN companies c ON l.company_id = c.id
  WHERE c.client_id = p_client_id
    AND (
      p_filters = '{}' OR
      (
        (p_filters->>'industry' IS NULL OR c.industry ILIKE '%' || (p_filters->>'industry') || '%') AND
        (p_filters->>'sub_industry' IS NULL OR c.sub_industry ILIKE '%' || (p_filters->>'sub_industry') || '%') AND
        (p_filters->>'location' IS NULL OR c.location ILIKE '%' || (p_filters->>'location') || '%') AND
        (p_filters->>'min_employees' IS NULL OR c.employees_count >= (p_filters->>'min_employees')::INTEGER) AND
        (p_filters->>'max_employees' IS NULL OR c.employees_count <= (p_filters->>'max_employees')::INTEGER)
      )
    );
  
  RETURN COALESCE(lead_count, 0);
END;
$$;

-- Function to get available industries for filtering
CREATE OR REPLACE FUNCTION get_available_industries(
  p_client_id UUID
) RETURNS TABLE (
  industry TEXT,
  lead_count INTEGER
) LANGUAGE plpgsql AS $$
BEGIN
  RETURN QUERY
  SELECT 
    c.industry,
    COUNT(DISTINCT l.id)::INTEGER as lead_count
  FROM leads l
  JOIN companies c ON l.company_id = c.id
  WHERE c.client_id = p_client_id
    AND c.industry IS NOT NULL
    AND c.industry != ''
  GROUP BY c.industry
  ORDER BY lead_count DESC, c.industry;
END;
$$;

-- Function to get available sub-industries for filtering
CREATE OR REPLACE FUNCTION get_available_sub_industries(
  p_client_id UUID,
  p_industry TEXT DEFAULT NULL
) RETURNS TABLE (
  sub_industry TEXT,
  lead_count INTEGER
) LANGUAGE plpgsql AS $$
BEGIN
  RETURN QUERY
  SELECT 
    c.sub_industry,
    COUNT(DISTINCT l.id)::INTEGER as lead_count
  FROM leads l
  JOIN companies c ON l.company_id = c.id
  WHERE c.client_id = p_client_id
    AND c.sub_industry IS NOT NULL
    AND c.sub_industry != ''
    AND (p_industry IS NULL OR c.industry ILIKE '%' || p_industry || '%')
  GROUP BY c.sub_industry
  ORDER BY lead_count DESC, c.sub_industry;
END;
$$;

-- Function to get available locations for filtering
CREATE OR REPLACE FUNCTION get_available_locations(
  p_client_id UUID
) RETURNS TABLE (
  location TEXT,
  lead_count INTEGER
) LANGUAGE plpgsql AS $$
BEGIN
  RETURN QUERY
  SELECT 
    c.location,
    COUNT(DISTINCT l.id)::INTEGER as lead_count
  FROM leads l
  JOIN companies c ON l.company_id = c.id
  WHERE c.client_id = p_client_id
    AND c.location IS NOT NULL
    AND c.location != ''
  GROUP BY c.location
  ORDER BY lead_count DESC, c.location;
END;
$$;

-- Function to update segment lead counts (for background jobs)
CREATE OR REPLACE FUNCTION update_segment_lead_counts(
  p_client_id UUID DEFAULT NULL
) RETURNS INTEGER LANGUAGE plpgsql AS $$
DECLARE
  segment_record RECORD;
  new_count INTEGER;
  updated_count INTEGER := 0;
BEGIN
  FOR segment_record IN 
    SELECT id, client_id, filters 
    FROM segments 
    WHERE p_client_id IS NULL OR client_id = p_client_id
  LOOP
    SELECT count_available_leads(segment_record.client_id, segment_record.filters)
    INTO new_count;
    
    UPDATE segments 
    SET 
      lead_count = new_count,
      last_updated = NOW()
    WHERE id = segment_record.id;
    
    updated_count := updated_count + 1;
  END LOOP;
  
  RETURN updated_count;
END;
$$;

-- Grant execute permissions to authenticated users
GRANT EXECUTE ON FUNCTION get_available_leads(UUID, JSONB, INTEGER, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION count_available_leads(UUID, JSONB) TO authenticated;
GRANT EXECUTE ON FUNCTION get_available_industries(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION get_available_sub_industries(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION get_available_locations(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION update_segment_lead_counts(UUID) TO authenticated;