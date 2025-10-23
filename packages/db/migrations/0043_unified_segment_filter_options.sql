-- Migration: Create unified segment filter options RPC function
-- Description: Single RPC function that returns all filter options with include/exclude support

-- =====================================================================
-- UNIFIED SEGMENT FILTER OPTIONS FUNCTION
-- =====================================================================

CREATE OR REPLACE FUNCTION public.get_segment_filter_options(
  -- Current include filters
  p_included_function_groups text[] DEFAULT NULL,
  p_included_industries text[] DEFAULT NULL,
  p_included_sub_industries text[] DEFAULT NULL,
  p_included_market_segments text[] DEFAULT NULL,
  p_included_business_models text[] DEFAULT NULL,
  p_included_countries text[] DEFAULT NULL,
  p_included_states text[] DEFAULT NULL,
  p_included_cities text[] DEFAULT NULL,
  p_included_seniorities text[] DEFAULT NULL,
  p_included_job_titles text[] DEFAULT NULL,
  
  -- Current exclude filters
  p_excluded_function_groups text[] DEFAULT NULL,
  p_excluded_industries text[] DEFAULT NULL,
  p_excluded_sub_industries text[] DEFAULT NULL,
  p_excluded_market_segments text[] DEFAULT NULL,
  p_excluded_business_models text[] DEFAULT NULL,
  p_excluded_countries text[] DEFAULT NULL,
  p_excluded_states text[] DEFAULT NULL,
  p_excluded_cities text[] DEFAULT NULL,
  p_excluded_seniorities text[] DEFAULT NULL,
  p_excluded_job_titles text[] DEFAULT NULL,
  
  -- Company size filters
  p_company_size_min int DEFAULT NULL,
  p_company_size_max int DEFAULT NULL
)
RETURNS TABLE(
  filter_type text,
  filter_value text,
  count bigint
)
LANGUAGE sql
STABLE
SECURITY INVOKER
AS $$
  WITH base_leads AS (
    SELECT *
    FROM email_ready_leads erl
    WHERE 
      -- Apply current include filters
      (
        p_included_function_groups IS NULL OR
        lower(trim(COALESCE(erl.function_group, ''))) = ANY(
          SELECT lower(trim(unnest(p_included_function_groups)))
        )
      )
      AND (
        p_included_industries IS NULL OR
        lower(trim(COALESCE(erl.ai_industry, ''))) = ANY(
          SELECT lower(trim(unnest(p_included_industries)))
        )
      )
      AND (
        p_included_sub_industries IS NULL OR
        lower(trim(COALESCE(erl.ai_subindustry, ''))) = ANY(
          SELECT lower(trim(unnest(p_included_sub_industries)))
        )
      )
      AND (
        p_included_market_segments IS NULL OR
        lower(trim(COALESCE(erl.market_segment, ''))) = ANY(
          SELECT lower(trim(unnest(p_included_market_segments)))
        )
      )
      AND (
        p_included_business_models IS NULL OR
        lower(trim(COALESCE(erl.business_model, ''))) = ANY(
          SELECT lower(trim(unnest(p_included_business_models)))
        )
      )
      AND (
        p_included_countries IS NULL OR
        lower(trim(COALESCE(erl.country, ''))) = ANY(
          SELECT lower(trim(unnest(p_included_countries)))
        )
      )
      AND (
        p_included_states IS NULL OR
        lower(trim(COALESCE(erl.state, ''))) = ANY(
          SELECT lower(trim(unnest(p_included_states)))
        )
      )
      AND (
        p_included_cities IS NULL OR
        lower(trim(COALESCE(erl.city, ''))) = ANY(
          SELECT lower(trim(unnest(p_included_cities)))
        )
      )
      AND (
        p_included_seniorities IS NULL OR
        lower(trim(COALESCE(erl.seniority, ''))) = ANY(
          SELECT lower(trim(unnest(p_included_seniorities)))
        )
      )
      AND (
        p_included_job_titles IS NULL OR
        lower(trim(COALESCE(erl.job_title, ''))) = ANY(
          SELECT lower(trim(unnest(p_included_job_titles)))
        )
      )
      
      -- Apply current exclude filters
      AND (
        p_excluded_function_groups IS NULL OR
        NOT (lower(trim(COALESCE(erl.function_group, ''))) = ANY(
          SELECT lower(trim(unnest(p_excluded_function_groups)))
        ))
      )
      AND (
        p_excluded_industries IS NULL OR
        NOT (lower(trim(COALESCE(erl.ai_industry, ''))) = ANY(
          SELECT lower(trim(unnest(p_excluded_industries)))
        ))
      )
      AND (
        p_excluded_sub_industries IS NULL OR
        NOT (lower(trim(COALESCE(erl.ai_subindustry, ''))) = ANY(
          SELECT lower(trim(unnest(p_excluded_sub_industries)))
        ))
      )
      AND (
        p_excluded_market_segments IS NULL OR
        NOT (lower(trim(COALESCE(erl.market_segment, ''))) = ANY(
          SELECT lower(trim(unnest(p_excluded_market_segments)))
        ))
      )
      AND (
        p_excluded_business_models IS NULL OR
        NOT (lower(trim(COALESCE(erl.business_model, ''))) = ANY(
          SELECT lower(trim(unnest(p_excluded_business_models)))
        ))
      )
      AND (
        p_excluded_countries IS NULL OR
        NOT (lower(trim(COALESCE(erl.country, ''))) = ANY(
          SELECT lower(trim(unnest(p_excluded_countries)))
        ))
      )
      AND (
        p_excluded_states IS NULL OR
        NOT (lower(trim(COALESCE(erl.state, ''))) = ANY(
          SELECT lower(trim(unnest(p_excluded_states)))
        ))
      )
      AND (
        p_excluded_cities IS NULL OR
        NOT (lower(trim(COALESCE(erl.city, ''))) = ANY(
          SELECT lower(trim(unnest(p_excluded_cities)))
        ))
      )
      AND (
        p_excluded_seniorities IS NULL OR
        NOT (lower(trim(COALESCE(erl.seniority, ''))) = ANY(
          SELECT lower(trim(unnest(p_excluded_seniorities)))
        ))
      )
      AND (
        p_excluded_job_titles IS NULL OR
        NOT (lower(trim(COALESCE(erl.job_title, ''))) = ANY(
          SELECT lower(trim(unnest(p_excluded_job_titles)))
        ))
      )
      
      -- Apply company size filters
      AND (
        p_company_size_min IS NULL OR 
        CASE 
          WHEN erl.employee_count ~ '^[0-9]+$' THEN erl.employee_count::int >= p_company_size_min
          WHEN erl.employee_count ~ '^[0-9]+-[0-9]+$' THEN 
            split_part(erl.employee_count, '-', 2)::int >= p_company_size_min
          ELSE true
        END
      )
      AND (
        p_company_size_max IS NULL OR 
        CASE 
          WHEN erl.employee_count ~ '^[0-9]+$' THEN erl.employee_count::int <= p_company_size_max
          WHEN erl.employee_count ~ '^[0-9]+-[0-9]+$' THEN 
            split_part(erl.employee_count, '-', 1)::int <= p_company_size_max
          ELSE true
        END
      )
  )
  
  -- Function Groups
  SELECT 'function_groups' as filter_type, TRIM(function_group) as filter_value, COUNT(*) as count
  FROM base_leads
  WHERE function_group IS NOT NULL AND TRIM(function_group) != ''
  GROUP BY TRIM(function_group)
  
  UNION ALL
  
  -- Industries
  SELECT 'industries' as filter_type, TRIM(ai_industry) as filter_value, COUNT(*) as count
  FROM base_leads
  WHERE ai_industry IS NOT NULL AND TRIM(ai_industry) != ''
  GROUP BY TRIM(ai_industry)
  
  UNION ALL
  
  -- Sub Industries
  SELECT 'sub_industries' as filter_type, TRIM(ai_subindustry) as filter_value, COUNT(*) as count
  FROM base_leads
  WHERE ai_subindustry IS NOT NULL AND TRIM(ai_subindustry) != ''
  GROUP BY TRIM(ai_subindustry)
  
  UNION ALL
  
  -- Market Segments
  SELECT 'market_segments' as filter_type, TRIM(market_segment) as filter_value, COUNT(*) as count
  FROM base_leads
  WHERE market_segment IS NOT NULL AND TRIM(market_segment) != ''
  GROUP BY TRIM(market_segment)
  
  UNION ALL
  
  -- Business Models
  SELECT 'business_models' as filter_type, TRIM(business_model) as filter_value, COUNT(*) as count
  FROM base_leads
  WHERE business_model IS NOT NULL AND TRIM(business_model) != ''
  GROUP BY TRIM(business_model)
  
  UNION ALL
  
  -- Countries
  SELECT 'countries' as filter_type, TRIM(country) as filter_value, COUNT(*) as count
  FROM base_leads
  WHERE country IS NOT NULL AND TRIM(country) != ''
  GROUP BY TRIM(country)
  
  UNION ALL
  
  -- States
  SELECT 'states' as filter_type, TRIM(state) as filter_value, COUNT(*) as count
  FROM base_leads
  WHERE state IS NOT NULL AND TRIM(state) != ''
  GROUP BY TRIM(state)
  
  UNION ALL
  
  -- Cities
  SELECT 'cities' as filter_type, TRIM(city) as filter_value, COUNT(*) as count
  FROM base_leads
  WHERE city IS NOT NULL AND TRIM(city) != ''
  GROUP BY TRIM(city)
  
  UNION ALL
  
  -- Seniorities
  SELECT 'seniorities' as filter_type, TRIM(seniority) as filter_value, COUNT(*) as count
  FROM base_leads
  WHERE seniority IS NOT NULL AND TRIM(seniority) != ''
  GROUP BY TRIM(seniority)
  
  UNION ALL
  
  -- Job Titles
  SELECT 'job_titles' as filter_type, TRIM(job_title) as filter_value, COUNT(*) as count
  FROM base_leads
  WHERE job_title IS NOT NULL AND TRIM(job_title) != ''
  GROUP BY TRIM(job_title)
  
  ORDER BY filter_type, count DESC, filter_value ASC;
$$;

-- Add helpful comment
COMMENT ON FUNCTION get_segment_filter_options IS 'Get all filter options with counts based on current include/exclude filters for segment creation';