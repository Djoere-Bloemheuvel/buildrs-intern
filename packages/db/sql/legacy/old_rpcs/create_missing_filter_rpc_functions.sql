-- =====================================================================
-- CREATE MISSING FILTER RPC FUNCTIONS
-- =====================================================================
-- These RPC functions are called by the frontend but were missing from database
-- The frontend expects: [{function_group: "Sales"}, {function_group: "Marketing"}]
-- Not arrays like the old distinct_* functions return

SET search_path = public;

-- =====================================================================
-- 1. GET AVAILABLE FUNCTION GROUPS RPC
-- =====================================================================

CREATE OR REPLACE FUNCTION public.get_available_function_groups()
RETURNS TABLE(function_group text)
LANGUAGE sql
STABLE
SECURITY INVOKER
AS $$
  SELECT DISTINCT c.function_group
  FROM contacts c
  WHERE c.function_group IS NOT NULL 
    AND TRIM(c.function_group) != ''
  ORDER BY c.function_group;
$$;

-- =====================================================================
-- 2. GET AVAILABLE INDUSTRIES RPC  
-- =====================================================================

CREATE OR REPLACE FUNCTION public.get_available_industries()
RETURNS TABLE(industry text)
LANGUAGE sql
STABLE  
SECURITY INVOKER
AS $$
  SELECT DISTINCT c.industry
  FROM companies c
  WHERE c.industry IS NOT NULL 
    AND TRIM(c.industry) != ''
  ORDER BY c.industry;
$$;

-- =====================================================================
-- 3. GET AVAILABLE LOCATIONS RPC
-- =====================================================================

CREATE OR REPLACE FUNCTION public.get_available_locations()
RETURNS TABLE(location text)
LANGUAGE sql
STABLE
SECURITY INVOKER  
AS $$
  SELECT DISTINCT c.location
  FROM companies c
  WHERE c.location IS NOT NULL 
    AND TRIM(c.location) != ''
  ORDER BY c.location;
$$;

-- =====================================================================
-- 4. GET AVAILABLE MARKET SEGMENTS RPC
-- =====================================================================

CREATE OR REPLACE FUNCTION public.get_available_market_segments()
RETURNS TABLE(market_segment text)
LANGUAGE sql
STABLE
SECURITY INVOKER
AS $$
  SELECT DISTINCT c.market_segment
  FROM companies c
  WHERE c.market_segment IS NOT NULL 
    AND TRIM(c.market_segment) != ''
  ORDER BY c.market_segment;
$$;

-- =====================================================================
-- 5. GET AVAILABLE BUSINESS MODELS RPC
-- =====================================================================

CREATE OR REPLACE FUNCTION public.get_available_business_models()
RETURNS TABLE(business_model text)
LANGUAGE sql
STABLE
SECURITY INVOKER
AS $$
  SELECT DISTINCT c.business_model
  FROM companies c
  WHERE c.business_model IS NOT NULL 
    AND TRIM(c.business_model) != ''
  ORDER BY c.business_model;
$$;

-- =====================================================================
-- Test the functions
-- =====================================================================

-- Test each function to make sure they work
SELECT 'Testing get_available_function_groups...' AS status;
SELECT COUNT(*) FROM get_available_function_groups();

SELECT 'Testing get_available_industries...' AS status;  
SELECT COUNT(*) FROM get_available_industries();

SELECT 'Testing get_available_locations...' AS status;
SELECT COUNT(*) FROM get_available_locations();

SELECT 'Testing get_available_market_segments...' AS status;
SELECT COUNT(*) FROM get_available_market_segments();

SELECT 'Testing get_available_business_models...' AS status;
SELECT COUNT(*) FROM get_available_business_models();

SELECT '✅ All missing RPC functions created successfully!' AS final_status;