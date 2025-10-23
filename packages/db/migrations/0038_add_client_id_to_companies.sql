-- Migration: Add client_id to companies table
-- Description: Adds client_id foreign key to companies table for multi-tenant support

-- =====================================================================
-- ADD CLIENT_ID COLUMN TO COMPANIES TABLE
-- =====================================================================

-- Add client_id column to companies table
ALTER TABLE companies 
ADD COLUMN client_id uuid;

-- Add foreign key constraint to clients table
ALTER TABLE companies 
ADD CONSTRAINT companies_client_id_clients_id_fk 
FOREIGN KEY (client_id) REFERENCES clients(id);

-- Add index for performance
CREATE INDEX idx_companies_client_id ON companies(client_id);

-- Add helpful comment
COMMENT ON COLUMN companies.client_id IS 'Foreign key to clients table for multi-tenant support';

-- =====================================================================
-- POPULATE EXISTING COMPANIES WITH CLIENT_ID
-- =====================================================================
-- Note: Existing companies need to be associated with a client
-- This will be handled manually after the migration