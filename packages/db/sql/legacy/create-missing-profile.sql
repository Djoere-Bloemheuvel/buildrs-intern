-- Manually create the missing profile for the existing user
-- This bypasses RLS since it's run as superuser/service role

-- First check if profile exists
SELECT 'Before insert - profiles count:' as info, count(*) FROM profiles;

-- Insert the missing profile
INSERT INTO profiles (user_id, full_name, created_at)
VALUES (
    'a53e1c14-81fd-4643-b24c-6bb0b4f805ba',
    'Test User',
    NOW()
)
ON CONFLICT (user_id) DO NOTHING;

-- Check result
SELECT 'After insert - profiles count:' as info, count(*) FROM profiles;
SELECT 'Profile details:' as info, * FROM profiles WHERE user_id = 'a53e1c14-81fd-4643-b24c-6bb0b4f805ba';

-- Also check if the trigger exists and is properly configured
SELECT 
    'Trigger status:' as info,
    trigger_name,
    event_manipulation,
    action_timing,
    action_statement
FROM information_schema.triggers 
WHERE trigger_name = 'on_auth_user_created';