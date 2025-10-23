-- Nuclear option: Remove all custom auth triggers and policies
-- Run this if other fixes don't work

-- 1. Drop any custom triggers on auth schema
DO $$ 
DECLARE
    trigger_record RECORD;
BEGIN
    -- Find and drop custom triggers
    FOR trigger_record IN 
        SELECT trigger_name, event_object_table
        FROM information_schema.triggers 
        WHERE event_object_schema = 'auth'
          AND trigger_name NOT LIKE 'tr_%'  -- Keep system triggers
    LOOP
        EXECUTE format('DROP TRIGGER IF EXISTS %I ON auth.%I', 
                      trigger_record.trigger_name, 
                      trigger_record.event_object_table);
        RAISE NOTICE 'Dropped trigger: %', trigger_record.trigger_name;
    END LOOP;
END $$;

-- 2. Drop the problematic user bootstrap trigger if it exists
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS handle_new_user();
DROP FUNCTION IF EXISTS public.handle_new_user();

-- 3. Temporarily disable RLS on problematic tables
ALTER TABLE public.users DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.clients DISABLE ROW LEVEL SECURITY;

-- 4. Clean up the problematic user completely
DELETE FROM public.users WHERE email = 'djoere@buildrs.ai';
DELETE FROM auth.users WHERE email = 'djoere@buildrs.ai';

-- 5. Re-enable RLS (optional - you can do this later)
-- ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;

SELECT 'Auth cleanup complete - try signup again' as status;