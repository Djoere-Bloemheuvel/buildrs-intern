-- =====================================================================
-- FIX AVAILABLE LEADS VIEW - Correct schema based on actual database
-- =====================================================================

SET search_path = public;

-- Drop existing functions that depend on the view
DROP FUNCTION IF EXISTS public.get_available_leads CASCADE;
DROP FUNCTION IF EXISTS public.count_available_leads CASCADE;

-- Drop existing view to recreate it with correct schema
DROP VIEW IF EXISTS available_leads CASCADE;

-- Recreate the view with market_segment and business_model - CORRECTED SCHEMA
CREATE VIEW available_leads AS
SELECT
  -- Lead fields (all flat) - Note: leads table doesn't have client_id, but companies does
  l.id                           AS lead_id,
  c.client_id                    AS client_id,  -- Get client_id from companies table
  l.company_id                   AS company_id,
  COALESCE(
    NULLIF(TRIM(l.full_name), ''),
    TRIM(CONCAT(
      l.first_name, 
      CASE WHEN l.last_name IS NOT NULL AND TRIM(l.last_name) != '' 
           THEN ' ' || l.last_name 
           ELSE '' END
    ))
  )                              AS full_name,
  l.first_name                   AS first_name,
  l.last_name                    AS last_name,
  l.email                        AS email,
  l.phone                        AS phone,
  l.job_title                    AS job_title,
  l.function_group               AS function_group,
  l.verified                     AS verified,
  l.conversions                  AS conversions,
  l.linkedinurl                  AS linkedin_url,
  l.created_at                   AS created_at,
  l.updated_at                   AS updated_at,
  
  -- Company fields (all flat except keywords)
  c.name                         AS company_name,
  c.domain                       AS company_domain,
  c.size                         AS company_size,
  c.industry                     AS industry,
  c.sub_industry                 AS sub_industry,
  c.location                     AS location,
  c.city                         AS city,
  c.state                        AS state,
  c.linkedin_url                 AS company_linkedin_url,
  c.website_url                  AS company_website,
  c.company_summary              AS company_summary,
  c.short_summary                AS company_short_summary,
  
  -- NEW: Market segment and business model columns
  c.market_segment               AS market_segment,
  c.business_model               AS business_model,
  
  -- Only JSONB field (as requested)
  c.keywords                     AS keywords

FROM leads l
JOIN companies c ON c.id = l.company_id;

-- Check if view was created successfully
SELECT 'available_leads view created successfully' AS status;

-- Test the view with a simple query
SELECT 
  COUNT(*) AS total_available_leads,
  COUNT(DISTINCT client_id) AS unique_clients,
  COUNT(market_segment) AS leads_with_market_segment,
  COUNT(business_model) AS leads_with_business_model
FROM available_leads;