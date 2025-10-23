-- Complete cleanup of user djoere@buildrs.ai from ALL tables
-- Run this in Supabase SQL Editor

-- Step 1: Find the user ID first
DO $$ 
DECLARE
    user_id_to_delete TEXT;
BEGIN
    -- Get the user ID
    SELECT id INTO user_id_to_delete 
    FROM auth.users 
    WHERE email = 'djoere@buildrs.ai';
    
    IF user_id_to_delete IS NOT NULL THEN
        RAISE NOTICE 'Found user ID: %', user_id_to_delete;
        
        -- Step 2: Delete from all related tables (in correct order due to foreign keys)
        
        -- Delete user_clients relationships
        DELETE FROM public.user_clients WHERE user_id = user_id_to_delete;
        RAISE NOTICE 'Deleted user_clients records';
        
        -- Delete clients owned by this user 
        DELETE FROM public.clients WHERE owner_user_id = user_id_to_delete;
        RAISE NOTICE 'Deleted clients owned by user';
        
        -- Delete from public.users table
        DELETE FROM public.users WHERE id = user_id_to_delete;
        RAISE NOTICE 'Deleted from public.users';
        
        -- Finally delete from auth.users (this cascades to related auth tables)
        DELETE FROM auth.users WHERE id = user_id_to_delete::uuid;
        RAISE NOTICE 'Deleted from auth.users';
        
        RAISE NOTICE 'Complete cleanup finished for user: djoere@buildrs.ai';
    ELSE
        RAISE NOTICE 'User djoere@buildrs.ai not found in auth.users';
    END IF;
END $$;

-- Step 3: Verify cleanup
SELECT 'Verification - should be empty:' as info;

-- Check auth.users
SELECT 'auth.users:' as table_name, count(*) as remaining_records
FROM auth.users WHERE email = 'djoere@buildrs.ai'
UNION ALL
-- Check public.users  
SELECT 'public.users:', count(*) 
FROM public.users WHERE email = 'djoere@buildrs.ai'
UNION ALL
-- Check clients
SELECT 'public.clients:', count(*)
FROM public.clients c
LEFT JOIN auth.users u ON u.id::text = c.owner_user_id
WHERE u.email = 'djoere@buildrs.ai' OR u.email IS NULL;