-- Check taxonomy table data
SELECT 
  t.type,
  t.name,
  t.slug,
  parent.name as parent_name,
  t.parent_id
FROM taxonomy t
LEFT JOIN taxonomy parent ON t.parent_id = parent.id
ORDER BY t.type, parent.name, t.name;

-- Specifically check for construction/building related entries
SELECT 
  t.type,
  t.name,
  t.slug,
  parent.name as parent_name
FROM taxonomy t
LEFT JOIN taxonomy parent ON t.parent_id = parent.id
WHERE 
  t.name ILIKE '%bouw%' 
  OR t.name ILIKE '%install%' 
  OR t.name ILIKE '%techniek%'
  OR t.name ILIKE '%construction%'
  OR parent.name ILIKE '%bouw%'
  OR parent.name ILIKE '%install%'
  OR parent.name ILIKE '%techniek%'
ORDER BY t.type, t.name;

-- Count entries by type
SELECT 
  type, 
  COUNT(*) as count
FROM taxonomy 
GROUP BY type 
ORDER BY type;