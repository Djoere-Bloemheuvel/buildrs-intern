-- Migration: Remove client_id from companies table
-- Description: Revert client_id addition - companies are universal data, not tenant-specific

-- =====================================================================
-- REMOVE CLIENT_ID FROM COMPANIES TABLE
-- =====================================================================

-- Drop the foreign key constraint first
ALTER TABLE companies 
DROP CONSTRAINT IF EXISTS companies_client_id_clients_id_fk;

-- Drop the index
DROP INDEX IF EXISTS idx_companies_client_id;

-- Remove the client_id column
ALTER TABLE companies 
DROP COLUMN IF EXISTS client_id;

-- Add helpful comment
COMMENT ON TABLE companies IS 'Companies table contains universal company data shared across all tenants';