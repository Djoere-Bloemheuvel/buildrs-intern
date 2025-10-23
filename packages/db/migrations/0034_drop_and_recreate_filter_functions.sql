-- Migration 0034: Drop all existing filter functions and recreate with correct column names

-- Drop all existing filter functions with their exact signatures
DROP FUNCTION IF EXISTS get_filtered_function_groups(
  p_industry text[],
  p_country text[],
  p_market_segment text[],
  p_business_model text[],
  p_employee_min integer,
  p_employee_max integer
);

DROP FUNCTION IF EXISTS get_filtered_function_groups(
  p_industry text[],
  p_country text[],
  p_state text[],
  p_city text[],
  p_market_segment text[],
  p_business_model text[],
  p_seniority text[],
  p_job_title text[],
  p_employee_min integer,
  p_employee_max integer
);

DROP FUNCTION IF EXISTS get_filtered_industries(
  p_function_group text[],
  p_country text[],
  p_market_segment text[],
  p_business_model text[],
  p_employee_min integer,
  p_employee_max integer
);

DROP FUNCTION IF EXISTS get_filtered_industries(
  p_function_group text[],
  p_country text[],
  p_state text[],
  p_city text[],
  p_market_segment text[],
  p_business_model text[],
  p_seniority text[],
  p_job_title text[],
  p_employee_min integer,
  p_employee_max integer
);

DROP FUNCTION IF EXISTS get_filtered_countries(
  p_function_group text[],
  p_industry text[],
  p_market_segment text[],
  p_business_model text[],
  p_employee_min integer,
  p_employee_max integer
);

DROP FUNCTION IF EXISTS get_filtered_countries(
  p_function_group text[],
  p_industry text[],
  p_state text[],
  p_city text[],
  p_market_segment text[],
  p_business_model text[],
  p_seniority text[],
  p_job_title text[],
  p_employee_min integer,
  p_employee_max integer
);

DROP FUNCTION IF EXISTS get_filtered_market_segments(
  p_function_group text[],
  p_industry text[],
  p_country text[],
  p_business_model text[],
  p_employee_min integer,
  p_employee_max integer
);

DROP FUNCTION IF EXISTS get_filtered_market_segments(
  p_function_group text[],
  p_industry text[],
  p_country text[],
  p_state text[],
  p_city text[],
  p_business_model text[],
  p_seniority text[],
  p_job_title text[],
  p_employee_min integer,
  p_employee_max integer
);

DROP FUNCTION IF EXISTS get_filtered_business_models(
  p_function_group text[],
  p_industry text[],
  p_country text[],
  p_market_segment text[],
  p_employee_min integer,
  p_employee_max integer
);

DROP FUNCTION IF EXISTS get_filtered_business_models(
  p_function_group text[],
  p_industry text[],
  p_country text[],
  p_state text[],
  p_city text[],
  p_market_segment text[],
  p_seniority text[],
  p_job_title text[],
  p_employee_min integer,
  p_employee_max integer
);

DROP FUNCTION IF EXISTS get_filtered_seniority(
  p_function_group text[],
  p_industry text[],
  p_country text[],
  p_state text[],
  p_city text[],
  p_market_segment text[],
  p_business_model text[],
  p_job_title text[],
  p_employee_min integer,
  p_employee_max integer
);

DROP FUNCTION IF EXISTS get_filtered_job_titles(
  p_function_group text[],
  p_industry text[],
  p_country text[],
  p_state text[],
  p_city text[],
  p_market_segment text[],
  p_business_model text[],
  p_seniority text[],
  p_employee_min integer,
  p_employee_max integer
);

DROP FUNCTION IF EXISTS get_filtered_states(
  p_function_group text[],
  p_industry text[],
  p_country text[],
  p_city text[],
  p_market_segment text[],
  p_business_model text[],
  p_seniority text[],
  p_job_title text[],
  p_employee_min integer,
  p_employee_max integer
);

DROP FUNCTION IF EXISTS get_filtered_cities(
  p_function_group text[],
  p_industry text[],
  p_country text[],
  p_state text[],
  p_market_segment text[],
  p_business_model text[],
  p_seniority text[],
  p_job_title text[],
  p_employee_min integer,
  p_employee_max integer
);

DROP FUNCTION IF EXISTS get_filtered_subindustries(
  p_function_group text[],
  p_industry text[],
  p_country text[],
  p_state text[],
  p_city text[],
  p_market_segment text[],
  p_business_model text[],
  p_seniority text[],
  p_job_title text[],
  p_employee_min integer,
  p_employee_max integer
);

