-- =====================================================================
-- COMPREHENSIVE SUPABASE REGISTRATION/ONBOARDING CLEANUP (EXECUTABLE)
-- =====================================================================
-- Run this in Supabase SQL Editor - safe to run multiple times
-- =====================================================================

-- =====================================================================
-- 1. CLEANUP: Remove ALL existing auth-related triggers and functions
-- =====================================================================

-- Drop all existing auth.users triggers (idempotent)
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP TRIGGER IF EXISTS on_auth_user_updated ON auth.users;
DROP TRIGGER IF EXISTS handle_new_user ON auth.users;
DROP TRIGGER IF EXISTS handle_user_update ON auth.users;

-- Drop legacy functions that might reference old tables (idempotent)  
DROP FUNCTION IF EXISTS handle_new_user() CASCADE;
DROP FUNCTION IF EXISTS handle_user_update() CASCADE;
DROP FUNCTION IF EXISTS create_client_for_user(UUID, TEXT) CASCADE;
DROP FUNCTION IF EXISTS create_client_for_user(TEXT, TEXT) CASCADE;
DROP FUNCTION IF EXISTS ensure_user_has_client(TEXT) CASCADE;

-- =====================================================================
-- 2. BOOTSTRAP TRIGGER: Robust auth.users → public.users sync
-- =====================================================================

-- Create minimal, robust trigger function (idempotent)
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER 
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    -- Simple, robust upsert to public.users with TEXT id
    INSERT INTO public.users (id, email, full_name, created_at)
    VALUES (
        NEW.id::text,  -- Explicitly cast to TEXT
        COALESCE(NEW.email, ''),
        COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', ''),
        NOW()
    )
    ON CONFLICT (id) DO UPDATE SET
        email = EXCLUDED.email,
        full_name = COALESCE(EXCLUDED.full_name, users.full_name),
        created_at = COALESCE(users.created_at, EXCLUDED.created_at);
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for new auth users (idempotent)
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW 
    EXECUTE FUNCTION handle_new_user();

-- Create trigger for auth user updates (idempotent)
CREATE OR REPLACE FUNCTION handle_user_update()
RETURNS TRIGGER 
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    UPDATE public.users 
    SET 
        email = NEW.email,
        full_name = COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', full_name)
    WHERE id = NEW.id::text;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER on_auth_user_updated
    AFTER UPDATE ON auth.users
    FOR EACH ROW 
    EXECUTE FUNCTION handle_user_update();

-- =====================================================================
-- 3. RPC FUNCTIONS: Domain matching and client creation (SECURITY DEFINER)
-- =====================================================================

-- Function to create new client for user (fixed TEXT type)
CREATE OR REPLACE FUNCTION create_client_for_user(user_id TEXT, email TEXT)
RETURNS UUID 
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    user_domain TEXT;
    company_name TEXT;
    new_client_id UUID;
BEGIN
    -- Validate input
    IF user_id IS NULL OR email IS NULL THEN
        RAISE EXCEPTION 'user_id and email cannot be null';
    END IF;
    
    -- Extract domain and create company name
    user_domain := LOWER(SPLIT_PART(email, '@', 2));
    
    -- Validate domain
    IF user_domain = '' OR user_domain = email THEN
        RAISE EXCEPTION 'Invalid email domain: %', email;
    END IF;
    
    -- Create company name from domain
    company_name := INITCAP(SPLIT_PART(user_domain, '.', 1));
    
    -- Check if client with this domain already exists
    SELECT id INTO new_client_id
    FROM clients 
    WHERE domain = user_domain 
    LIMIT 1;
    
    -- If client exists, use it; otherwise create new one
    IF new_client_id IS NULL THEN
        INSERT INTO clients (owner_user_id, company_name, domain, created_at)
        VALUES (user_id, company_name, user_domain, NOW())
        RETURNING id INTO new_client_id;
    ELSE
        -- Update existing client to set owner if not set
        UPDATE clients 
        SET owner_user_id = user_id
        WHERE id = new_client_id AND owner_user_id IS NULL;
    END IF;
    
    -- Update user with active client
    UPDATE users 
    SET active_client_id = new_client_id
    WHERE id = user_id;
    
    RETURN new_client_id;
EXCEPTION
    WHEN OTHERS THEN
        RAISE EXCEPTION 'Failed to create client for user %: %', email, SQLERRM;
END;
$$ LANGUAGE plpgsql;

