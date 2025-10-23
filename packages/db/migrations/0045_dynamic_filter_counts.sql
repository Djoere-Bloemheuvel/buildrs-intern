-- Migration: Create function for dynamic filter counts
-- Description: Returns filter options with counts based on current filter selections

-- Drop existing function if it exists
DROP FUNCTION IF EXISTS public.get_dynamic_filter_counts;

-- Create the dynamic filter counts function
CREATE OR REPLACE FUNCTION public.get_dynamic_filter_counts(
  -- Current include filters
  include_function_groups text[] DEFAULT NULL,
  include_industries text[] DEFAULT NULL,
  include_sub_industries text[] DEFAULT NULL,
  include_market_segments text[] DEFAULT NULL,
  include_business_models text[] DEFAULT NULL,
  include_countries text[] DEFAULT NULL,
  include_states text[] DEFAULT NULL,
  include_cities text[] DEFAULT NULL,
  include_seniorities text[] DEFAULT NULL,
  include_job_titles text[] DEFAULT NULL,
  
  -- Current exclude filters
  exclude_function_groups text[] DEFAULT NULL,
  exclude_industries text[] DEFAULT NULL,
  exclude_sub_industries text[] DEFAULT NULL,
  exclude_market_segments text[] DEFAULT NULL,
  exclude_business_models text[] DEFAULT NULL,
  exclude_countries text[] DEFAULT NULL,
  exclude_states text[] DEFAULT NULL,
  exclude_cities text[] DEFAULT NULL,
  exclude_seniorities text[] DEFAULT NULL,
  exclude_job_titles text[] DEFAULT NULL,
  
  -- Company size filters
  company_size_min int DEFAULT NULL,
  company_size_max int DEFAULT NULL,
  
  -- Which filter type to get counts for
  filter_type text DEFAULT NULL
)
RETURNS TABLE(
  value text,
  count bigint
)
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
AS $$
BEGIN
  -- Base query with all current filters EXCEPT the one we're getting counts for
  RETURN QUERY
  WITH filtered_leads AS (
    SELECT *
    FROM email_ready_leads erl
    WHERE 
      -- Apply all filters EXCEPT the one we're counting
      -- Function Groups (skip if we're counting function groups)
      (
        filter_type = 'function_groups' OR
        include_function_groups IS NULL OR 
        include_function_groups = '{}' OR
        lower(trim(COALESCE(erl.function_group, ''))) = ANY(
          SELECT lower(trim(unnest(include_function_groups)))
        )
      )
      AND (
        filter_type = 'function_groups' OR
        exclude_function_groups IS NULL OR 
        exclude_function_groups = '{}' OR
        NOT (lower(trim(COALESCE(erl.function_group, ''))) = ANY(
          SELECT lower(trim(unnest(exclude_function_groups)))
        ))
      )
      -- Industries (skip if we're counting industries)
      AND (
        filter_type = 'industries' OR
        include_industries IS NULL OR 
        include_industries = '{}' OR
        lower(trim(COALESCE(erl.ai_industry, ''))) = ANY(
          SELECT lower(trim(unnest(include_industries)))
        )
      )
      AND (
        filter_type = 'industries' OR
        exclude_industries IS NULL OR 
        exclude_industries = '{}' OR
        NOT (lower(trim(COALESCE(erl.ai_industry, ''))) = ANY(
          SELECT lower(trim(unnest(exclude_industries)))
        ))
      )
      -- Sub-Industries (skip if we're counting sub-industries)
      AND (
        filter_type = 'sub_industries' OR
        include_sub_industries IS NULL OR 
        include_sub_industries = '{}' OR
        lower(trim(COALESCE(erl.ai_subindustry, ''))) = ANY(
          SELECT lower(trim(unnest(include_sub_industries)))
        )
      )
      AND (
        filter_type = 'sub_industries' OR
        exclude_sub_industries IS NULL OR 
        exclude_sub_industries = '{}' OR
        NOT (lower(trim(COALESCE(erl.ai_subindustry, ''))) = ANY(
          SELECT lower(trim(unnest(exclude_sub_industries)))
        ))
      )
      -- Market Segments (skip if we're counting market segments)
      AND (
        filter_type = 'market_segments' OR
        include_market_segments IS NULL OR 
        include_market_segments = '{}' OR
        lower(trim(COALESCE(erl.market_segment, ''))) = ANY(
          SELECT lower(trim(unnest(include_market_segments)))
        )
      )
      AND (
        filter_type = 'market_segments' OR
        exclude_market_segments IS NULL OR 
        exclude_market_segments = '{}' OR
        NOT (lower(trim(COALESCE(erl.market_segment, ''))) = ANY(
          SELECT lower(trim(unnest(exclude_market_segments)))
        ))
      )
      -- Business Models (skip if we're counting business models)
      AND (
        filter_type = 'business_models' OR
        include_business_models IS NULL OR 
        include_business_models = '{}' OR
        lower(trim(COALESCE(erl.business_model, ''))) = ANY(
          SELECT lower(trim(unnest(include_business_models)))
        )
      )
      AND (
        filter_type = 'business_models' OR
        exclude_business_models IS NULL OR 
        exclude_business_models = '{}' OR
        NOT (lower(trim(COALESCE(erl.business_model, ''))) = ANY(
          SELECT lower(trim(unnest(exclude_business_models)))
        ))
      )
      -- Countries (skip if we're counting countries)
      AND (
        filter_type = 'countries' OR
        include_countries IS NULL OR 
        include_countries = '{}' OR
        lower(trim(COALESCE(erl.country, ''))) = ANY(
          SELECT lower(trim(unnest(include_countries)))
        )
      )
      AND (
        filter_type = 'countries' OR
        exclude_countries IS NULL OR 
        exclude_countries = '{}' OR
        NOT (lower(trim(COALESCE(erl.country, ''))) = ANY(
          SELECT lower(trim(unnest(exclude_countries)))
        ))
      )
      -- States (skip if we're counting states)
      AND (
        filter_type = 'states' OR
        include_states IS NULL OR 
        include_states = '{}' OR
        lower(trim(COALESCE(erl.state, ''))) = ANY(
          SELECT lower(trim(unnest(include_states)))
        )
      )
      AND (
        filter_type = 'states' OR
        exclude_states IS NULL OR 
        exclude_states = '{}' OR
        NOT (lower(trim(COALESCE(erl.state, ''))) = ANY(
          SELECT lower(trim(unnest(exclude_states)))
        ))
      )
      -- Cities (skip if we're counting cities)
      AND (
        filter_type = 'cities' OR
        include_cities IS NULL OR 
        include_cities = '{}' OR
        lower(trim(COALESCE(erl.city, ''))) = ANY(
          SELECT lower(trim(unnest(include_cities)))
        )
      )
      AND (
        filter_type = 'cities' OR
        exclude_cities IS NULL OR 
        exclude_cities = '{}' OR
        NOT (lower(trim(COALESCE(erl.city, ''))) = ANY(
          SELECT lower(trim(unnest(exclude_cities)))
        ))
      )
      -- Seniorities (skip if we're counting seniorities)
      AND (
        filter_type = 'seniorities' OR
        include_seniorities IS NULL OR 
        include_seniorities = '{}' OR
        lower(trim(COALESCE(erl.seniority, ''))) = ANY(
          SELECT lower(trim(unnest(include_seniorities)))
        )
      )
      AND (
        filter_type = 'seniorities' OR
        exclude_seniorities IS NULL OR 
        exclude_seniorities = '{}' OR
        NOT (lower(trim(COALESCE(erl.seniority, ''))) = ANY(
          SELECT lower(trim(unnest(exclude_seniorities)))
        ))
      )
      -- Job Titles (skip if we're counting job titles)
      AND (
        filter_type = 'job_titles' OR
        include_job_titles IS NULL OR 
        include_job_titles = '{}' OR
        lower(trim(COALESCE(erl.job_title, ''))) = ANY(
          SELECT lower(trim(unnest(include_job_titles)))
        )
      )
      AND (
        filter_type = 'job_titles' OR
        exclude_job_titles IS NULL OR 
        exclude_job_titles = '{}' OR
        NOT (lower(trim(COALESCE(erl.job_title, ''))) = ANY(
          SELECT lower(trim(unnest(exclude_job_titles)))
        ))
      )
      -- Company size filters (always apply these)
      AND (
        company_size_min IS NULL OR 
        CASE 
          WHEN erl.employee_count ~ '^[0-9]+$' THEN erl.employee_count::int >= company_size_min
          ELSE FALSE
        END
      )
      AND (
        company_size_max IS NULL OR 
        CASE 
          WHEN erl.employee_count ~ '^[0-9]+$' THEN erl.employee_count::int <= company_size_max
          ELSE FALSE
        END
      )
  )
  -- Now count the values for the requested filter type
  SELECT 
    CASE filter_type
      WHEN 'function_groups' THEN function_group
      WHEN 'industries' THEN ai_industry
      WHEN 'sub_industries' THEN ai_subindustry
      WHEN 'market_segments' THEN market_segment
      WHEN 'business_models' THEN business_model
      WHEN 'countries' THEN country
      WHEN 'states' THEN state
      WHEN 'cities' THEN city
      WHEN 'seniorities' THEN seniority
      WHEN 'job_titles' THEN job_title
      ELSE NULL
    END AS value,
    COUNT(*) AS count
  FROM filtered_leads
  WHERE 
    CASE filter_type
      WHEN 'function_groups' THEN function_group IS NOT NULL AND function_group != ''
      WHEN 'industries' THEN ai_industry IS NOT NULL AND ai_industry != ''
      WHEN 'sub_industries' THEN ai_subindustry IS NOT NULL AND ai_subindustry != ''
      WHEN 'market_segments' THEN market_segment IS NOT NULL AND market_segment != ''
      WHEN 'business_models' THEN business_model IS NOT NULL AND business_model != ''
      WHEN 'countries' THEN country IS NOT NULL AND country != ''
      WHEN 'states' THEN state IS NOT NULL AND state != ''
      WHEN 'cities' THEN city IS NOT NULL AND city != ''
      WHEN 'seniorities' THEN seniority IS NOT NULL AND seniority != ''
      WHEN 'job_titles' THEN job_title IS NOT NULL AND job_title != ''
      ELSE FALSE
    END
  GROUP BY value
  ORDER BY count DESC, value;
END;
$$;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION public.get_dynamic_filter_counts TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_dynamic_filter_counts TO service_role;