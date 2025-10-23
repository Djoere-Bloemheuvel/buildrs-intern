-- Fix circular dependency cleanup for users and clients tables
-- This script handles the foreign key constraints properly

BEGIN;

-- Step 1: First, set all active_client_id references to NULL to break the circular dependency
UPDATE users 
SET active_client_id = NULL 
WHERE active_client_id IS NOT NULL;

-- Step 2: Now we can safely delete from clients table
-- (since no users are referencing any clients anymore)
DELETE FROM clients WHERE owner_user_id != 'user_2qaMuiC3l5dHsHnOvlWgb5tKJht';

-- Step 3: Delete users that are not the target user
-- (now safe since no clients reference any users via owner_user_id due to step 2)
DELETE FROM users WHERE id != 'user_2qaMuiC3l5dHsHnOvlWgb5tKJht';

-- Step 4: Update the remaining user's active_client_id to reference their client
-- First, get the client_id for the remaining user
UPDATE users 
SET active_client_id = (
    SELECT id FROM clients WHERE owner_user_id = 'user_2qaMuiC3l5dHsHnOvlWgb5tKJht'
)
WHERE id = 'user_2qaMuiC3l5dHsHnOvlWgb5tKJht';

-- Verify the cleanup worked
SELECT 'Users count:' as info, COUNT(*) as count FROM users
UNION ALL
SELECT 'Clients count:' as info, COUNT(*) as count FROM clients;

SELECT 'Remaining user:' as info, id, email, full_name, active_client_id FROM users;
SELECT 'Remaining client:' as info, id, owner_user_id, company_name, domain FROM clients;

COMMIT;