-- Main RPC function for frontend (robust error handling)
CREATE OR REPLACE FUNCTION ensure_user_has_client(user_email TEXT DEFAULT NULL)
RETURNS TABLE(client_id UUID, company_name TEXT, domain TEXT, is_owner BOOLEAN) 
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    auth_user_id TEXT;
    current_client_id UUID;
    user_domain TEXT;
    result_record RECORD;
BEGIN
    -- Get authenticated user ID
    auth_user_id := auth.uid()::text;
    
    IF auth_user_id IS NULL THEN
        RAISE EXCEPTION 'Authentication required - please log in';
    END IF;
    
    -- Get user's email if not provided
    IF user_email IS NULL THEN
        SELECT email INTO user_email
        FROM users 
        WHERE id = auth_user_id;
        
        IF user_email IS NULL THEN
            RAISE EXCEPTION 'User email not found - please contact support';
        END IF;
    END IF;
    
    -- Check if user already has active client
    SELECT active_client_id INTO current_client_id
    FROM users 
    WHERE id = auth_user_id;
    
    IF current_client_id IS NOT NULL THEN
        -- Return existing client info
        SELECT c.id, c.company_name, c.domain, (c.owner_user_id = auth_user_id) as is_owner
        INTO result_record
        FROM clients c 
        WHERE c.id = current_client_id;
        
        IF result_record IS NOT NULL THEN
            client_id := result_record.id;
            company_name := result_record.company_name;
            domain := result_record.domain;
            is_owner := result_record.is_owner;
            
            RETURN NEXT;
            RETURN;
        END IF;
    END IF;
    
    -- Create new client for user (domain-based matching)
    current_client_id := create_client_for_user(auth_user_id, user_email);
    
    -- Return new client info
    SELECT c.id, c.company_name, c.domain, (c.owner_user_id = auth_user_id) as is_owner
    INTO result_record
    FROM clients c 
    WHERE c.id = current_client_id;
    
    client_id := result_record.id;
    company_name := result_record.company_name;
    domain := result_record.domain;
    is_owner := result_record.is_owner;
    
    RETURN NEXT;
    
EXCEPTION
    WHEN OTHERS THEN
        RAISE EXCEPTION 'Client provisioning failed: %', SQLERRM;
END;
$$ LANGUAGE plpgsql;

-- =====================================================================
-- 4. RLS POLICIES: Secure access to users and clients
-- =====================================================================

-- Enable RLS on users table
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- Drop existing policies first (idempotent)
DROP POLICY IF EXISTS "Users can view own record" ON users;
DROP POLICY IF EXISTS "Users can update own record" ON users;

-- Users can only see and update their own records
CREATE POLICY "Users can view own record" ON users
    FOR SELECT USING (auth.uid()::text = id);

CREATE POLICY "Users can update own record" ON users
    FOR UPDATE USING (auth.uid()::text = id);

-- Enable RLS on clients table  
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;

-- Drop existing policies first (idempotent)
DROP POLICY IF EXISTS "Users can view own clients" ON clients;
DROP POLICY IF EXISTS "Owners can update clients" ON clients;
DROP POLICY IF EXISTS "Authenticated users can create clients" ON clients;

-- Users can see clients they own or are members of
CREATE POLICY "Users can view own clients" ON clients
    FOR SELECT USING (
        owner_user_id = auth.uid()::text 
        OR id IN (
            SELECT active_client_id 
            FROM users 
            WHERE id = auth.uid()::text
        )
    );

-- Only owners can update clients
CREATE POLICY "Owners can update clients" ON clients
    FOR UPDATE USING (owner_user_id = auth.uid()::text);

-- Authenticated users can insert new clients (handled by RPC)
CREATE POLICY "Authenticated users can create clients" ON clients
    FOR INSERT WITH CHECK (auth.uid()::text IS NOT NULL);

-- =====================================================================
-- 5. BACKFILL: Sync existing auth.users to public.users
-- =====================================================================

-- Sync all existing auth users to public.users (idempotent)
INSERT INTO users (id, email, full_name, created_at)
SELECT 
    au.id::text,
    COALESCE(au.email, ''),
    COALESCE(au.raw_user_meta_data->>'full_name', au.raw_user_meta_data->>'name', ''),
    COALESCE(au.created_at, NOW())
FROM auth.users au
ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    full_name = COALESCE(EXCLUDED.full_name, users.full_name);