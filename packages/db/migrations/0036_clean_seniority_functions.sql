-- Migration 0036: Clean up old seniority function versions

-- Drop the old version with different parameters
DROP FUNCTION IF EXISTS get_filtered_seniority(
  p_function_group text[],
  p_job_title text[],
  p_industry text[],
  p_country text[],
  p_state text[],
  p_city text[],
  p_market_segment text[],
  p_business_model text[],
  p_linkedin_industry text[],
  p_revenue_range text[],
  p_technologies text[],
  p_keywords text[],
  p_employee_min integer,
  p_employee_max integer,
  p_founded_min integer,
  p_founded_max integer
);

-- Ensure our correct version is in place with proper ordering
CREATE OR REPLACE FUNCTION get_filtered_seniority(
  p_function_group text[] DEFAULT NULL,
  p_industry text[] DEFAULT NULL,
  p_subindustry text[] DEFAULT NULL,
  p_country text[] DEFAULT NULL,
  p_state text[] DEFAULT NULL,
  p_city text[] DEFAULT NULL,
  p_market_segment text[] DEFAULT NULL,
  p_business_model text[] DEFAULT NULL,
  p_job_title text[] DEFAULT NULL,
  p_employee_min integer DEFAULT NULL,
  p_employee_max integer DEFAULT NULL
)
RETURNS TABLE(seniority text, count bigint)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    erl.seniority,
    COUNT(*) as count
  FROM email_ready_leads erl
  WHERE erl.seniority IS NOT NULL
    AND (p_function_group IS NULL OR erl.function_group = ANY(p_function_group))
    AND (p_industry IS NULL OR erl.ai_industry = ANY(p_industry))
    AND (p_subindustry IS NULL OR erl.ai_subindustry = ANY(p_subindustry))
    AND (p_country IS NULL OR erl.country = ANY(p_country))
    AND (p_state IS NULL OR erl.state = ANY(p_state))
    AND (p_city IS NULL OR erl.city = ANY(p_city))
    AND (p_market_segment IS NULL OR erl.market_segment = ANY(p_market_segment))
    AND (p_business_model IS NULL OR erl.business_model = ANY(p_business_model))
    AND (p_job_title IS NULL OR erl.job_title = ANY(p_job_title))
    AND (p_employee_min IS NULL OR CAST(erl.employee_count AS INTEGER) >= p_employee_min)
    AND (p_employee_max IS NULL OR CAST(erl.employee_count AS INTEGER) <= p_employee_max)
  GROUP BY erl.seniority
  ORDER BY 
    CASE erl.seniority
      WHEN 'Founder/Owner' THEN 1
      WHEN 'Directeur/VP/C-Level' THEN 2
      WHEN 'Manager' THEN 3
      WHEN 'Medewerker' THEN 4
      ELSE 5 -- Voor andere/onbekende senioriteit waarden
    END,
    erl.seniority;
END;
$$;