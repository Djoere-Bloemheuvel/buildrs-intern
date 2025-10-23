-- Cleanup user with foreign key constraints handling
-- Run this in Supabase SQL Editor

DO $$ 
DECLARE
    user_email TEXT := 'djoere@buildrs.ai';
    user_id_to_delete TEXT;
BEGIN
    -- Find user ID from public.users table (since auth.users is already cleaned)
    SELECT id INTO user_id_to_delete 
    FROM public.users 
    WHERE email = user_email;
    
    IF user_id_to_delete IS NOT NULL THEN
        RAISE NOTICE 'Found user ID in public.users: %', user_id_to_delete;
        
        -- Step 1: Break foreign key constraints by setting references to NULL
        -- Remove active_client_id from users first
        UPDATE public.users 
        SET active_client_id = NULL 
        WHERE id = user_id_to_delete;
        RAISE NOTICE 'Cleared active_client_id from user';
        
        -- Step 2: Now we can safely delete clients owned by this user
        DELETE FROM public.user_clients WHERE user_id = user_id_to_delete;
        RAISE NOTICE 'Deleted user_clients relationships';
        
        DELETE FROM public.clients WHERE owner_user_id = user_id_to_delete;
        RAISE NOTICE 'Deleted clients owned by user';
        
        -- Step 3: Finally delete the user
        DELETE FROM public.users WHERE id = user_id_to_delete;
        RAISE NOTICE 'Deleted user from public.users';
        
        RAISE NOTICE 'Complete cleanup finished for user: %', user_email;
    ELSE
        RAISE NOTICE 'User % not found in public.users', user_email;
    END IF;
END $$;

-- Verification
SELECT 'Final verification - should all be 0:' as info;

SELECT 'public.users:' as table_name, count(*) as remaining_records
FROM public.users WHERE email = 'djoere@buildrs.ai'
UNION ALL
SELECT 'public.clients:', count(*)
FROM public.clients WHERE owner_user_id IN (
    SELECT id FROM public.users WHERE email = 'djoere@buildrs.ai'
)
UNION ALL  
SELECT 'public.user_clients:', count(*)
FROM public.user_clients WHERE user_id IN (
    SELECT id FROM public.users WHERE email = 'djoere@buildrs.ai'
);