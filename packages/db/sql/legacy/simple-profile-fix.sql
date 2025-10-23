-- Simple profile fix - run this in Supabase SQL Editor
-- Replace 'a53e1c14-81fd-4643-b24c-6bb0b4f805ba' with your actual user ID

-- Create the missing profile
INSERT INTO public.profiles (user_id, full_name, created_at)
VALUES (
    'a53e1c14-81fd-4643-b24c-6bb0b4f805ba',
    'Test User',
    NOW()
)
ON CONFLICT (user_id) DO NOTHING;

-- Create a default client
INSERT INTO public.clients (id, company_name, domain, owner_user_id, created_at)
VALUES (
    gen_random_uuid(),
    'Default Company',
    'example.com',
    'a53e1c14-81fd-4643-b24c-6bb0b4f805ba',
    NOW()
)
RETURNING id;

-- Note: Copy the returned client ID and use it in the next queries
-- Update profile with active client (replace CLIENT_ID with the ID from above)
-- UPDATE public.profiles 
-- SET active_client_id = 'CLIENT_ID_HERE'
-- WHERE user_id = 'a53e1c14-81fd-4643-b24c-6bb0b4f805ba';

-- Verify the profile was created
SELECT * FROM public.profiles WHERE user_id = 'a53e1c14-81fd-4643-b24c-6bb0b4f805ba';