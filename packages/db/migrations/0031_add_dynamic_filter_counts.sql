-- Migration 0031: Add dynamic filter count functions that consider cross-filter dependencies
-- These functions allow calculating filter counts based on current filter selections

-- Function to get function groups with counts based on other active filters
CREATE OR REPLACE FUNCTION get_filtered_function_groups(
  p_industry text[] DEFAULT NULL,
  p_country text[] DEFAULT NULL,
  p_market_segment text[] DEFAULT NULL,
  p_business_model text[] DEFAULT NULL,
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
    AND (p_industry IS NULL OR erl.industry = ANY(p_industry))
    AND (p_country IS NULL OR erl.country = ANY(p_country))
    AND (p_market_segment IS NULL OR erl.market_segment = ANY(p_market_segment))
    AND (p_business_model IS NULL OR erl.business_model = ANY(p_business_model))
    AND (p_employee_min IS NULL OR erl.employee_count >= p_employee_min)
    AND (p_employee_max IS NULL OR erl.employee_count <= p_employee_max)
  GROUP BY erl.function_group
  ORDER BY count DESC, erl.function_group;
END;
$$;

-- Function to get industries with counts based on other active filters
CREATE OR REPLACE FUNCTION get_filtered_industries(
  p_function_group text[] DEFAULT NULL,
  p_country text[] DEFAULT NULL,
  p_market_segment text[] DEFAULT NULL,
  p_business_model text[] DEFAULT NULL,
  p_employee_min integer DEFAULT NULL,
  p_employee_max integer DEFAULT NULL
)
RETURNS TABLE(industry text, count bigint)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    erl.industry,
    COUNT(*) as count
  FROM email_ready_leads erl
  WHERE erl.industry IS NOT NULL
    AND (p_function_group IS NULL OR erl.function_group = ANY(p_function_group))
    AND (p_country IS NULL OR erl.country = ANY(p_country))
    AND (p_market_segment IS NULL OR erl.market_segment = ANY(p_market_segment))
    AND (p_business_model IS NULL OR erl.business_model = ANY(p_business_model))
    AND (p_employee_min IS NULL OR erl.employee_count >= p_employee_min)
    AND (p_employee_max IS NULL OR erl.employee_count <= p_employee_max)
  GROUP BY erl.industry
  ORDER BY count DESC, erl.industry;
END;
$$;

-- Function to get countries with counts based on other active filters
CREATE OR REPLACE FUNCTION get_filtered_countries(
  p_function_group text[] DEFAULT NULL,
  p_industry text[] DEFAULT NULL,
  p_market_segment text[] DEFAULT NULL,
  p_business_model text[] DEFAULT NULL,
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
    AND (p_industry IS NULL OR erl.industry = ANY(p_industry))
    AND (p_market_segment IS NULL OR erl.market_segment = ANY(p_market_segment))
    AND (p_business_model IS NULL OR erl.business_model = ANY(p_business_model))
    AND (p_employee_min IS NULL OR erl.employee_count >= p_employee_min)
    AND (p_employee_max IS NULL OR erl.employee_count <= p_employee_max)
  GROUP BY erl.country
  ORDER BY count DESC, erl.country;
END;
$$;

-- Function to get market segments with counts based on other active filters
CREATE OR REPLACE FUNCTION get_filtered_market_segments(
  p_function_group text[] DEFAULT NULL,
  p_industry text[] DEFAULT NULL,
  p_country text[] DEFAULT NULL,
  p_business_model text[] DEFAULT NULL,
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
    AND (p_industry IS NULL OR erl.industry = ANY(p_industry))
    AND (p_country IS NULL OR erl.country = ANY(p_country))
    AND (p_business_model IS NULL OR erl.business_model = ANY(p_business_model))
    AND (p_employee_min IS NULL OR erl.employee_count >= p_employee_min)
    AND (p_employee_max IS NULL OR erl.employee_count <= p_employee_max)
  GROUP BY erl.market_segment
  ORDER BY count DESC, erl.market_segment;
END;
$$;

-- Function to get business models with counts based on other active filters
CREATE OR REPLACE FUNCTION get_filtered_business_models(
  p_function_group text[] DEFAULT NULL,
  p_industry text[] DEFAULT NULL,
  p_country text[] DEFAULT NULL,
  p_market_segment text[] DEFAULT NULL,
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
    AND (p_industry IS NULL OR erl.industry = ANY(p_industry))
    AND (p_country IS NULL OR erl.country = ANY(p_country))
    AND (p_market_segment IS NULL OR erl.market_segment = ANY(p_market_segment))
    AND (p_employee_min IS NULL OR erl.employee_count >= p_employee_min)
    AND (p_employee_max IS NULL OR erl.employee_count <= p_employee_max)
  GROUP BY erl.business_model
  ORDER BY count DESC, erl.business_model;
END;
$$;