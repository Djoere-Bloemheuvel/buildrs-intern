-- Test the priority logic implementation
-- This should match what the frontend sends: sort_by='conversions', direction='asc'

\echo '=== Test: Priority Logic with sort_by=conversions (Frontend simulation) ==='
SELECT 
  first_name, 
  last_name, 
  company_name, 
  conversions, 
  verified, 
  created_at::date,
  'Priority: ' || 
    CASE 
      WHEN conversions = 0 AND verified = false THEN '1 (0 conv, unverified)'
      WHEN conversions = 0 AND verified = true THEN '2 (0 conv, verified)'
      WHEN conversions = 1 AND verified = false THEN '3 (1 conv, unverified)'
      WHEN conversions = 1 AND verified = true THEN '4 (1 conv, verified)'
      ELSE '5+ (higher conversions)'
    END as priority_explanation
FROM get_available_leads(
  '00000000-0000-0000-0000-000000000000'::uuid,
  p_sort_by => 'conversions',
  p_direction => 'asc'
) 
LIMIT 12;

\echo ''
\echo '=== Test: Default sorting (no sort_by) should be identical ==='
SELECT 
  first_name, 
  last_name, 
  company_name, 
  conversions, 
  verified, 
  created_at::date
FROM get_available_leads('00000000-0000-0000-0000-000000000000'::uuid) 
LIMIT 6;

\echo ''
\echo '=== Test: Non-conversions sorting should work differently ==='
SELECT 
  first_name, 
  last_name, 
  company_name
FROM get_available_leads(
  '00000000-0000-0000-0000-000000000000'::uuid,
  p_sort_by => 'company_name',
  p_direction => 'asc'
) 
LIMIT 6;

\echo ''
\echo '=== Verification: Check if we have any verified or higher conversion leads ==='
SELECT 
  'Verified leads:' as metric,
  COUNT(*) as count
FROM available_leads 
WHERE verified = true
UNION ALL
SELECT 
  'Leads with 1+ conversions:' as metric,
  COUNT(*) as count
FROM available_leads 
WHERE conversions > 0
UNION ALL
SELECT 
  'Total leads:' as metric,
  COUNT(*) as count
FROM available_leads;