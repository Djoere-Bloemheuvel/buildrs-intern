-- =====================================================
-- COMPLETE RESET AND RECREATION WITH CORRECT TYPES
-- =====================================================

-- Drop all RLS policies first
DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;  
DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;
DROP POLICY IF EXISTS "Users can view own memberships" ON user_clients;
DROP POLICY IF EXISTS "Users can view clients via membership" ON clients;
DROP POLICY IF EXISTS "Users can update clients via membership" ON clients;
DROP POLICY IF EXISTS "Users can create new clients" ON clients;
DROP POLICY IF EXISTS "Users can create memberships for owned clients" ON user_clients;

-- Drop all existing policies on all tables
DO $$ 
DECLARE
    r RECORD;
BEGIN
    FOR r IN (SELECT schemaname, tablename FROM pg_tables WHERE schemaname = 'public') 
    LOOP
        EXECUTE 'DROP POLICY IF EXISTS "Users can view ' || r.tablename || ' via client membership" ON ' || r.tablename;
        EXECUTE 'DROP POLICY IF EXISTS "Users can insert ' || r.tablename || ' via client membership" ON ' || r.tablename;
        EXECUTE 'DROP POLICY IF EXISTS "Users can update ' || r.tablename || ' via client membership" ON ' || r.tablename;
        EXECUTE 'DROP POLICY IF EXISTS "Users can delete ' || r.tablename || ' via client membership" ON ' || r.tablename;
    END LOOP;
END $$;

-- Disable RLS temporarily
ALTER TABLE profiles DISABLE ROW LEVEL SECURITY;
ALTER TABLE user_clients DISABLE ROW LEVEL SECURITY;

-- Drop and recreate profiles table with correct types
DROP TABLE IF EXISTS profiles CASCADE;
CREATE TABLE profiles (
    user_id text PRIMARY KEY,
    full_name text,
    active_client_id uuid REFERENCES clients(id),
    created_at timestamp with time zone DEFAULT now() NOT NULL
);

-- Drop and recreate user_clients table with correct types  
DROP TABLE IF EXISTS user_clients CASCADE;
CREATE TABLE user_clients (
    user_id text NOT NULL,
    client_id uuid NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
    role text DEFAULT 'member' NOT NULL CHECK (role IN ('owner', 'admin', 'member')),
    is_default boolean DEFAULT false NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    PRIMARY KEY (user_id, client_id)
);

-- Create indexes
CREATE INDEX user_clients_client_id_idx ON user_clients (client_id);
CREATE INDEX user_clients_user_default_idx ON user_clients (user_id, is_default);
CREATE INDEX profiles_active_client_idx ON profiles (active_client_id);

-- Re-enable RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_clients ENABLE ROW LEVEL SECURITY;

-- Create correct policies using auth.uid()
CREATE POLICY "Users can view own profile" ON profiles
    FOR SELECT USING (user_id = auth.uid()::text);

CREATE POLICY "Users can update own profile" ON profiles
    FOR UPDATE USING (user_id = auth.uid()::text);

CREATE POLICY "Users can insert own profile" ON profiles
    FOR INSERT WITH CHECK (user_id = auth.uid()::text);

CREATE POLICY "Users can view own memberships" ON user_clients
    FOR SELECT USING (user_id = auth.uid()::text);

CREATE POLICY "Users can create memberships" ON user_clients
    FOR INSERT WITH CHECK (user_id = auth.uid()::text);

-- Clients policies
CREATE POLICY "Users can view clients via membership" ON clients
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM user_clients uc 
            WHERE uc.user_id = auth.uid()::text 
            AND uc.client_id = clients.id
        )
    );

CREATE POLICY "Users can create new clients" ON clients
    FOR INSERT WITH CHECK (owner_user_id = auth.uid()::text);

CREATE POLICY "Users can update clients via membership" ON clients
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM user_clients uc 
            WHERE uc.user_id = auth.uid()::text 
            AND uc.client_id = clients.id
            AND uc.role IN ('owner', 'admin')
        )
    );

-- Recreate bootstrap function with correct types
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (user_id, full_name, created_at)
    VALUES (
        NEW.id::text,
        COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
        NOW()
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================  
-- BASIC POLICIES SETUP COMPLETE
-- =====================================================