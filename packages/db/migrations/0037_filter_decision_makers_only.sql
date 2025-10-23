-- Migration 0037: Filter function groups to show only decision makers (not empty or null)

CREATE OR REPLACE FUNCTION get_filtered_function_groups(
  p_industry text[] DEFAULT NULL,
  p_subindustry text[] DEFAULT NULL,
  p_country text[] DEFAULT NULL,
  p_state text[] DEFAULT NULL,
  p_city text[] DEFAULT NULL,
  p_market_segment text[] DEFAULT NULL,
  p_business_model text[] DEFAULT NULL,
  p_seniority text[] DEFAULT NULL,
  p_job_title text[] DEFAULT NULL,
  p_employee_min integer DEFAULT NULL,
  p_employee_max integer DEFAULT NULL
)
RETURNS TABLE(function_group text, count bigint)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    erl.function_group,
    COUNT(*) as count
  FROM email_ready_leads erl
  WHERE erl.function_group IS NOT NULL 
    AND erl.function_group != ''
    AND erl.function_group ILIKE '%Decision Makers%'  -- Only decision makers
    AND (p_industry IS NULL OR erl.ai_industry = ANY(p_industry))
    AND (p_subindustry IS NULL OR erl.ai_subindustry = ANY(p_subindustry))
    AND (p_country IS NULL OR erl.country = ANY(p_country))
    AND (p_state IS NULL OR erl.state = ANY(p_state))
    AND (p_city IS NULL OR erl.city = ANY(p_city))
    AND (p_market_segment IS NULL OR erl.market_segment = ANY(p_market_segment))
    AND (p_business_model IS NULL OR erl.business_model = ANY(p_business_model))
    AND (p_seniority IS NULL OR erl.seniority = ANY(p_seniority))
    AND (p_job_title IS NULL OR erl.job_title = ANY(p_job_title))
    AND (p_employee_min IS NULL OR CAST(erl.employee_count AS INTEGER) >= p_employee_min)
    AND (p_employee_max IS NULL OR CAST(erl.employee_count AS INTEGER) <= p_employee_max)
  GROUP BY erl.function_group
  ORDER BY count DESC, erl.function_group;
END;
$$;