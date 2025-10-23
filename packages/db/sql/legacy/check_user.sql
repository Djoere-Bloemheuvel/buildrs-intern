-- Check what users and profiles exist
SELECT 'Users in auth.users:' as info, id, email, created_at FROM auth.users LIMIT 5;

SELECT 'Profiles in public.profiles:' as info, user_id, full_name, created_at FROM public.profiles LIMIT 5;

-- Check if the specific user has a profile
SELECT 'Profile for a53e1c14-81fd-4643-b24c-6bb0b4f805ba:' as info, * 
FROM public.profiles 
WHERE user_id = 'a53e1c14-81fd-4643-b24c-6bb0b4f805ba';

-- Check if trigger exists
SELECT 'Trigger info:' as info, trigger_name, event_manipulation, action_statement 
FROM information_schema.triggers 
WHERE trigger_name = 'on_auth_user_created';