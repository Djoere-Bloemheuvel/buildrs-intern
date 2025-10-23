-- Manual cleanup van profiles en userClients tabellen
-- Voer dit uit in Supabase SQL editor

-- Drop profiles table
DROP TABLE IF EXISTS profiles CASCADE;

-- Drop user_clients table  
DROP TABLE IF EXISTS user_clients CASCADE;

-- Add activeClientId to users table
ALTER TABLE users ADD COLUMN IF NOT EXISTS active_client_id UUID;
ALTER TABLE users ADD CONSTRAINT IF NOT EXISTS users_active_client_id_clients_id_fk 
  FOREIGN KEY (active_client_id) REFERENCES clients(id);

-- Add domain to clients table
ALTER TABLE clients ADD COLUMN IF NOT EXISTS domain TEXT;
ALTER TABLE clients ADD CONSTRAINT IF NOT EXISTS clients_domain_unique UNIQUE(domain);