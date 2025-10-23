-- Check users table for djoere@buildrs.ai
-- Run this in Supabase SQL Editor

-- Check what's in the users table
SELECT 'Users table contents:' as info;
SELECT id, email, full_name, active_client_id, created_at 
FROM public.users 
WHERE email = 'djoere@buildrs.ai';

-- Check if user has any clients
SELECT 'Clients for this user:' as info;
SELECT c.id, c.company_name, c.domain, c.owner_user_id
FROM public.clients c
JOIN public.users u ON u.id = c.owner_user_id
WHERE u.email = 'djoere@buildrs.ai';

-- Check auth.users
SELECT 'Auth users:' as info;
SELECT id, email, email_confirmed_at, created_at
FROM auth.users 
WHERE email = 'djoere@buildrs.ai';