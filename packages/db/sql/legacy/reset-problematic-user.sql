-- Reset the problematic user that might be causing 500 errors
-- Run this in Supabase SQL Editor

-- First, let's see what's wrong with the user
SELECT 'Current user state:' as info;
SELECT 
    id,
    email,
    email_confirmed_at,
    phone_confirmed_at,
    banned_until,
    deleted_at,
    is_sso_user,
    raw_app_meta_data,
    raw_user_meta_data
FROM auth.users 
WHERE email = 'djoere@buildrs.ai';

-- Clean up any potential issues
UPDATE auth.users 
SET 
    email_confirmed_at = NOW(),
    phone_confirmed_at = null,
    banned_until = null,
    deleted_at = null,
    raw_app_meta_data = '{}',
    raw_user_meta_data = jsonb_build_object('full_name', 'Djoere Bloemheuvel')
WHERE email = 'djoere@buildrs.ai';

-- Verify the fix
SELECT 'User after cleanup:' as info;
SELECT 
    id,
    email,
    email_confirmed_at,
    banned_until,
    deleted_at
FROM auth.users 
WHERE email = 'djoere@buildrs.ai';