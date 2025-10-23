-- Test with real data to validate exact-match filters and default sorting

\echo '=== Test 1: Default Sorting (conversions ASC, verified DESC, created_at DESC) ==='
SELECT 
  first_name, 
  last_name, 
  company_name, 
  conversions, 
  verified, 
  created_at::date 
FROM get_available_leads('00000000-0000-0000-0000-000000000000'::uuid)
ORDER BY conversions ASC NULLS LAST, verified DESC NULLS LAST, created_at DESC
LIMIT 8;

\echo ''
\echo '=== Test 2: Exact Match - Marketing Decision Makers ==='
SELECT 
  first_name, 
  last_name, 
  function_group,
  company_name
FROM get_available_leads(
  '00000000-0000-0000-0000-000000000000'::uuid,
  p_function_groups => ARRAY['Marketing Decision Makers']
) 
LIMIT 5;

-- Test that partial match doesn't work
\echo ''
\echo '=== Test 3: Exact Match - Should NOT match "Marketing" (partial) ==='
SELECT COUNT(*) as should_be_zero FROM get_available_leads(
  '00000000-0000-0000-0000-000000000000'::uuid,
  p_function_groups => ARRAY['Marketing']  -- Should return 0, not partial match
);

\echo ''
\echo '=== Test 4: Exact Match Industries - Marketing, Branding & Design ==='
SELECT 
  first_name, 
  last_name, 
  industry,
  company_name
FROM get_available_leads(
  '00000000-0000-0000-0000-000000000000'::uuid,
  p_industries => ARRAY['Marketing, Branding & Design']
) 
LIMIT 5;

\echo ''
\echo '=== Test 5: Fuzzy Search (q parameter) - should find "tech" anywhere ==='
SELECT 
  first_name, 
  last_name, 
  company_name
FROM get_available_leads(
  '00000000-0000-0000-0000-000000000000'::uuid,
  p_q => 'tech'
) 
LIMIT 5;

\echo ''
\echo '=== Test 6: Count Consistency - Marketing industry ==='
SELECT 'Count function:' as source, total FROM count_available_leads(
  '00000000-0000-0000-0000-000000000000'::uuid,
  p_industries => ARRAY['Marketing, Branding & Design']
)
UNION ALL
SELECT 'Get function:' as source, COUNT(*)::integer as total FROM get_available_leads(
  '00000000-0000-0000-0000-000000000000'::uuid,
  p_industries => ARRAY['Marketing, Branding & Design'],
  p_page_size => 1000
);

\echo ''
\echo '=== Test 7: Custom Sorting Override - Company Name ASC ==='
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

\echo ''
\echo '=== Test 8: Verify Default vs Custom Sorting Difference ==='
\echo '-- Default sort (first result):'
SELECT company_name FROM get_available_leads('00000000-0000-0000-0000-000000000000'::uuid) LIMIT 1;

\echo '-- Custom sort by company_name ASC (first result):'
SELECT company_name FROM get_available_leads(
  '00000000-0000-0000-0000-000000000000'::uuid,
  p_sort_by => 'company_name', 
  p_direction => 'asc'
) LIMIT 1;