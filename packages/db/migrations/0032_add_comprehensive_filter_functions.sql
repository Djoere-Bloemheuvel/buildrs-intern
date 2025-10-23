-- Migration 0032: Add comprehensive filter count functions for all available fields
-- Extends the dynamic filtering to include seniority, job titles, states, revenue, technologies, etc.

-- Function to get seniority levels with counts
CREATE OR REPLACE FUNCTION get_filtered_seniority(
  p_function_group text[] DEFAULT NULL,
  p_job_title text[] DEFAULT NULL,
  p_industry text[] DEFAULT NULL,
  p_country text[] DEFAULT NULL,
  p_state text[] DEFAULT NULL,
  p_city text[] DEFAULT NULL,
  p_market_segment text[] DEFAULT NULL,
  p_business_model text[] DEFAULT NULL,
  p_linkedin_industry text[] DEFAULT NULL,
  p_revenue_range text[] DEFAULT NULL,
  p_technologies text[] DEFAULT NULL,
  p_keywords text[] DEFAULT NULL,
  p_employee_min integer DEFAULT NULL,
  p_employee_max integer DEFAULT NULL,
  p_founded_min integer DEFAULT NULL,
  p_founded_max integer DEFAULT NULL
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
    AND (p_job_title IS NULL OR erl.job_title = ANY(p_job_title))
    AND (p_industry IS NULL OR erl.ai_industry = ANY(p_industry))
    AND (p_country IS NULL OR erl.country = ANY(p_country))
    AND (p_state IS NULL OR erl.state = ANY(p_state))
    AND (p_city IS NULL OR erl.city = ANY(p_city))
    AND (p_market_segment IS NULL OR erl.market_segment = ANY(p_market_segment))
    AND (p_business_model IS NULL OR erl.business_model = ANY(p_business_model))
    AND (p_linkedin_industry IS NULL OR erl.linkedin_industry = ANY(p_linkedin_industry))
    AND (p_revenue_range IS NULL OR erl.revenue_range = ANY(p_revenue_range))
    AND (p_technologies IS NULL OR erl.company_technologies && p_technologies)
    AND (p_keywords IS NULL OR erl.company_keywords && p_keywords)
    AND (p_employee_min IS NULL OR CAST(erl.employee_count AS INTEGER) >= p_employee_min)
    AND (p_employee_max IS NULL OR CAST(erl.employee_count AS INTEGER) <= p_employee_max)
    AND (p_founded_min IS NULL OR CAST(erl.founded_year AS INTEGER) >= p_founded_min)
    AND (p_founded_max IS NULL OR CAST(erl.founded_year AS INTEGER) <= p_founded_max)
  GROUP BY erl.seniority
  ORDER BY count DESC, erl.seniority;
END;
$$;

-- Function to get job titles with counts
CREATE OR REPLACE FUNCTION get_filtered_job_titles(
  p_function_group text[] DEFAULT NULL,
  p_seniority text[] DEFAULT NULL,
  p_industry text[] DEFAULT NULL,
  p_country text[] DEFAULT NULL,
  p_state text[] DEFAULT NULL,
  p_city text[] DEFAULT NULL,
  p_market_segment text[] DEFAULT NULL,
  p_business_model text[] DEFAULT NULL,
  p_linkedin_industry text[] DEFAULT NULL,
  p_revenue_range text[] DEFAULT NULL,
  p_technologies text[] DEFAULT NULL,
  p_keywords text[] DEFAULT NULL,
  p_employee_min integer DEFAULT NULL,
  p_employee_max integer DEFAULT NULL,
  p_founded_min integer DEFAULT NULL,
  p_founded_max integer DEFAULT NULL
)
RETURNS TABLE(job_title text, count bigint)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    erl.job_title,
    COUNT(*) as count
  FROM email_ready_leads erl
  WHERE erl.job_title IS NOT NULL
    AND (p_function_group IS NULL OR erl.function_group = ANY(p_function_group))
    AND (p_seniority IS NULL OR erl.seniority = ANY(p_seniority))
    AND (p_industry IS NULL OR erl.ai_industry = ANY(p_industry))
    AND (p_country IS NULL OR erl.country = ANY(p_country))
    AND (p_state IS NULL OR erl.state = ANY(p_state))
    AND (p_city IS NULL OR erl.city = ANY(p_city))
    AND (p_market_segment IS NULL OR erl.market_segment = ANY(p_market_segment))
    AND (p_business_model IS NULL OR erl.business_model = ANY(p_business_model))
    AND (p_linkedin_industry IS NULL OR erl.linkedin_industry = ANY(p_linkedin_industry))
    AND (p_revenue_range IS NULL OR erl.revenue_range = ANY(p_revenue_range))
    AND (p_technologies IS NULL OR erl.company_technologies && p_technologies)
    AND (p_keywords IS NULL OR erl.company_keywords && p_keywords)
    AND (p_employee_min IS NULL OR CAST(erl.employee_count AS INTEGER) >= p_employee_min)
    AND (p_employee_max IS NULL OR CAST(erl.employee_count AS INTEGER) <= p_employee_max)
    AND (p_founded_min IS NULL OR CAST(erl.founded_year AS INTEGER) >= p_founded_min)
    AND (p_founded_max IS NULL OR CAST(erl.founded_year AS INTEGER) <= p_founded_max)
  GROUP BY erl.job_title
  ORDER BY count DESC, erl.job_title;
END;
$$;

-- Function to get states/provinces with counts
CREATE OR REPLACE FUNCTION get_filtered_states(
  p_function_group text[] DEFAULT NULL,
  p_seniority text[] DEFAULT NULL,
  p_job_title text[] DEFAULT NULL,
  p_industry text[] DEFAULT NULL,
  p_country text[] DEFAULT NULL,
  p_city text[] DEFAULT NULL,
  p_market_segment text[] DEFAULT NULL,
  p_business_model text[] DEFAULT NULL,
  p_linkedin_industry text[] DEFAULT NULL,
  p_revenue_range text[] DEFAULT NULL,
  p_technologies text[] DEFAULT NULL,
  p_keywords text[] DEFAULT NULL,
  p_employee_min integer DEFAULT NULL,
  p_employee_max integer DEFAULT NULL,
  p_founded_min integer DEFAULT NULL,
  p_founded_max integer DEFAULT NULL
)
RETURNS TABLE(state text, count bigint)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    erl.state,
    COUNT(*) as count
  FROM email_ready_leads erl
  WHERE erl.state IS NOT NULL
    AND (p_function_group IS NULL OR erl.function_group = ANY(p_function_group))
    AND (p_seniority IS NULL OR erl.seniority = ANY(p_seniority))
    AND (p_job_title IS NULL OR erl.job_title = ANY(p_job_title))
    AND (p_industry IS NULL OR erl.ai_industry = ANY(p_industry))
    AND (p_country IS NULL OR erl.country = ANY(p_country))
    AND (p_city IS NULL OR erl.city = ANY(p_city))
    AND (p_market_segment IS NULL OR erl.market_segment = ANY(p_market_segment))
    AND (p_business_model IS NULL OR erl.business_model = ANY(p_business_model))
    AND (p_linkedin_industry IS NULL OR erl.linkedin_industry = ANY(p_linkedin_industry))
    AND (p_revenue_range IS NULL OR erl.revenue_range = ANY(p_revenue_range))
    AND (p_technologies IS NULL OR erl.company_technologies && p_technologies)
    AND (p_keywords IS NULL OR erl.company_keywords && p_keywords)
    AND (p_employee_min IS NULL OR CAST(erl.employee_count AS INTEGER) >= p_employee_min)
    AND (p_employee_max IS NULL OR CAST(erl.employee_count AS INTEGER) <= p_employee_max)
    AND (p_founded_min IS NULL OR CAST(erl.founded_year AS INTEGER) >= p_founded_min)
    AND (p_founded_max IS NULL OR CAST(erl.founded_year AS INTEGER) <= p_founded_max)
  GROUP BY erl.state
  ORDER BY count DESC, erl.state;
END;
$$;

-- Function to get cities with counts
CREATE OR REPLACE FUNCTION get_filtered_cities(
  p_function_group text[] DEFAULT NULL,
  p_seniority text[] DEFAULT NULL,
  p_job_title text[] DEFAULT NULL,
  p_industry text[] DEFAULT NULL,
  p_country text[] DEFAULT NULL,
  p_state text[] DEFAULT NULL,
  p_market_segment text[] DEFAULT NULL,
  p_business_model text[] DEFAULT NULL,
  p_linkedin_industry text[] DEFAULT NULL,
  p_revenue_range text[] DEFAULT NULL,
  p_technologies text[] DEFAULT NULL,
  p_keywords text[] DEFAULT NULL,
  p_employee_min integer DEFAULT NULL,
  p_employee_max integer DEFAULT NULL,
  p_founded_min integer DEFAULT NULL,
  p_founded_max integer DEFAULT NULL
)
RETURNS TABLE(city text, count bigint)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    erl.city,
    COUNT(*) as count
  FROM email_ready_leads erl
  WHERE erl.city IS NOT NULL
    AND (p_function_group IS NULL OR erl.function_group = ANY(p_function_group))
    AND (p_seniority IS NULL OR erl.seniority = ANY(p_seniority))
    AND (p_job_title IS NULL OR erl.job_title = ANY(p_job_title))
    AND (p_industry IS NULL OR erl.ai_industry = ANY(p_industry))
    AND (p_country IS NULL OR erl.country = ANY(p_country))
    AND (p_state IS NULL OR erl.state = ANY(p_state))
    AND (p_market_segment IS NULL OR erl.market_segment = ANY(p_market_segment))
    AND (p_business_model IS NULL OR erl.business_model = ANY(p_business_model))
    AND (p_linkedin_industry IS NULL OR erl.linkedin_industry = ANY(p_linkedin_industry))
    AND (p_revenue_range IS NULL OR erl.revenue_range = ANY(p_revenue_range))
    AND (p_technologies IS NULL OR erl.company_technologies && p_technologies)
    AND (p_keywords IS NULL OR erl.company_keywords && p_keywords)
    AND (p_employee_min IS NULL OR CAST(erl.employee_count AS INTEGER) >= p_employee_min)
    AND (p_employee_max IS NULL OR CAST(erl.employee_count AS INTEGER) <= p_employee_max)
    AND (p_founded_min IS NULL OR CAST(erl.founded_year AS INTEGER) >= p_founded_min)
    AND (p_founded_max IS NULL OR CAST(erl.founded_year AS INTEGER) <= p_founded_max)
  GROUP BY erl.city
  ORDER BY count DESC, erl.city;
END;
$$;

-- Function to get revenue ranges with counts
CREATE OR REPLACE FUNCTION get_filtered_revenue_ranges(
  p_function_group text[] DEFAULT NULL,
  p_seniority text[] DEFAULT NULL,
  p_job_title text[] DEFAULT NULL,
  p_industry text[] DEFAULT NULL,
  p_country text[] DEFAULT NULL,
  p_state text[] DEFAULT NULL,
  p_city text[] DEFAULT NULL,
  p_market_segment text[] DEFAULT NULL,
  p_business_model text[] DEFAULT NULL,
  p_linkedin_industry text[] DEFAULT NULL,
  p_technologies text[] DEFAULT NULL,
  p_keywords text[] DEFAULT NULL,
  p_employee_min integer DEFAULT NULL,
  p_employee_max integer DEFAULT NULL,
  p_founded_min integer DEFAULT NULL,
  p_founded_max integer DEFAULT NULL
)
RETURNS TABLE(revenue_range text, count bigint)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    erl.revenue_range,
    COUNT(*) as count
  FROM email_ready_leads erl
  WHERE erl.revenue_range IS NOT NULL
    AND (p_function_group IS NULL OR erl.function_group = ANY(p_function_group))
    AND (p_seniority IS NULL OR erl.seniority = ANY(p_seniority))
    AND (p_job_title IS NULL OR erl.job_title = ANY(p_job_title))
    AND (p_industry IS NULL OR erl.ai_industry = ANY(p_industry))
    AND (p_country IS NULL OR erl.country = ANY(p_country))
    AND (p_state IS NULL OR erl.state = ANY(p_state))
    AND (p_city IS NULL OR erl.city = ANY(p_city))
    AND (p_market_segment IS NULL OR erl.market_segment = ANY(p_market_segment))
    AND (p_business_model IS NULL OR erl.business_model = ANY(p_business_model))
    AND (p_linkedin_industry IS NULL OR erl.linkedin_industry = ANY(p_linkedin_industry))
    AND (p_technologies IS NULL OR erl.company_technologies && p_technologies)
    AND (p_keywords IS NULL OR erl.company_keywords && p_keywords)
    AND (p_employee_min IS NULL OR CAST(erl.employee_count AS INTEGER) >= p_employee_min)
    AND (p_employee_max IS NULL OR CAST(erl.employee_count AS INTEGER) <= p_employee_max)
    AND (p_founded_min IS NULL OR CAST(erl.founded_year AS INTEGER) >= p_founded_min)
    AND (p_founded_max IS NULL OR CAST(erl.founded_year AS INTEGER) <= p_founded_max)
  GROUP BY erl.revenue_range
  ORDER BY count DESC, erl.revenue_range;
END;
$$;

-- Function to get LinkedIn industries with counts
CREATE OR REPLACE FUNCTION get_filtered_linkedin_industries(
  p_function_group text[] DEFAULT NULL,
  p_seniority text[] DEFAULT NULL,
  p_job_title text[] DEFAULT NULL,
  p_industry text[] DEFAULT NULL,
  p_country text[] DEFAULT NULL,
  p_state text[] DEFAULT NULL,
  p_city text[] DEFAULT NULL,
  p_market_segment text[] DEFAULT NULL,
  p_business_model text[] DEFAULT NULL,
  p_revenue_range text[] DEFAULT NULL,
  p_technologies text[] DEFAULT NULL,
  p_keywords text[] DEFAULT NULL,
  p_employee_min integer DEFAULT NULL,
  p_employee_max integer DEFAULT NULL,
  p_founded_min integer DEFAULT NULL,
  p_founded_max integer DEFAULT NULL
)
RETURNS TABLE(linkedin_industry text, count bigint)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    erl.linkedin_industry,
    COUNT(*) as count
  FROM email_ready_leads erl
  WHERE erl.linkedin_industry IS NOT NULL
    AND (p_function_group IS NULL OR erl.function_group = ANY(p_function_group))
    AND (p_seniority IS NULL OR erl.seniority = ANY(p_seniority))
    AND (p_job_title IS NULL OR erl.job_title = ANY(p_job_title))
    AND (p_industry IS NULL OR erl.ai_industry = ANY(p_industry))
    AND (p_country IS NULL OR erl.country = ANY(p_country))
    AND (p_state IS NULL OR erl.state = ANY(p_state))
    AND (p_city IS NULL OR erl.city = ANY(p_city))
    AND (p_market_segment IS NULL OR erl.market_segment = ANY(p_market_segment))
    AND (p_business_model IS NULL OR erl.business_model = ANY(p_business_model))
    AND (p_revenue_range IS NULL OR erl.revenue_range = ANY(p_revenue_range))
    AND (p_technologies IS NULL OR erl.company_technologies && p_technologies)
    AND (p_keywords IS NULL OR erl.company_keywords && p_keywords)
    AND (p_employee_min IS NULL OR CAST(erl.employee_count AS INTEGER) >= p_employee_min)
    AND (p_employee_max IS NULL OR CAST(erl.employee_count AS INTEGER) <= p_employee_max)
    AND (p_founded_min IS NULL OR CAST(erl.founded_year AS INTEGER) >= p_founded_min)
    AND (p_founded_max IS NULL OR CAST(erl.founded_year AS INTEGER) <= p_founded_max)
  GROUP BY erl.linkedin_industry
  ORDER BY count DESC, erl.linkedin_industry;
END;
$$;

-- Function to get technologies with counts (array field)
CREATE OR REPLACE FUNCTION get_filtered_technologies(
  p_function_group text[] DEFAULT NULL,
  p_seniority text[] DEFAULT NULL,
  p_job_title text[] DEFAULT NULL,
  p_industry text[] DEFAULT NULL,
  p_country text[] DEFAULT NULL,
  p_state text[] DEFAULT NULL,
  p_city text[] DEFAULT NULL,
  p_market_segment text[] DEFAULT NULL,
  p_business_model text[] DEFAULT NULL,
  p_linkedin_industry text[] DEFAULT NULL,
  p_revenue_range text[] DEFAULT NULL,
  p_keywords text[] DEFAULT NULL,
  p_employee_min integer DEFAULT NULL,
  p_employee_max integer DEFAULT NULL,
  p_founded_min integer DEFAULT NULL,
  p_founded_max integer DEFAULT NULL
)
RETURNS TABLE(technology text, count bigint)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    unnest(erl.company_technologies) as technology,
    COUNT(*) as count
  FROM email_ready_leads erl
  WHERE erl.company_technologies IS NOT NULL
    AND (p_function_group IS NULL OR erl.function_group = ANY(p_function_group))
    AND (p_seniority IS NULL OR erl.seniority = ANY(p_seniority))
    AND (p_job_title IS NULL OR erl.job_title = ANY(p_job_title))
    AND (p_industry IS NULL OR erl.ai_industry = ANY(p_industry))
    AND (p_country IS NULL OR erl.country = ANY(p_country))
    AND (p_state IS NULL OR erl.state = ANY(p_state))
    AND (p_city IS NULL OR erl.city = ANY(p_city))
    AND (p_market_segment IS NULL OR erl.market_segment = ANY(p_market_segment))
    AND (p_business_model IS NULL OR erl.business_model = ANY(p_business_model))
    AND (p_linkedin_industry IS NULL OR erl.linkedin_industry = ANY(p_linkedin_industry))
    AND (p_revenue_range IS NULL OR erl.revenue_range = ANY(p_revenue_range))
    AND (p_keywords IS NULL OR erl.company_keywords && p_keywords)
    AND (p_employee_min IS NULL OR CAST(erl.employee_count AS INTEGER) >= p_employee_min)
    AND (p_employee_max IS NULL OR CAST(erl.employee_count AS INTEGER) <= p_employee_max)
    AND (p_founded_min IS NULL OR CAST(erl.founded_year AS INTEGER) >= p_founded_min)
    AND (p_founded_max IS NULL OR CAST(erl.founded_year AS INTEGER) <= p_founded_max)
  GROUP BY technology
  ORDER BY count DESC, technology;
END;
$$;

-- Function to get keywords with counts (array field)
CREATE OR REPLACE FUNCTION get_filtered_keywords(
  p_function_group text[] DEFAULT NULL,
  p_seniority text[] DEFAULT NULL,
  p_job_title text[] DEFAULT NULL,
  p_industry text[] DEFAULT NULL,
  p_country text[] DEFAULT NULL,
  p_state text[] DEFAULT NULL,
  p_city text[] DEFAULT NULL,
  p_market_segment text[] DEFAULT NULL,
  p_business_model text[] DEFAULT NULL,
  p_linkedin_industry text[] DEFAULT NULL,
  p_revenue_range text[] DEFAULT NULL,
  p_technologies text[] DEFAULT NULL,
  p_employee_min integer DEFAULT NULL,
  p_employee_max integer DEFAULT NULL,
  p_founded_min integer DEFAULT NULL,
  p_founded_max integer DEFAULT NULL
)
RETURNS TABLE(keyword text, count bigint)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    unnest(erl.company_keywords) as keyword,
    COUNT(*) as count
  FROM email_ready_leads erl
  WHERE erl.company_keywords IS NOT NULL
    AND (p_function_group IS NULL OR erl.function_group = ANY(p_function_group))
    AND (p_seniority IS NULL OR erl.seniority = ANY(p_seniority))
    AND (p_job_title IS NULL OR erl.job_title = ANY(p_job_title))
    AND (p_industry IS NULL OR erl.ai_industry = ANY(p_industry))
    AND (p_country IS NULL OR erl.country = ANY(p_country))
    AND (p_state IS NULL OR erl.state = ANY(p_state))
    AND (p_city IS NULL OR erl.city = ANY(p_city))
    AND (p_market_segment IS NULL OR erl.market_segment = ANY(p_market_segment))
    AND (p_business_model IS NULL OR erl.business_model = ANY(p_business_model))
    AND (p_linkedin_industry IS NULL OR erl.linkedin_industry = ANY(p_linkedin_industry))
    AND (p_revenue_range IS NULL OR erl.revenue_range = ANY(p_revenue_range))
    AND (p_technologies IS NULL OR erl.company_technologies && p_technologies)
    AND (p_employee_min IS NULL OR CAST(erl.employee_count AS INTEGER) >= p_employee_min)
    AND (p_employee_max IS NULL OR CAST(erl.employee_count AS INTEGER) <= p_employee_max)
    AND (p_founded_min IS NULL OR CAST(erl.founded_year AS INTEGER) >= p_founded_min)
    AND (p_founded_max IS NULL OR CAST(erl.founded_year AS INTEGER) <= p_founded_max)
  GROUP BY keyword
  ORDER BY count DESC, keyword;
END;
$$;