-- Fix profile for existing user djoere@buildrs.ai
-- Run this in Supabase SQL Editor

-- First, let's check what users exist in auth.users
SELECT 'Current auth users:' as info;
SELECT id, email, created_at FROM auth.users WHERE email = 'djoere@buildrs.ai';

-- Create profile for djoere@buildrs.ai 
-- We need to get the actual user_id from auth.users first
DO $$ 
DECLARE
    user_record RECORD;
    new_client_id UUID;
BEGIN
    -- Get the user ID for djoere@buildrs.ai
    SELECT id INTO user_record FROM auth.users WHERE email = 'djoere@buildrs.ai' LIMIT 1;
    
    IF user_record.id IS NOT NULL THEN
        -- Create profile if it doesn't exist
        INSERT INTO public.profiles (user_id, full_name, created_at)
        VALUES (
            user_record.id::text,
            'Djoere Bloemheuvel', 
            NOW()
        )
        ON CONFLICT (user_id) DO UPDATE SET
            full_name = EXCLUDED.full_name;
        
        -- Create a default client
        INSERT INTO public.clients (id, company_name, domain, owner_user_id, created_at)
        VALUES (
            gen_random_uuid(),
            'Buildrs',
            'buildrs.ai',
            user_record.id::text,
            NOW()
        )
        ON CONFLICT (owner_user_id, company_name) DO NOTHING
        RETURNING id INTO new_client_id;
        
        -- Update profile with active client
        UPDATE public.profiles 
        SET active_client_id = new_client_id
        WHERE user_id = user_record.id::text;
        
        -- Create user_clients relationship
        INSERT INTO public.user_clients (user_id, client_id, role, is_default, created_at)
        VALUES (
            user_record.id::text,
            new_client_id,
            'owner',
            true,
            NOW()
        )
        ON CONFLICT (user_id, client_id) DO NOTHING;
        
        RAISE NOTICE 'Profile created for user: % with client: %', user_record.id, new_client_id;
    ELSE
        RAISE NOTICE 'User djoere@buildrs.ai not found in auth.users';
    END IF;
END $$;

-- Verify the setup
SELECT 'Verification - Profile:' as info;
SELECT p.*, c.company_name, c.domain 
FROM public.profiles p
LEFT JOIN public.clients c ON p.active_client_id = c.id
WHERE p.user_id IN (
    SELECT id::text FROM auth.users WHERE email = 'djoere@buildrs.ai'
);