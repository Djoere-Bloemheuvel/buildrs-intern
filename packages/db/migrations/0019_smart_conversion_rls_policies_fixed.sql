-- Migration: Smart Conversion RLS Policies (Fixed UUID casting)
-- Enables row-level security for smart_conversion tables
-- Ensures users can only access their own data and n8n can insert claims

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can manage their own smart conversion config" ON smart_conversion;
DROP POLICY IF EXISTS "Users can view their own smart conversion claims" ON smart_conversion_daily_claims;
DROP POLICY IF EXISTS "Service role can insert smart conversion claims" ON smart_conversion_daily_claims;
DROP POLICY IF EXISTS "Service role can select smart conversion claims" ON smart_conversion_daily_claims;

-- Enable RLS on smart_conversion table
ALTER TABLE smart_conversion ENABLE ROW LEVEL SECURITY;

-- Policy for authenticated users to manage their own smart conversion configs
CREATE POLICY "Users can manage their own smart conversion config" 
ON smart_conversion
FOR ALL 
TO authenticated
USING (
  client_id = (
    SELECT active_client_id 
    FROM users 
    WHERE id = auth.uid()::uuid
  )
)
WITH CHECK (
  client_id = (
    SELECT active_client_id 
    FROM users 
    WHERE id = auth.uid()::uuid
  )
);

-- Grant necessary permissions to authenticated users
GRANT ALL ON smart_conversion TO authenticated;

-- Enable RLS on smart_conversion_daily_claims table
ALTER TABLE smart_conversion_daily_claims ENABLE ROW LEVEL SECURITY;

-- Policy for authenticated users to view their own claims
CREATE POLICY "Users can view their own smart conversion claims" 
ON smart_conversion_daily_claims
FOR SELECT 
TO authenticated
USING (
  client_id = (
    SELECT active_client_id 
    FROM users 
    WHERE id = auth.uid()::uuid
  )
);

-- Policy for service role (n8n) to insert claims
CREATE POLICY "Service role can insert smart conversion claims" 
ON smart_conversion_daily_claims
FOR INSERT 
TO service_role
WITH CHECK (true);

-- Policy for service role to select (needed for n8n workflow)
CREATE POLICY "Service role can select smart conversion claims" 
ON smart_conversion_daily_claims
FOR SELECT 
TO service_role
USING (true);

-- Grant necessary permissions
GRANT SELECT, INSERT ON smart_conversion_daily_claims TO authenticated;
GRANT ALL ON smart_conversion_daily_claims TO service_role;