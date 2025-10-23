-- =====================================================================
-- VERIFICATION QUERIES FOR SUPABASE REGISTRATION FLOW
-- =====================================================================
-- Run these in Supabase SQL Editor to verify system health
-- =====================================================================

-- 1. CHECK TRIGGERS: Verify auth triggers are properly installed
-- =====================================================================
SELECT 
    trigger_name,
    event_manipulation,
    action_timing,
    action_statement
FROM information_schema.triggers 
WHERE event_object_schema = 'auth' 
  AND event_object_table = 'users'
ORDER BY trigger_name;

-- Expected: Should show on_auth_user_created and on_auth_user_updated triggers

-- 2. CHECK RPC FUNCTIONS: Verify functions exist and are properly configured
-- =====================================================================
SELECT 
    p.proname as function_name,
    pg_get_function_arguments(p.oid) as arguments,
    pg_get_function_result(p.oid) as return_type,
    prosecdef as is_security_definer
FROM pg_proc p
JOIN pg_namespace n ON p.pronamespace = n.oid
WHERE n.nspname = 'public' 
  AND p.proname IN ('ensure_user_has_client', 'create_client_for_user', 'handle_new_user', 'handle_user_update')
ORDER BY p.proname;

-- Expected: Should show 4 functions, all with is_security_definer = true

-- 3. CHECK RLS POLICIES: Verify Row Level Security is properly configured
-- =====================================================================
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual,
    with_check
FROM pg_policies 
WHERE schemaname = 'public'
  AND tablename IN ('users', 'clients')
ORDER BY tablename, policyname;

-- Expected: Should show policies for both users and clients tables

-- 4. CHECK DATA INTEGRITY: Verify users and clients data
-- =====================================================================
-- Count of users and clients
SELECT 'Total Users' as metric, COUNT(*) as count FROM users
UNION ALL
SELECT 'Total Clients' as metric, COUNT(*) as count FROM clients
UNION ALL  
SELECT 'Users with Active Clients' as metric, COUNT(*) as count FROM users WHERE active_client_id IS NOT NULL
UNION ALL
SELECT 'Clients with Owners' as metric, COUNT(*) as count FROM clients WHERE owner_user_id IS NOT NULL;

-- 5. DOMAIN MATCHING TEST: Check if domain extraction works correctly
-- =====================================================================
-- This will show how domains are being extracted and normalized
SELECT 
    id,
    email,
    LOWER(SPLIT_PART(email, '@', 2)) as extracted_domain,
    active_client_id,
    CASE 
        WHEN active_client_id IS NOT NULL THEN '✅ Has Client'
        ELSE '❌ No Client'
    END as client_status
FROM users
ORDER BY email;

-- 6. CLIENT OWNERSHIP VERIFICATION: Check client ownership relationships  
-- =====================================================================
SELECT 
    c.id as client_id,
    c.company_name,
    c.domain,
    c.owner_user_id,
    u.email as owner_email,
    CASE 
        WHEN c.owner_user_id IS NULL THEN '⚠️ No Owner'
        WHEN u.email IS NULL THEN '❌ Invalid Owner'
        ELSE '✅ Valid Owner'
    END as ownership_status
FROM clients c
LEFT JOIN users u ON c.owner_user_id = u.id
ORDER BY c.domain;

-- 7. RLS ENFORCEMENT TEST: Verify RLS is actually working (run as authenticated user)
-- =====================================================================
-- Test if RLS blocks unauthorized access (this should return 0 rows if RLS is working)
-- SET role TO authenticated; -- Uncomment this if testing RLS enforcement
-- SELECT COUNT(*) as unauthorized_access_count 
-- FROM users 
-- WHERE id != auth.uid()::text;  -- Should be 0 if RLS is working

-- 8. FUNCTION SECURITY CHECK: Verify functions have correct search_path
-- =====================================================================
SELECT 
    p.proname as function_name,
    p.prosecdef as is_security_definer,
    p.proconfig as config_settings
FROM pg_proc p
JOIN pg_namespace n ON p.pronamespace = n.oid
WHERE n.nspname = 'public' 
  AND p.proname IN ('ensure_user_has_client', 'create_client_for_user')
ORDER BY p.proname;

-- Expected: Both functions should have is_security_definer = true

-- 9. COMPREHENSIVE HEALTH CHECK: Overall system status
-- =====================================================================
SELECT 
    'Registration Flow Health Check' as check_type,
    CASE 
        WHEN (
            SELECT COUNT(*) FROM information_schema.triggers 
            WHERE event_object_schema = 'auth' AND event_object_table = 'users'
        ) >= 2 THEN '✅ Triggers OK'
        ELSE '❌ Missing Triggers'
    END as trigger_status,
    CASE 
        WHEN (
            SELECT COUNT(*) FROM pg_proc p
            JOIN pg_namespace n ON p.pronamespace = n.oid
            WHERE n.nspname = 'public' 
              AND p.proname IN ('ensure_user_has_client', 'create_client_for_user')
              AND prosecdef = true
        ) = 2 THEN '✅ RPCs OK'
        ELSE '❌ Missing/Insecure RPCs'
    END as rpc_status,
    CASE 
        WHEN (
            SELECT COUNT(*) FROM pg_policies 
            WHERE schemaname = 'public' AND tablename IN ('users', 'clients')
        ) > 0 THEN '✅ RLS OK'
        ELSE '❌ Missing RLS'
    END as rls_status;

-- =====================================================================
-- ROLLBACK PROCEDURES (if needed)
-- =====================================================================

-- UNCOMMENT BELOW ONLY IF YOU NEED TO ROLLBACK THE REGISTRATION CLEANUP

-- -- 1. Remove all triggers and functions
-- -- DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
-- -- DROP TRIGGER IF EXISTS on_auth_user_updated ON auth.users;
-- -- DROP FUNCTION IF EXISTS handle_new_user() CASCADE;
-- -- DROP FUNCTION IF EXISTS handle_user_update() CASCADE;
-- -- DROP FUNCTION IF EXISTS create_client_for_user(TEXT, TEXT) CASCADE;
-- -- DROP FUNCTION IF EXISTS ensure_user_has_client(TEXT) CASCADE;

-- -- 2. Disable RLS (WARNING: This removes security!)
-- -- ALTER TABLE users DISABLE ROW LEVEL SECURITY;
-- -- ALTER TABLE clients DISABLE ROW LEVEL SECURITY;

-- -- 3. Clear all data (WARNING: This deletes all user data!)
-- -- DELETE FROM clients;
-- -- DELETE FROM users;