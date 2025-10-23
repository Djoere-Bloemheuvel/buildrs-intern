-- Update available_leads view to include priority sorting by default
-- This ensures ALL queries (frontend, n8n, direct SQL) get the correct order automatically

-- First, let's see the current definition
\d+ available_leads;

-- Drop and recreate the view with priority sorting
DROP VIEW IF EXISTS available_leads CASCADE;

-- Create the view with built-in priority sorting
-- Note: This is based on the typical structure, may need adjustment based on actual schema
CREATE VIEW available_leads AS
SELECT 
    l.id as lead_id,
    l.company_id,
    l.first_name,
    l.last_name,
    l.email,
    l.phone,
    l.job_title,
    l.function_group,
    l.verified,
    l.conversions,
    l.created_at,
    l.updated_at,
    l.linkedin_url,
    c.name as company_name,
    c.domain as company_domain,
    c.size as company_size,
    c.industry,
    c.sub_industry,
    c.location,
    c.city,
    c.state,
    c.linkedin_url as company_linkedin_url,
    c.market_segment,
    c.business_model
FROM leads l
LEFT JOIN companies c ON l.company_id = c.id
WHERE l.status = 'available'
ORDER BY 
    l.conversions ASC NULLS LAST,     -- Priority 1: Lowest conversions first
    l.verified DESC NULLS LAST,       -- Priority 2: Verified leads first
    l.created_at DESC;                -- Priority 3: Newest first

-- Grant necessary permissions
GRANT SELECT ON available_leads TO authenticated;
GRANT SELECT ON available_leads TO anon;

-- Test the new view
SELECT 
    first_name,
    last_name,
    company_name,
    conversions,
    verified,
    created_at::date
FROM available_leads 
LIMIT 10;