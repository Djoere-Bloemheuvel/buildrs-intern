-- Manual profile creation SQL
-- Run this directly in Supabase SQL Editor with admin privileges

-- Check if user exists in auth.users first
SELECT 'Checking auth.users for user:' as info;
-- Note: You'll need to verify this user exists in the auth dashboard

-- Create the missing profile
INSERT INTO public.profiles (user_id, full_name, created_at)
VALUES (
    'a53e1c14-81fd-4643-b24c-6bb0b4f805ba',
    'Test User',
    NOW()
)
ON CONFLICT (user_id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    created_at = COALESCE(profiles.created_at, EXCLUDED.created_at);

-- Create a default client
INSERT INTO public.clients (id, company_name, domain, owner_user_id, created_at)
VALUES (
    gen_random_uuid(),
    'Default Company',
    'default.com',
    'a53e1c14-81fd-4643-b24c-6bb0b4f805ba',
    NOW()
)
ON CONFLICT (owner_user_id, company_name) DO NOTHING
RETURNING id as client_id;

-- Get the client ID (you'll need to copy this from the result above)
-- Then run this with the actual client_id:

-- UPDATE public.profiles 
-- SET active_client_id = '[CLIENT_ID_FROM_ABOVE]'
-- WHERE user_id = 'a53e1c14-81fd-4643-b24c-6bb0b4f805ba';

-- Create user_clients relationship
-- INSERT INTO public.user_clients (user_id, client_id, role, is_default, created_at)
-- VALUES (
--     'a53e1c14-81fd-4643-b24c-6bb0b4f805ba',
--     '[CLIENT_ID_FROM_ABOVE]',
--     'owner',
--     true,
--     NOW()
-- );

-- Verify the setup
SELECT 'Final verification:' as info;
SELECT * FROM public.profiles WHERE user_id = 'a53e1c14-81fd-4643-b24c-6bb0b4f805ba';
SELECT * FROM public.clients WHERE owner_user_id = 'a53e1c14-81fd-4643-b24c-6bb0b4f805ba';
SELECT * FROM public.user_clients WHERE user_id = 'a53e1c14-81fd-4643-b24c-6bb0b4f805ba';