-- Now recreate all functions with correct column names and comprehensive parameters

-- Function to get function groups with counts based on other active filters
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

-- Function to get industries with counts based on other active filters
CREATE OR REPLACE FUNCTION get_filtered_industries(
  p_function_group text[] DEFAULT NULL,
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
RETURNS TABLE(industry text, count bigint)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    erl.ai_industry,
    COUNT(*) as count
  FROM email_ready_leads erl
  WHERE erl.ai_industry IS NOT NULL
    AND (p_function_group IS NULL OR erl.function_group = ANY(p_function_group))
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
  GROUP BY erl.ai_industry
  ORDER BY count DESC, erl.ai_industry;
END;
$$;

-- Function to get subindustries with counts based on other active filters
CREATE OR REPLACE FUNCTION get_filtered_subindustries(
  p_function_group text[] DEFAULT NULL,
  p_industry text[] DEFAULT NULL,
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
RETURNS TABLE(subindustry text, count bigint)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    erl.ai_subindustry,
    COUNT(*) as count
  FROM email_ready_leads erl
  WHERE erl.ai_subindustry IS NOT NULL
    AND (p_function_group IS NULL OR erl.function_group = ANY(p_function_group))
    AND (p_industry IS NULL OR erl.ai_industry = ANY(p_industry))
    AND (p_country IS NULL OR erl.country = ANY(p_country))
    AND (p_state IS NULL OR erl.state = ANY(p_state))
    AND (p_city IS NULL OR erl.city = ANY(p_city))
    AND (p_market_segment IS NULL OR erl.market_segment = ANY(p_market_segment))
    AND (p_business_model IS NULL OR erl.business_model = ANY(p_business_model))
    AND (p_seniority IS NULL OR erl.seniority = ANY(p_seniority))
    AND (p_job_title IS NULL OR erl.job_title = ANY(p_job_title))
    AND (p_employee_min IS NULL OR CAST(erl.employee_count AS INTEGER) >= p_employee_min)
    AND (p_employee_max IS NULL OR CAST(erl.employee_count AS INTEGER) <= p_employee_max)
  GROUP BY erl.ai_subindustry
  ORDER BY count DESC, erl.ai_subindustry;
END;
$$;

-- Function to get countries with counts based on other active filters
CREATE OR REPLACE FUNCTION get_filtered_countries(
  p_function_group text[] DEFAULT NULL,
  p_industry text[] DEFAULT NULL,
  p_subindustry text[] DEFAULT NULL,
  p_state text[] DEFAULT NULL,
  p_city text[] DEFAULT NULL,
  p_market_segment text[] DEFAULT NULL,
  p_business_model text[] DEFAULT NULL,
  p_seniority text[] DEFAULT NULL,
  p_job_title text[] DEFAULT NULL,
  p_employee_min integer DEFAULT NULL,
  p_employee_max integer DEFAULT NULL
)
RETURNS TABLE(country text, count bigint)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    erl.country,
    COUNT(*) as count
  FROM email_ready_leads erl
  WHERE erl.country IS NOT NULL
    AND (p_function_group IS NULL OR erl.function_group = ANY(p_function_group))
    AND (p_industry IS NULL OR erl.ai_industry = ANY(p_industry))
    AND (p_subindustry IS NULL OR erl.ai_subindustry = ANY(p_subindustry))
    AND (p_state IS NULL OR erl.state = ANY(p_state))
    AND (p_city IS NULL OR erl.city = ANY(p_city))
    AND (p_market_segment IS NULL OR erl.market_segment = ANY(p_market_segment))
    AND (p_business_model IS NULL OR erl.business_model = ANY(p_business_model))
    AND (p_seniority IS NULL OR erl.seniority = ANY(p_seniority))
    AND (p_job_title IS NULL OR erl.job_title = ANY(p_job_title))
    AND (p_employee_min IS NULL OR CAST(erl.employee_count AS INTEGER) >= p_employee_min)
    AND (p_employee_max IS NULL OR CAST(erl.employee_count AS INTEGER) <= p_employee_max)
  GROUP BY erl.country
  ORDER BY count DESC, erl.country;
END;
$$;

-- Function to get states with counts based on other active filters
CREATE OR REPLACE FUNCTION get_filtered_states(
  p_function_group text[] DEFAULT NULL,
  p_industry text[] DEFAULT NULL,
  p_subindustry text[] DEFAULT NULL,
  p_country text[] DEFAULT NULL,
  p_city text[] DEFAULT NULL,
  p_market_segment text[] DEFAULT NULL,
  p_business_model text[] DEFAULT NULL,
  p_seniority text[] DEFAULT NULL,
  p_job_title text[] DEFAULT NULL,
  p_employee_min integer DEFAULT NULL,
  p_employee_max integer DEFAULT NULL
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
    AND (p_industry IS NULL OR erl.ai_industry = ANY(p_industry))
    AND (p_subindustry IS NULL OR erl.ai_subindustry = ANY(p_subindustry))
    AND (p_country IS NULL OR erl.country = ANY(p_country))
    AND (p_city IS NULL OR erl.city = ANY(p_city))
    AND (p_market_segment IS NULL OR erl.market_segment = ANY(p_market_segment))
    AND (p_business_model IS NULL OR erl.business_model = ANY(p_business_model))
    AND (p_seniority IS NULL OR erl.seniority = ANY(p_seniority))
    AND (p_job_title IS NULL OR erl.job_title = ANY(p_job_title))
    AND (p_employee_min IS NULL OR CAST(erl.employee_count AS INTEGER) >= p_employee_min)
    AND (p_employee_max IS NULL OR CAST(erl.employee_count AS INTEGER) <= p_employee_max)
  GROUP BY erl.state
  ORDER BY count DESC, erl.state;
END;
$$;

-- Function to get cities with counts based on other active filters
CREATE OR REPLACE FUNCTION get_filtered_cities(
  p_function_group text[] DEFAULT NULL,
  p_industry text[] DEFAULT NULL,
  p_subindustry text[] DEFAULT NULL,
  p_country text[] DEFAULT NULL,
  p_state text[] DEFAULT NULL,
  p_market_segment text[] DEFAULT NULL,
  p_business_model text[] DEFAULT NULL,
  p_seniority text[] DEFAULT NULL,
  p_job_title text[] DEFAULT NULL,
  p_employee_min integer DEFAULT NULL,
  p_employee_max integer DEFAULT NULL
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
    AND (p_industry IS NULL OR erl.ai_industry = ANY(p_industry))
    AND (p_subindustry IS NULL OR erl.ai_subindustry = ANY(p_subindustry))
    AND (p_country IS NULL OR erl.country = ANY(p_country))
    AND (p_state IS NULL OR erl.state = ANY(p_state))
    AND (p_market_segment IS NULL OR erl.market_segment = ANY(p_market_segment))
    AND (p_business_model IS NULL OR erl.business_model = ANY(p_business_model))
    AND (p_seniority IS NULL OR erl.seniority = ANY(p_seniority))
    AND (p_job_title IS NULL OR erl.job_title = ANY(p_job_title))
    AND (p_employee_min IS NULL OR CAST(erl.employee_count AS INTEGER) >= p_employee_min)
    AND (p_employee_max IS NULL OR CAST(erl.employee_count AS INTEGER) <= p_employee_max)
  GROUP BY erl.city
  ORDER BY count DESC, erl.city;
END;
$$;

-- Function to get market segments with counts based on other active filters
CREATE OR REPLACE FUNCTION get_filtered_market_segments(
  p_function_group text[] DEFAULT NULL,
  p_industry text[] DEFAULT NULL,
  p_subindustry text[] DEFAULT NULL,
  p_country text[] DEFAULT NULL,
  p_state text[] DEFAULT NULL,
  p_city text[] DEFAULT NULL,
  p_business_model text[] DEFAULT NULL,
  p_seniority text[] DEFAULT NULL,
  p_job_title text[] DEFAULT NULL,
  p_employee_min integer DEFAULT NULL,
  p_employee_max integer DEFAULT NULL
)
RETURNS TABLE(market_segment text, count bigint)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    erl.market_segment,
    COUNT(*) as count
  FROM email_ready_leads erl
  WHERE erl.market_segment IS NOT NULL
    AND (p_function_group IS NULL OR erl.function_group = ANY(p_function_group))
    AND (p_industry IS NULL OR erl.ai_industry = ANY(p_industry))
    AND (p_subindustry IS NULL OR erl.ai_subindustry = ANY(p_subindustry))
    AND (p_country IS NULL OR erl.country = ANY(p_country))
    AND (p_state IS NULL OR erl.state = ANY(p_state))
    AND (p_city IS NULL OR erl.city = ANY(p_city))
    AND (p_business_model IS NULL OR erl.business_model = ANY(p_business_model))
    AND (p_seniority IS NULL OR erl.seniority = ANY(p_seniority))
    AND (p_job_title IS NULL OR erl.job_title = ANY(p_job_title))
    AND (p_employee_min IS NULL OR CAST(erl.employee_count AS INTEGER) >= p_employee_min)
    AND (p_employee_max IS NULL OR CAST(erl.employee_count AS INTEGER) <= p_employee_max)
  GROUP BY erl.market_segment
  ORDER BY count DESC, erl.market_segment;
END;
$$;

-- Function to get business models with counts based on other active filters
CREATE OR REPLACE FUNCTION get_filtered_business_models(
  p_function_group text[] DEFAULT NULL,
  p_industry text[] DEFAULT NULL,
  p_subindustry text[] DEFAULT NULL,
  p_country text[] DEFAULT NULL,
  p_state text[] DEFAULT NULL,
  p_city text[] DEFAULT NULL,
  p_market_segment text[] DEFAULT NULL,
  p_seniority text[] DEFAULT NULL,
  p_job_title text[] DEFAULT NULL,
  p_employee_min integer DEFAULT NULL,
  p_employee_max integer DEFAULT NULL
)
RETURNS TABLE(business_model text, count bigint)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    erl.business_model,
    COUNT(*) as count
  FROM email_ready_leads erl
  WHERE erl.business_model IS NOT NULL
    AND (p_function_group IS NULL OR erl.function_group = ANY(p_function_group))
    AND (p_industry IS NULL OR erl.ai_industry = ANY(p_industry))
    AND (p_subindustry IS NULL OR erl.ai_subindustry = ANY(p_subindustry))
    AND (p_country IS NULL OR erl.country = ANY(p_country))
    AND (p_state IS NULL OR erl.state = ANY(p_state))
    AND (p_city IS NULL OR erl.city = ANY(p_city))
    AND (p_market_segment IS NULL OR erl.market_segment = ANY(p_market_segment))
    AND (p_seniority IS NULL OR erl.seniority = ANY(p_seniority))
    AND (p_job_title IS NULL OR erl.job_title = ANY(p_job_title))
    AND (p_employee_min IS NULL OR CAST(erl.employee_count AS INTEGER) >= p_employee_min)
    AND (p_employee_max IS NULL OR CAST(erl.employee_count AS INTEGER) <= p_employee_max)
  GROUP BY erl.business_model
  ORDER BY count DESC, erl.business_model;
END;
$$;

-- Function to get seniority levels with counts based on other active filters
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
  ORDER BY count DESC, erl.seniority;
END;
$$;

-- Function to get job titles with counts based on other active filters
CREATE OR REPLACE FUNCTION get_filtered_job_titles(
  p_function_group text[] DEFAULT NULL,
  p_industry text[] DEFAULT NULL,
  p_subindustry text[] DEFAULT NULL,
  p_country text[] DEFAULT NULL,
  p_state text[] DEFAULT NULL,
  p_city text[] DEFAULT NULL,
  p_market_segment text[] DEFAULT NULL,
  p_business_model text[] DEFAULT NULL,
  p_seniority text[] DEFAULT NULL,
  p_employee_min integer DEFAULT NULL,
  p_employee_max integer DEFAULT NULL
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
    AND (p_industry IS NULL OR erl.ai_industry = ANY(p_industry))
    AND (p_subindustry IS NULL OR erl.ai_subindustry = ANY(p_subindustry))
    AND (p_country IS NULL OR erl.country = ANY(p_country))
    AND (p_state IS NULL OR erl.state = ANY(p_state))
    AND (p_city IS NULL OR erl.city = ANY(p_city))
    AND (p_market_segment IS NULL OR erl.market_segment = ANY(p_market_segment))
    AND (p_business_model IS NULL OR erl.business_model = ANY(p_business_model))
    AND (p_seniority IS NULL OR erl.seniority = ANY(p_seniority))
    AND (p_employee_min IS NULL OR CAST(erl.employee_count AS INTEGER) >= p_employee_min)
    AND (p_employee_max IS NULL OR CAST(erl.employee_count AS INTEGER) <= p_employee_max)
  GROUP BY erl.job_title
  ORDER BY count DESC, erl.job_title;
END;
$$;