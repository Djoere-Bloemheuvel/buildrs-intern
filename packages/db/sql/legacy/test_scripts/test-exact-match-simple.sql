-- Simple SQL test for exact-match filters and default sorting

\echo '=== Testing Default Sorting ==='
SELECT 
  first_name, 
  last_name, 
  company_name, 
  conversions, 
  verified, 
  created_at::date 
FROM get_available_leads('00000000-0000-0000-0000-000000000000'::uuid)
LIMIT 5;

\echo ''
\echo '=== Testing Exact Match Function Groups ==='
SELECT 
  first_name, 
  last_name, 
  function_group,
  company_name
FROM get_available_leads(
  '00000000-0000-0000-0000-000000000000'::uuid,
  p_function_groups => ARRAY['Marketing']
) 
LIMIT 5;

\echo ''
\echo '=== Testing Exact Match Industries ==='
SELECT 
  first_name, 
  last_name, 
  industry,
  company_name
FROM get_available_leads(
  '00000000-0000-0000-0000-000000000000'::uuid,
  p_industries => ARRAY['Technology']
) 
LIMIT 5;

\echo ''
\echo '=== Testing Fuzzy Search ==='
SELECT 
  first_name, 
  last_name, 
  company_name
FROM get_available_leads(
  '00000000-0000-0000-0000-000000000000'::uuid,
  p_q => 'tech'
) 
LIMIT 3;

\echo ''
\echo '=== Testing Count Consistency ==='
SELECT 'Count result:' as label, total FROM count_available_leads(
  '00000000-0000-0000-0000-000000000000'::uuid,
  p_industries => ARRAY['Healthcare']
);

SELECT 'Get result count:' as label, COUNT(*) as total FROM get_available_leads(
  '00000000-0000-0000-0000-000000000000'::uuid,
  p_industries => ARRAY['Healthcare'],
  p_page_size => 1000
);

\echo ''
\echo '=== Testing Custom Sorting ==='
SELECT 
  first_name, 
  last_name, 
  company_name
FROM get_available_leads(
  '00000000-0000-0000-0000-000000000000'::uuid,
  p_sort_by => 'company_name',
  p_direction => 'asc'
) 
LIMIT 5;