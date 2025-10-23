-- Debug Supabase Auth issues
-- Run this in Supabase SQL Editor

-- 1. Check if there are any problematic triggers
SELECT 'Auth triggers:' as info;
SELECT 
    trigger_name,
    event_manipulation,
    action_timing,
    action_statement
FROM information_schema.triggers 
WHERE event_object_schema = 'auth'
   OR action_statement LIKE '%auth.users%';

-- 2. Check for any RLS policies that might block auth operations  
SELECT 'Problematic RLS policies:' as info;
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual 
FROM pg_policies 
WHERE schemaname = 'public' 
  AND (qual LIKE '%auth.%' OR with_check LIKE '%auth.%');

-- 3. Check the user that's causing issues
SELECT 'Problematic user check:' as info;
SELECT id, email, email_confirmed_at, phone_confirmed_at, banned_until, deleted_at
FROM auth.users 
WHERE email = 'djoere@buildrs.ai';

-- 4. Check for any functions that might be failing
SELECT 'Custom functions on auth:' as info;
SELECT routine_name, routine_type, external_language
FROM information_schema.routines
WHERE routine_schema = 'public' 
  AND routine_definition LIKE '%auth.users%';