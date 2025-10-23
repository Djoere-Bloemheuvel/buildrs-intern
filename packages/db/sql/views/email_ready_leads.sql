-- =====================================================================
-- EMAIL READY LEADS VIEW
-- =====================================================================
-- View that joins leads and companies, showing only leads that are ready
-- for email campaigns based on AI enrichment and email verification status
-- =====================================================================

SET search_path = public;

-- Drop existing view if it exists
DROP VIEW IF EXISTS email_ready_leads CASCADE;

-- Create the email_ready_leads view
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
  c.employee_count               AS employee_count,  -- Now integer type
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
  -- Company must be AI enriched
  c.ai_enriched = true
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
COMMENT ON VIEW email_ready_leads IS 'View containing leads with verified emails from AI-enriched companies, ready for email campaigns';

-- =====================================================================
-- COMPLETION SUMMARY
-- =====================================================================

DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '🎉 ===== EMAIL READY LEADS VIEW CREATED =====';
  RAISE NOTICE '';
  RAISE NOTICE '✅ View Created: email_ready_leads';
  RAISE NOTICE '';
  RAISE NOTICE '🔍 Filter Criteria Applied:';
  RAISE NOTICE '   • companies.ai_enriched = true';
  RAISE NOTICE '   • leads.email IS NOT NULL AND not empty';
  RAISE NOTICE '   • leads.ai_functions_enriched = true';
  RAISE NOTICE '   • leads.email_status = ''verified''';
  RAISE NOTICE '   • leads.do_not_contact = false or NULL';
  RAISE NOTICE '';
  RAISE NOTICE '📊 Ready for email campaign targeting!';
  RAISE NOTICE '';
END $$;