-- Migration: Add client_id filtering to email_ready_leads view and RPC functions
-- Description: Fixes multi-tenant support by adding client_id filtering

-- =====================================================================
-- UPDATE EMAIL READY LEADS VIEW WITH CLIENT_ID
-- =====================================================================

-- Drop existing view 
DROP VIEW IF EXISTS email_ready_leads CASCADE;

-- Recreate view with client_id support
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
  c.updated_at                   AS company_updated_at,
  
  -- Multi-tenant support
  c.client_id                    AS client_id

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
COMMENT ON VIEW email_ready_leads IS 'View containing leads with verified emails from AI-enriched companies, ready for email campaigns (multi-tenant with client_id)';

-- =====================================================================
-- UPDATE RPC FUNCTIONS WITH CLIENT_ID SUPPORT
-- =====================================================================

-- Drop existing functions
DROP FUNCTION IF EXISTS public.get_email_ready_leads;
DROP FUNCTION IF EXISTS public.count_email_ready_leads;

-- Recreate get_email_ready_leads with client_id parameter
CREATE OR REPLACE FUNCTION public.get_email_ready_leads(
  client_id_param text DEFAULT NULL,
  q text DEFAULT NULL,
  function_groups text[] DEFAULT NULL,
  industries text[] DEFAULT NULL,
  sub_industries text[] DEFAULT NULL,
  market_segments text[] DEFAULT NULL,
  business_models text[] DEFAULT NULL,
  countries text[] DEFAULT NULL,
  company_size_min int DEFAULT NULL,
  company_size_max int DEFAULT NULL,
  sort_by text DEFAULT 'lead_created_at',
  direction text DEFAULT 'desc',
  page int DEFAULT 1,
  page_size int DEFAULT 25
)
RETURNS SETOF email_ready_leads
LANGUAGE sql
STABLE
SECURITY INVOKER
AS $$
  WITH base_filtered AS (
    SELECT erl.*
    FROM email_ready_leads erl
    WHERE 
      -- Multi-tenant filtering
      (client_id_param IS NULL OR erl.client_id = client_id_param::uuid)
      -- Text search across key fields
      AND (q IS NULL OR (
        COALESCE(erl.full_name, '')     ILIKE '%' || q || '%' OR
        COALESCE(erl.email, '')         ILIKE '%' || q || '%' OR
        COALESCE(erl.company_name, '')  ILIKE '%' || q || '%' OR
        COALESCE(erl.job_title, '')     ILIKE '%' || q || '%'
      ))
      -- Function group filter
      AND (
        function_groups IS NULL OR
        lower(trim(COALESCE(erl.function_group, ''))) = ANY(
          SELECT lower(trim(unnest(function_groups)))
        )
      )
      -- Industry filter
      AND (
        industries IS NULL OR
        lower(trim(COALESCE(erl.ai_industry, ''))) = ANY(
          SELECT lower(trim(unnest(industries)))
        )
      )
      -- Sub-industry filter
      AND (
        sub_industries IS NULL OR
        lower(trim(COALESCE(erl.ai_subindustry, ''))) = ANY(
          SELECT lower(trim(unnest(sub_industries)))
        )
      )
      -- Market segment filter
      AND (
        market_segments IS NULL OR
        lower(trim(COALESCE(erl.market_segment, ''))) = ANY(
          SELECT lower(trim(unnest(market_segments)))
        )
      )
      -- Business model filter
      AND (
        business_models IS NULL OR
        lower(trim(COALESCE(erl.business_model, ''))) = ANY(
          SELECT lower(trim(unnest(business_models)))
        )
      )
      -- Country filter
      AND (
        countries IS NULL OR
        lower(trim(COALESCE(erl.country, ''))) = ANY(
          SELECT lower(trim(unnest(countries)))
        )
      )
      -- Company size filters
      AND (
        company_size_min IS NULL OR 
        CASE 
          WHEN erl.employee_count ~ '^[0-9]+$' THEN erl.employee_count::int >= company_size_min
          WHEN erl.employee_count ~ '^[0-9]+-[0-9]+$' THEN 
            split_part(erl.employee_count, '-', 2)::int >= company_size_min
          ELSE true
        END
      )
      AND (
        company_size_max IS NULL OR 
        CASE 
          WHEN erl.employee_count ~ '^[0-9]+$' THEN erl.employee_count::int <= company_size_max
          WHEN erl.employee_count ~ '^[0-9]+-[0-9]+$' THEN 
            split_part(erl.employee_count, '-', 1)::int <= company_size_max
          ELSE true
        END
      )
  )
  SELECT *
  FROM base_filtered
  ORDER BY
    CASE WHEN sort_by = 'lead_created_at' AND direction = 'asc'
         THEN lead_created_at END ASC NULLS LAST,
    CASE WHEN sort_by = 'lead_created_at' AND direction = 'desc'
         THEN lead_created_at END DESC NULLS LAST,
    CASE WHEN sort_by = 'full_name' AND direction = 'asc'
         THEN lower(full_name) END ASC NULLS LAST,
    CASE WHEN sort_by = 'full_name' AND direction = 'desc'
         THEN lower(full_name) END DESC NULLS LAST,
    CASE WHEN sort_by = 'company_name' AND direction = 'asc'
         THEN lower(company_name) END ASC NULLS LAST,
    CASE WHEN sort_by = 'company_name' AND direction = 'desc'
         THEN lower(company_name) END DESC NULLS LAST,
    CASE WHEN sort_by = 'contact_conversions' AND direction = 'asc'
         THEN contact_conversions END ASC NULLS LAST,
    CASE WHEN sort_by = 'contact_conversions' AND direction = 'desc'
         THEN contact_conversions END DESC NULLS LAST,
    lead_created_at DESC
  OFFSET GREATEST((page - 1), 0) * page_size
  LIMIT page_size;
