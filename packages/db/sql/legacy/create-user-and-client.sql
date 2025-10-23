-- Create user record and default client for djoere@buildrs.ai
-- Run this in Supabase SQL Editor

DO $$
DECLARE
    user_id_text TEXT := 'a53e1c14-81fd-4643-b24c-6bb0b4f805ba';
    new_client_id UUID;
BEGIN
    -- 1. Create user record in public.users table
    INSERT INTO public.users (id, email, full_name, created_at)
    VALUES (
        user_id_text,
        'djoere@buildrs.ai',
        'Djoere Bloemheuvel',
        NOW()
    )
    ON CONFLICT (id) DO UPDATE SET
        email = EXCLUDED.email,
        full_name = EXCLUDED.full_name;

    -- 2. Create default client
    INSERT INTO public.clients (id, company_name, domain, owner_user_id, created_at)
    VALUES (
        gen_random_uuid(),
        'Buildrs',
        'buildrs.ai',
        user_id_text,
        NOW()
    )
    RETURNING id INTO new_client_id;

    -- 3. Update user with active client
    UPDATE public.users 
    SET active_client_id = new_client_id
    WHERE id = user_id_text;

    RAISE NOTICE 'Created user % with client %', user_id_text, new_client_id;
END $$;

-- Verify everything was created correctly
SELECT 'User record:' as info;
SELECT id, email, full_name, active_client_id, created_at 
FROM public.users 
WHERE email = 'djoere@buildrs.ai';

SELECT 'Client record:' as info;
SELECT c.id, c.company_name, c.domain, c.owner_user_id
FROM public.clients c
JOIN public.users u ON u.active_client_id = c.id
WHERE u.email = 'djoere@buildrs.ai';