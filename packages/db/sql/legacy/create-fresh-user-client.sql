-- Create fresh user and client records with proper circular dependency handling

BEGIN;

-- Step 1: Create the user first without the active_client_id reference
INSERT INTO users (id, email, full_name, active_client_id, created_at)
VALUES (
    'user_2qaMuiC3l5dHsHnOvlWgb5tKJht',
    'djoere@buildrs.nl', 
    'Djoere Bloemheuvel',
    NULL, -- Will be updated after client is created
    NOW()
);

-- Step 2: Create the client that references the user
INSERT INTO clients (id, owner_user_id, company_name, domain, created_at)
VALUES (
    gen_random_uuid(),
    'user_2qaMuiC3l5dHsHnOvlWgb5tKJht',
    'Buildrs',
    'buildrs.nl',
    NOW()
);

-- Step 3: Update the user's active_client_id to reference the newly created client
UPDATE users 
SET active_client_id = (
    SELECT id FROM clients WHERE owner_user_id = 'user_2qaMuiC3l5dHsHnOvlWgb5tKJht'
)
WHERE id = 'user_2qaMuiC3l5dHsHnOvlWgb5tKJht';

-- Verify the setup
SELECT 'User created:' as info, id, email, full_name, active_client_id FROM users;
SELECT 'Client created:' as info, id, owner_user_id, company_name, domain FROM clients;

-- Check that the references work both ways
SELECT 'User->Client reference check:' as info, u.email, c.company_name
FROM users u 
JOIN clients c ON u.active_client_id = c.id
WHERE u.id = 'user_2qaMuiC3l5dHsHnOvlWgb5tKJht';

SELECT 'Client->User reference check:' as info, c.company_name, u.email
FROM clients c 
JOIN users u ON c.owner_user_id = u.id
WHERE u.id = 'user_2qaMuiC3l5dHsHnOvlWgb5tKJht';

COMMIT;