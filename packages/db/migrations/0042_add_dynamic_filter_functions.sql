-- Migration: Add dynamic filter functions with include/exclude support
-- Description: New RPC functions that take current filter state into account for real-time filter counts

-- =====================================================================
-- DYNAMIC FILTER FUNCTIONS WITH INCLUDE/EXCLUDE SUPPORT
-- =====================================================================

-- Dynamic function groups with current filter state
CREATE OR REPLACE FUNCTION public.get_filtered_function_groups(
  -- Current include filters
  p_included_function_groups text[] DEFAULT NULL,
  p_included_industries text[] DEFAULT NULL,
  p_included_sub_industries text[] DEFAULT NULL,
  p_included_market_segments text[] DEFAULT NULL,
  p_included_business_models text[] DEFAULT NULL,
  p_included_countries text[] DEFAULT NULL,
  -- Current exclude filters
  p_excluded_function_groups text[] DEFAULT NULL,
  p_excluded_industries text[] DEFAULT NULL,
  p_excluded_sub_industries text[] DEFAULT NULL,
  p_excluded_market_segments text[] DEFAULT NULL,
  p_excluded_business_models text[] DEFAULT NULL,
  p_excluded_countries text[] DEFAULT NULL,
  -- Company size filters
  p_company_size_min int DEFAULT NULL,
  p_company_size_max int DEFAULT NULL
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
    -- Apply current include filters (except function groups which we're counting)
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
  GROUP BY TRIM(erl.function_group)
  ORDER BY count DESC, function_group ASC;
$$;

-- Dynamic industries with current filter state
CREATE OR REPLACE FUNCTION public.get_filtered_industries(
  -- Current include filters
  p_included_function_groups text[] DEFAULT NULL,
  p_included_industries text[] DEFAULT NULL,
  p_included_sub_industries text[] DEFAULT NULL,
  p_included_market_segments text[] DEFAULT NULL,
  p_included_business_models text[] DEFAULT NULL,
  p_included_countries text[] DEFAULT NULL,
  -- Current exclude filters
  p_excluded_function_groups text[] DEFAULT NULL,
  p_excluded_industries text[] DEFAULT NULL,
  p_excluded_sub_industries text[] DEFAULT NULL,
  p_excluded_market_segments text[] DEFAULT NULL,
  p_excluded_business_models text[] DEFAULT NULL,
  p_excluded_countries text[] DEFAULT NULL,
  -- Company size filters
  p_company_size_min int DEFAULT NULL,
  p_company_size_max int DEFAULT NULL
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
    -- Apply current include filters (except industries which we're counting)
    AND (
      p_included_function_groups IS NULL OR
      lower(trim(COALESCE(erl.function_group, ''))) = ANY(
        SELECT lower(trim(unnest(p_included_function_groups)))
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
  GROUP BY TRIM(erl.ai_industry)
  ORDER BY count DESC, industry ASC;
$$;

-- Dynamic countries with current filter state
CREATE OR REPLACE FUNCTION public.get_filtered_countries(
  -- Current include filters
  p_included_function_groups text[] DEFAULT NULL,
  p_included_industries text[] DEFAULT NULL,
  p_included_sub_industries text[] DEFAULT NULL,
  p_included_market_segments text[] DEFAULT NULL,
  p_included_business_models text[] DEFAULT NULL,
  p_included_countries text[] DEFAULT NULL,
  -- Current exclude filters
  p_excluded_function_groups text[] DEFAULT NULL,
  p_excluded_industries text[] DEFAULT NULL,
  p_excluded_sub_industries text[] DEFAULT NULL,
  p_excluded_market_segments text[] DEFAULT NULL,
  p_excluded_business_models text[] DEFAULT NULL,
  p_excluded_countries text[] DEFAULT NULL,
  -- Company size filters
  p_company_size_min int DEFAULT NULL,
  p_company_size_max int DEFAULT NULL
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
    -- Apply current include filters (except countries which we're counting)
    AND (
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
  GROUP BY TRIM(erl.country)
  ORDER BY count DESC, country ASC;
$$;

-- Add helpful comments
-- Note: Comments require full function signatures due to overloading