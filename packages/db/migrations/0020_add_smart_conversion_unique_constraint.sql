-- Migration: Add unique constraint on smart_conversion.client_id
-- This constraint is required for the upsert operation to work correctly
-- Ensures only one smart conversion config per client

-- Add unique constraint on client_id
ALTER TABLE smart_conversion 
ADD CONSTRAINT smart_conversion_client_unique UNIQUE (client_id);

-- Add comment for documentation
COMMENT ON CONSTRAINT smart_conversion_client_unique ON smart_conversion 
IS 'Ensures only one smart conversion configuration per client';