$$;

-- Recreate count_email_ready_leads with client_id parameter
CREATE OR REPLACE FUNCTION public.count_email_ready_leads(
  client_id_param text DEFAULT NULL,
  q text DEFAULT NULL,
  function_groups text[] DEFAULT NULL,
  industries text[] DEFAULT NULL,
  sub_industries text[] DEFAULT NULL,
  market_segments text[] DEFAULT NULL,
  business_models text[] DEFAULT NULL,
  countries text[] DEFAULT NULL,
  company_size_min int DEFAULT NULL,
  company_size_max int DEFAULT NULL
)
RETURNS TABLE(total bigint)
LANGUAGE sql
STABLE
SECURITY INVOKER
AS $$
  SELECT COUNT(*)::bigint AS total
  FROM (
    SELECT 1
    FROM email_ready_leads erl
    WHERE 
      -- Multi-tenant filtering
      (client_id_param IS NULL OR erl.client_id = client_id_param::uuid)
      -- Same filtering logic as get_email_ready_leads
      AND (q IS NULL OR (
        COALESCE(erl.full_name, '')     ILIKE '%' || q || '%' OR
        COALESCE(erl.email, '')         ILIKE '%' || q || '%' OR
        COALESCE(erl.company_name, '')  ILIKE '%' || q || '%' OR
        COALESCE(erl.job_title, '')     ILIKE '%' || q || '%'
      ))
      AND (
        function_groups IS NULL OR
        lower(trim(COALESCE(erl.function_group, ''))) = ANY(
          SELECT lower(trim(unnest(function_groups)))
        )
      )
      AND (
        industries IS NULL OR
        lower(trim(COALESCE(erl.ai_industry, ''))) = ANY(
          SELECT lower(trim(unnest(industries)))
        )
      )
      AND (
        sub_industries IS NULL OR
        lower(trim(COALESCE(erl.ai_subindustry, ''))) = ANY(
          SELECT lower(trim(unnest(sub_industries)))
        )
      )
      AND (
        market_segments IS NULL OR
        lower(trim(COALESCE(erl.market_segment, ''))) = ANY(
          SELECT lower(trim(unnest(market_segments)))
        )
      )
      AND (
        business_models IS NULL OR
        lower(trim(COALESCE(erl.business_model, ''))) = ANY(
          SELECT lower(trim(unnest(business_models)))
        )
      )
      AND (
        countries IS NULL OR
        lower(trim(COALESCE(erl.country, ''))) = ANY(
          SELECT lower(trim(unnest(countries)))
        )
      )
      AND (
        company_size_min IS NULL OR 
        CASE 
          WHEN erl.employee_count ~ '^[0-9]+$' THEN erl.employee_count::int >= company_size_min
          WHEN erl.employee_count ~ '^[0-9]+-[0-9]+$' THEN 
            split_part(erl.employee_count, '-', 2)::int >= company_size_min
          ELSE true
        END
      )
      AND (
        company_size_max IS NULL OR 
        CASE 
          WHEN erl.employee_count ~ '^[0-9]+$' THEN erl.employee_count::int <= company_size_max
          WHEN erl.employee_count ~ '^[0-9]+-[0-9]+$' THEN 
            split_part(erl.employee_count, '-', 1)::int <= company_size_max
          ELSE true
        END
      )
  ) counted;
$$;

-- Add helpful comments
COMMENT ON FUNCTION get_email_ready_leads IS 'Get email ready leads with multi-tenant client_id filtering, sorting and pagination';
COMMENT ON FUNCTION count_email_ready_leads IS 'Count email ready leads with multi-tenant client_id filtering (for pagination)';

-- =====================================================================
-- UPDATE FILTER OPTIONS RPC FUNCTIONS WITH CLIENT_ID SUPPORT
-- =====================================================================

