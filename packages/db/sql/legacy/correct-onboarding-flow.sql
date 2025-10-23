-- Correct onboarding flow: Client first, then User matched on domain

BEGIN;

-- Clear existing data first
UPDATE users SET active_client_id = NULL WHERE active_client_id IS NOT NULL;
DELETE FROM clients;
DELETE FROM users;

-- Step 1: ONBOARDING - Create client first (without owner_user_id reference)
-- This happens during company onboarding process
INSERT INTO clients (id, owner_user_id, company_name, domain, created_at)
VALUES (
    gen_random_uuid(),
    NULL, -- No owner yet, will be set when first user logs in
    'Buildrs',
    'buildrs.nl',
    NOW()
);

-- Step 2: LOGIN - User logs in and gets matched to client based on domain
-- This happens when user logs in and we extract domain from email
INSERT INTO users (id, email, full_name, active_client_id, created_at)
VALUES (
    'user_2qaMuiC3l5dHsHnOvlWgb5tKJht',
    'djoere@buildrs.nl', 
    'Djoere Bloemheuvel',
    (SELECT id FROM clients WHERE domain = 'buildrs.nl'), -- Match on domain
    NOW()
);

-- Step 3: Update client with owner_user_id (first user becomes owner)
UPDATE clients 
SET owner_user_id = 'user_2qaMuiC3l5dHsHnOvlWgb5tKJht'
WHERE domain = 'buildrs.nl' AND owner_user_id IS NULL;

-- Verify the correct flow
SELECT 'Step 1 - Client created during onboarding:' as info, id, owner_user_id, company_name, domain FROM clients;
SELECT 'Step 2 - User created and matched on domain:' as info, id, email, active_client_id FROM users;
SELECT 'Step 3 - Client updated with owner:' as info, id, owner_user_id, company_name FROM clients;

-- Verify domain matching works
SELECT 'Domain matching verification:' as info, 
       u.email, 
       c.company_name,
       c.domain,
       CASE 
           WHEN SPLIT_PART(u.email, '@', 2) = c.domain THEN 'MATCH ✓'
           ELSE 'NO MATCH ✗'
       END as domain_match
FROM users u 
JOIN clients c ON u.active_client_id = c.id;

COMMIT;