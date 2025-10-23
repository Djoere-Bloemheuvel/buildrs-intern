-- Migration: Fix email_ready_leads view - Add proper company validation
-- Description: Ensures email_ready_leads only includes leads with valid companies and proper data

-- =====================================================================
-- UPDATE EMAIL READY LEADS VIEW WITH COMPANY VALIDATION
-- =====================================================================

-- Drop existing view to recreate with proper validation
DROP VIEW IF EXISTS email_ready_leads CASCADE;

-- Recreate the email_ready_leads view with enhanced company validation
CREATE VIEW email_ready_leads AS
SELECT 
  -- Lead informatie
  l.id                           AS lead_id,
  l.first_name                   AS first_name,
  l.last_name                    AS last_name,
  l.full_name                    AS full_name,
  l.email                        AS email,
  l.phone                        AS phone,
  l.job_title                    AS job_title,
  l.function_group               AS function_group,
  l.seniority                    AS seniority,
  l.linkedin_url                 AS linkedin_url,
  l.email_status                 AS email_status,
  l.contact_conversions          AS contact_conversions,
  l.reply_count                  AS reply_count,
  l.positive_reply_count         AS positive_reply_count,
  l.aggressive_reply_count       AS aggressive_reply_count,
  l.do_not_contact              AS do_not_contact,
  l.created_at                   AS lead_created_at,
  l.updated_at                   AS lead_updated_at,
  l.linkedin_id                  AS linkedin_id,
  l.ai_functions_enriched        AS ai_functions_enriched,
  l.enrichment_attempt_count     AS enrichment_attempt_count,
  
  -- Company informatie
  c.id                           AS company_id,
  c.name                         AS company_name,
  c.domain                       AS company_domain,
  c.website                      AS website,
  c.employee_count               AS employee_count,
  c.revenue_range                AS revenue_range,
  c.ai_industry                  AS ai_industry,
  c.ai_subindustry               AS ai_subindustry,
  c.market_segment               AS market_segment,
  c.business_model               AS business_model,
  c.city                         AS city,
  c.state                        AS state,
  c.country                      AS country,
  c.company_linkedin_url         AS company_linkedin_url,
  c.linkedin_description         AS linkedin_description,
  c.founded_year                 AS founded_year,
  c.linkedin_industry            AS linkedin_industry,
  c.ai_enriched                  AS ai_enriched,
  c.ai_summary                   AS ai_summary,
  c.ai_description               AS ai_description,
  c.company_phone                AS company_phone,
  c.company_keywords             AS company_keywords,
  c.company_technologies         AS company_technologies,
  c.industry_id                  AS industry_id,
  c.company_country_code         AS company_country_code,
  c.enrichment_errors            AS enrichment_errors,
  c.company_linkedin_id          AS company_linkedin_id,
  c.linkedin_location            AS linkedin_location,
  c.created_at                   AS company_created_at,
  c.updated_at                   AS company_updated_at

FROM leads l
INNER JOIN companies c ON l.company_id = c.id
WHERE 
  -- Lead must have a valid company_id
  l.company_id IS NOT NULL
  -- Company must exist and have a name
  AND c.id IS NOT NULL
  AND c.name IS NOT NULL
  AND TRIM(c.name) != ''
  -- Company must be AI enriched
  AND c.ai_enriched = true
  -- Lead must have a valid email address
  AND l.email IS NOT NULL 
  AND TRIM(l.email) != ''
  -- Lead functions must be AI enriched
  AND l.ai_functions_enriched = true
  -- Email must be verified
  AND l.email_status = 'verified'
  -- Lead must not be on do-not-contact list
  AND (l.do_not_contact = false OR l.do_not_contact IS NULL);

-- Add helpful comment
COMMENT ON VIEW email_ready_leads IS 'View containing leads with verified emails from valid AI-enriched companies, ready for email campaigns';

-- Update existing indexes for better performance with new filtering
DROP INDEX IF EXISTS idx_leads_email_ready;
DROP INDEX IF EXISTS idx_companies_ai_enriched;

-- Create enhanced indexes
CREATE INDEX IF NOT EXISTS idx_leads_email_ready_enhanced ON leads(company_id, ai_functions_enriched, email_status, do_not_contact) 
WHERE company_id IS NOT NULL AND ai_functions_enriched = true AND email_status = 'verified' AND (do_not_contact = false OR do_not_contact IS NULL);

CREATE INDEX IF NOT EXISTS idx_companies_ai_enriched_valid ON companies(id, ai_enriched, name) 
WHERE ai_enriched = true AND name IS NOT NULL AND TRIM(name) != '';

-- Helpful diagnostic comments
COMMENT ON INDEX idx_leads_email_ready_enhanced IS 'Optimized index for email-ready leads with company validation';
COMMENT ON INDEX idx_companies_ai_enriched_valid IS 'Optimized index for valid AI-enriched companies';