-- Drop existing filter option functions
DROP FUNCTION IF EXISTS public.get_email_ready_leads_function_groups;
DROP FUNCTION IF EXISTS public.get_email_ready_leads_industries;
DROP FUNCTION IF EXISTS public.get_email_ready_leads_market_segments;
DROP FUNCTION IF EXISTS public.get_email_ready_leads_business_models;
DROP FUNCTION IF EXISTS public.get_email_ready_leads_countries;

-- Recreate function groups with client_id support
CREATE OR REPLACE FUNCTION public.get_email_ready_leads_function_groups(
  client_id_param text DEFAULT NULL
)
RETURNS TABLE(function_group text, count bigint)
LANGUAGE sql
STABLE
SECURITY INVOKER
AS $$
  SELECT 
    TRIM(erl.function_group) as function_group,
    COUNT(*) as count
  FROM email_ready_leads erl
  WHERE erl.function_group IS NOT NULL 
    AND TRIM(erl.function_group) != ''
    AND (client_id_param IS NULL OR erl.client_id = client_id_param::uuid)
  GROUP BY TRIM(erl.function_group)
  ORDER BY count DESC, function_group ASC;
$$;

-- Recreate industries with client_id support
CREATE OR REPLACE FUNCTION public.get_email_ready_leads_industries(
  client_id_param text DEFAULT NULL
)
RETURNS TABLE(industry text, count bigint)
LANGUAGE sql
STABLE
SECURITY INVOKER
AS $$
  SELECT 
    TRIM(erl.ai_industry) as industry,
    COUNT(*) as count
  FROM email_ready_leads erl
  WHERE erl.ai_industry IS NOT NULL 
    AND TRIM(erl.ai_industry) != ''
    AND (client_id_param IS NULL OR erl.client_id = client_id_param::uuid)
  GROUP BY TRIM(erl.ai_industry)
  ORDER BY count DESC, industry ASC;
$$;

-- Recreate market segments with client_id support
CREATE OR REPLACE FUNCTION public.get_email_ready_leads_market_segments(
  client_id_param text DEFAULT NULL
)
RETURNS TABLE(market_segment text, count bigint)
LANGUAGE sql
STABLE
SECURITY INVOKER
AS $$
  SELECT 
    TRIM(erl.market_segment) as market_segment,
    COUNT(*) as count
  FROM email_ready_leads erl
  WHERE erl.market_segment IS NOT NULL 
    AND TRIM(erl.market_segment) != ''
    AND (client_id_param IS NULL OR erl.client_id = client_id_param::uuid)
  GROUP BY TRIM(erl.market_segment)
  ORDER BY count DESC, market_segment ASC;
$$;

-- Recreate business models with client_id support
CREATE OR REPLACE FUNCTION public.get_email_ready_leads_business_models(
  client_id_param text DEFAULT NULL
)
RETURNS TABLE(business_model text, count bigint)
LANGUAGE sql
STABLE
SECURITY INVOKER
AS $$
  SELECT 
    TRIM(erl.business_model) as business_model,
    COUNT(*) as count
  FROM email_ready_leads erl
  WHERE erl.business_model IS NOT NULL 
    AND TRIM(erl.business_model) != ''
    AND (client_id_param IS NULL OR erl.client_id = client_id_param::uuid)
  GROUP BY TRIM(erl.business_model)
  ORDER BY count DESC, business_model ASC;
$$;

-- Recreate countries with client_id support
CREATE OR REPLACE FUNCTION public.get_email_ready_leads_countries(
  client_id_param text DEFAULT NULL
)
RETURNS TABLE(country text, count bigint)
LANGUAGE sql
STABLE
SECURITY INVOKER
AS $$
  SELECT 
    TRIM(erl.country) as country,
    COUNT(*) as count
  FROM email_ready_leads erl
  WHERE erl.country IS NOT NULL 
    AND TRIM(erl.country) != ''
    AND (client_id_param IS NULL OR erl.client_id = client_id_param::uuid)
  GROUP BY TRIM(erl.country)
  ORDER BY count DESC, country ASC;
$$;

-- Add helpful comments for filter option functions
COMMENT ON FUNCTION get_email_ready_leads_function_groups IS 'Get distinct function groups from email ready leads with multi-tenant client_id filtering';
COMMENT ON FUNCTION get_email_ready_leads_industries IS 'Get distinct industries from email ready leads with multi-tenant client_id filtering';
COMMENT ON FUNCTION get_email_ready_leads_market_segments IS 'Get distinct market segments from email ready leads with multi-tenant client_id filtering';
COMMENT ON FUNCTION get_email_ready_leads_business_models IS 'Get distinct business models from email ready leads with multi-tenant client_id filtering';
COMMENT ON FUNCTION get_email_ready_leads_countries IS 'Get distinct countries from email ready leads with multi-tenant client_id filtering';