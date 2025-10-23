-- =====================================================
-- FIX RLS POLICIES AND TABLE TYPES
-- =====================================================

-- First, drop the existing policies that are causing issues
DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;

DROP POLICY IF EXISTS "Users can view own memberships" ON user_clients;

-- Fix the profiles table to use text (matching auth.uid())
ALTER TABLE profiles ALTER COLUMN user_id TYPE text;

-- Fix the user_clients table to use text for user_id
ALTER TABLE user_clients ALTER COLUMN user_id TYPE text;

-- Recreate profiles policies with correct auth.uid()
CREATE POLICY "Users can view own profile" ON profiles
    FOR SELECT USING (user_id = auth.uid()::text);

CREATE POLICY "Users can update own profile" ON profiles
    FOR UPDATE USING (user_id = auth.uid()::text);

CREATE POLICY "Users can insert own profile" ON profiles
    FOR INSERT WITH CHECK (user_id = auth.uid()::text);

-- Recreate user_clients policies with correct auth.uid()
CREATE POLICY "Users can view own memberships" ON user_clients
    FOR SELECT USING (user_id = auth.uid()::text);

-- Allow users to create clients (they become owner)
CREATE POLICY "Users can create new clients" ON clients
    FOR INSERT WITH CHECK (owner_user_id = auth.uid()::text);

-- Allow users to create user_clients memberships for clients they own
CREATE POLICY "Users can create memberships for owned clients" ON user_clients
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM clients c 
            WHERE c.id = user_clients.client_id 
            AND c.owner_user_id = auth.uid()::text
        )
        OR user_id = auth.uid()::text
    );

-- Fix the bootstrap trigger function
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    -- Insert profile for new user with name from metadata
    INSERT INTO public.profiles (user_id, full_name, created_at)
    VALUES (
        NEW.id::text,
        COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
        NOW()
    );
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Update all existing policies to use auth.uid()::text instead of auth.uid()
-- This ensures compatibility with our text-based user IDs

-- Clients policies
DROP POLICY IF EXISTS "Users can view clients via membership" ON clients;
CREATE POLICY "Users can view clients via membership" ON clients
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM user_clients uc 
            WHERE uc.user_id = auth.uid()::text 
            AND uc.client_id = clients.id
        )
    );

DROP POLICY IF EXISTS "Users can update clients via membership" ON clients;
CREATE POLICY "Users can update clients via membership" ON clients
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM user_clients uc 
            WHERE uc.user_id = auth.uid()::text 
            AND uc.client_id = clients.id
            AND uc.role IN ('owner', 'admin')
        )
    );

-- Update all domain table policies to use auth.uid()::text
-- Pipelines
DROP POLICY IF EXISTS "Users can view pipelines via client membership" ON pipelines;
CREATE POLICY "Users can view pipelines via client membership" ON pipelines
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM user_clients uc 
            WHERE uc.user_id = auth.uid()::text 
            AND uc.client_id = pipelines.client_id
        )
    );

DROP POLICY IF EXISTS "Users can insert pipelines via client membership" ON pipelines;
CREATE POLICY "Users can insert pipelines via client membership" ON pipelines
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM user_clients uc 
            WHERE uc.user_id = auth.uid()::text 
            AND uc.client_id = pipelines.client_id
        )
    );

DROP POLICY IF EXISTS "Users can update pipelines via client membership" ON pipelines;
CREATE POLICY "Users can update pipelines via client membership" ON pipelines
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM user_clients uc 
            WHERE uc.user_id = auth.uid()::text 
            AND uc.client_id = pipelines.client_id
        )
    );

DROP POLICY IF EXISTS "Users can delete pipelines via client membership" ON pipelines;
CREATE POLICY "Users can delete pipelines via client membership" ON pipelines
    FOR DELETE USING (
        EXISTS (
            SELECT 1 FROM user_clients uc 
            WHERE uc.user_id = auth.uid()::text 
            AND uc.client_id = pipelines.client_id
            AND uc.role IN ('owner', 'admin')
        )
    );

-- Pipeline stages
DROP POLICY IF EXISTS "Users can view pipeline stages via client membership" ON pipeline_stages;
CREATE POLICY "Users can view pipeline stages via client membership" ON pipeline_stages
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM pipelines p 
            JOIN user_clients uc ON uc.client_id = p.client_id
            WHERE uc.user_id = auth.uid()::text 
            AND p.id = pipeline_stages.pipeline_id
        )
    );

DROP POLICY IF EXISTS "Users can insert pipeline stages via client membership" ON pipeline_stages;
CREATE POLICY "Users can insert pipeline stages via client membership" ON pipeline_stages
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM pipelines p 
            JOIN user_clients uc ON uc.client_id = p.client_id
            WHERE uc.user_id = auth.uid()::text 
            AND p.id = pipeline_stages.pipeline_id
        )
    );

-- Companies
DROP POLICY IF EXISTS "Users can view companies via client membership" ON companies;
CREATE POLICY "Users can view companies via client membership" ON companies
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM user_clients uc 
            WHERE uc.user_id = auth.uid()::text 
            AND uc.client_id = companies.client_id
        )
    );

DROP POLICY IF EXISTS "Users can insert companies via client membership" ON companies;
CREATE POLICY "Users can insert companies via client membership" ON companies
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM user_clients uc 
            WHERE uc.user_id = auth.uid()::text 
            AND uc.client_id = companies.client_id
        )
    );

-- =====================================================
-- SETUP COMPLETE - RLS POLICIES FIXED!
-- =====================================================