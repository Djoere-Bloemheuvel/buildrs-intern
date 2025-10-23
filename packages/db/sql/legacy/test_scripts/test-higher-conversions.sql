-- Test leads with higher conversions to verify priority sorting
\echo '=== Test: Leads with conversions > 0 (should appear after 0-conversion leads) ==='
SELECT 
  first_name, 
  last_name, 
  company_name, 
  conversions, 
  verified,
  'Priority: ' || 
    CASE 
      WHEN conversions = 0 AND verified = false THEN '1 (lowest priority)'
      WHEN conversions = 0 AND verified = true THEN '2 (0 conv, verified)'
      WHEN conversions = 1 AND verified = false THEN '3 (1 conv, unverified)'
      WHEN conversions = 1 AND verified = true THEN '4 (1 conv, verified)'
      ELSE '5+ (conversions: ' || conversions || ')'
    END as priority_explanation
FROM get_available_leads(
  '00000000-0000-0000-0000-000000000000'::uuid,
  p_sort_by => 'conversions',
  p_direction => 'asc'
) 
WHERE conversions > 0 
LIMIT 10;