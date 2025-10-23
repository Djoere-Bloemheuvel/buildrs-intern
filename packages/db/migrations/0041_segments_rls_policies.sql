-- Migration: Segments RLS Policies
-- Enables row-level security for segments table
-- Ensures users can only access their own segments based on active_client_id

-- Enable RLS on segments table
ALTER TABLE segments ENABLE ROW LEVEL SECURITY;

-- Policy for authenticated users to manage their own segments
CREATE POLICY "Users can manage their own segments" 
ON segments
FOR ALL 
TO authenticated
USING (
  client_id::text = (
    SELECT active_client_id 
    FROM users 
    WHERE id = auth.uid()
  )
)
WITH CHECK (
  client_id::text = (
    SELECT active_client_id 
    FROM users 
    WHERE id = auth.uid()
  )
);

-- Grant necessary permissions to authenticated users
GRANT ALL ON segments TO authenticated;

-- Documentation:
-- Policy "Users can manage their own segments" allows authenticated users to CRUD their own segments based on active_client_id
-- This ensures multi-tenant isolation and prevents cross-client data access
-- Users can INSERT, SELECT, UPDATE, and DELETE segments only for their active client