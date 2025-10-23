-- Migration: Add RPC functions for email ready leads filter options
-- Description: Creates functions to get distinct filter values from email_ready_leads view

-- =====================================================================
-- EMAIL READY LEADS FILTER OPTIONS RPC FUNCTIONS
-- =====================================================================

-- Drop existing functions if they exist
DROP FUNCTION IF EXISTS public.get_email_ready_leads_function_groups;
DROP FUNCTION IF EXISTS public.get_email_ready_leads_industries;
DROP FUNCTION IF EXISTS public.get_email_ready_leads_market_segments;
DROP FUNCTION IF EXISTS public.get_email_ready_leads_business_models;
DROP FUNCTION IF EXISTS public.get_email_ready_leads_countries;

-- =====================================================================
-- GET FUNCTION GROUPS FROM EMAIL READY LEADS
-- =====================================================================

CREATE OR REPLACE FUNCTION public.get_email_ready_leads_function_groups()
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
  GROUP BY TRIM(erl.function_group)
  ORDER BY count DESC, function_group ASC;
$$;

-- =====================================================================
-- GET INDUSTRIES FROM EMAIL READY LEADS
-- =====================================================================

CREATE OR REPLACE FUNCTION public.get_email_ready_leads_industries()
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
  GROUP BY TRIM(erl.ai_industry)
  ORDER BY count DESC, industry ASC;
$$;

-- =====================================================================
-- GET MARKET SEGMENTS FROM EMAIL READY LEADS
-- =====================================================================

CREATE OR REPLACE FUNCTION public.get_email_ready_leads_market_segments()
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
  GROUP BY TRIM(erl.market_segment)
  ORDER BY count DESC, market_segment ASC;
$$;

-- =====================================================================
-- GET BUSINESS MODELS FROM EMAIL READY LEADS
-- =====================================================================

CREATE OR REPLACE FUNCTION public.get_email_ready_leads_business_models()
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
  GROUP BY TRIM(erl.business_model)
  ORDER BY count DESC, business_model ASC;
$$;

-- =====================================================================
-- GET COUNTRIES FROM EMAIL READY LEADS
-- =====================================================================

CREATE OR REPLACE FUNCTION public.get_email_ready_leads_countries()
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
  GROUP BY TRIM(erl.country)
  ORDER BY count DESC, country ASC;
$$;

-- Add helpful comments
COMMENT ON FUNCTION get_email_ready_leads_function_groups IS 'Get distinct function groups from email ready leads with counts';
COMMENT ON FUNCTION get_email_ready_leads_industries IS 'Get distinct industries from email ready leads with counts';
COMMENT ON FUNCTION get_email_ready_leads_market_segments IS 'Get distinct market segments from email ready leads with counts';
COMMENT ON FUNCTION get_email_ready_leads_business_models IS 'Get distinct business models from email ready leads with counts';
COMMENT ON FUNCTION get_email_ready_leads_countries IS 'Get distinct countries from email ready leads with counts';