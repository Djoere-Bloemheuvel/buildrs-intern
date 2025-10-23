-- =====================================================
-- Smart Conversion Simple Implementation
-- Simplified smart conversion system for n8n automation
-- =====================================================

BEGIN;

-- =====================================================
-- 1. TABLES
-- =====================================================

-- Smart conversion configuration (one per tenant)
CREATE TABLE smart_conversion (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id uuid NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
    is_enabled boolean NOT NULL DEFAULT false,
    daily_lead_quota integer NOT NULL CHECK (daily_lead_quota > 0),
    filters jsonb NOT NULL DEFAULT '{}',
    created_at timestamptz NOT NULL DEFAULT NOW(),
    updated_at timestamptz NOT NULL DEFAULT NOW(),
    
    -- One configuration per client
    CONSTRAINT smart_conversion_client_unique UNIQUE (client_id)
);

-- Daily claims tracking (prevent duplicate picks)
CREATE TABLE smart_conversion_daily_claims (
    client_id uuid NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
    lead_id uuid NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
    claimed_on date NOT NULL DEFAULT CURRENT_DATE,
    created_at timestamptz NOT NULL DEFAULT NOW(),
    
    -- Unique claim per lead per day per client
    CONSTRAINT smart_conversion_daily_claims_unique 
        UNIQUE (client_id, lead_id, claimed_on)
);

-- =====================================================
-- 2. INDEXES
-- =====================================================

-- Performance indexes for smart conversion
CREATE INDEX idx_smart_conversion_client_enabled 
    ON smart_conversion (client_id, is_enabled);

-- Performance indexes for daily claims
CREATE INDEX idx_smart_conversion_claims_client_date 
    ON smart_conversion_daily_claims (client_id, claimed_on);

CREATE INDEX idx_smart_conversion_claims_date 
    ON smart_conversion_daily_claims (claimed_on);

-- =====================================================
-- 3. RLS POLICIES
-- =====================================================

-- Enable RLS on both tables
ALTER TABLE smart_conversion ENABLE ROW LEVEL SECURITY;
ALTER TABLE smart_conversion_daily_claims ENABLE ROW LEVEL SECURITY;

-- Smart conversion policies: access only if user belongs to client
CREATE POLICY smart_conversion_tenant_access ON smart_conversion
    FOR ALL USING (
        client_id IN (
            SELECT uc.client_id 
            FROM user_clients uc 
            WHERE uc.user_id = auth.uid()::text
        )
    );

CREATE POLICY smart_conversion_claims_tenant_access ON smart_conversion_daily_claims
    FOR ALL USING (
        client_id IN (
            SELECT uc.client_id 
            FROM user_clients uc 
            WHERE uc.user_id = auth.uid()::text
        )
    );

-- =====================================================
-- 4. AVAILABLE LEADS VIEW
-- =====================================================

-- Create view for available leads (leads not yet in contacts)
CREATE OR REPLACE VIEW available_leads AS
SELECT 
    l.id as lead_id,
    l.client_id,
    l.company_id,
    l.first_name,
    l.last_name,
    l.email,
    l.job_title,
    l.function_group,
    l.verified,
    l.conversions,
    l.created_at,
    l.updated_at,
    -- Company details
    c.name as company_name,
    c.domain as company_domain,
    c.size as company_size,
    c.industry,
    c.sub_industry,
    c.location
FROM leads l
INNER JOIN companies c ON c.id = l.company_id
WHERE NOT EXISTS (
    -- Exclude leads that already have contacts
    SELECT 1 FROM contacts ct 
    WHERE ct.lead_id = l.id 
    AND ct.client_id = l.client_id
);

-- =====================================================
-- 5. MAIN RPC FUNCTION
-- =====================================================

-- Primary function: pick and claim leads for smart conversion
CREATE OR REPLACE FUNCTION smart_conversion_pick_and_claim(
    p_client_id uuid,
    p_limit integer DEFAULT NULL
) RETURNS TABLE (
    lead_id uuid,
    company_id uuid,
    first_name text,
    last_name text,
    email text,
    job_title text,
    company_name text,
    company_domain text,
    verified boolean,
    conversions integer,
    created_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    config_record RECORD;
    effective_limit integer;
    filter_condition text := '';
    filter_params jsonb;
    lead_record RECORD;
    selected_leads uuid[] := '{}';
BEGIN
    -- Get configuration for this client
    SELECT * INTO config_record
    FROM smart_conversion sc
    WHERE sc.client_id = p_client_id AND sc.is_enabled = true;
    
    -- If no config or disabled, return empty
    IF config_record IS NULL THEN
        RETURN;
    END IF;
    
    -- Determine effective limit
    effective_limit := COALESCE(p_limit, config_record.daily_lead_quota);
    
    -- Extract filter parameters
    filter_params := config_record.filters;
    
    -- Build the main query to select leads
    -- Using a cursor to iterate through available leads
    FOR lead_record IN
        SELECT 
            al.lead_id,
            al.company_id,
            al.first_name,
            al.last_name,
            al.email,
            al.job_title,
            al.company_name,
            al.company_domain,
            al.verified,
            al.conversions,
            al.created_at,
            al.function_group,
            al.company_size,
            al.industry,
            al.sub_industry,
            al.location
        FROM available_leads al
        WHERE al.client_id = p_client_id
        -- Exclude leads claimed today
        AND NOT EXISTS (
            SELECT 1 FROM smart_conversion_daily_claims scd
            WHERE scd.client_id = p_client_id
            AND scd.lead_id = al.lead_id
            AND scd.claimed_on = CURRENT_DATE
        )
        -- Apply filters
        AND (
            -- Function group filter
            filter_params->>'functionGroup' IS NULL 
            OR jsonb_array_length(filter_params->'functionGroup') = 0
            OR LOWER(al.function_group) = ANY(
                SELECT LOWER(jsonb_array_elements_text(filter_params->'functionGroup'))
            )
        )
        AND (
            -- Industry filter
            filter_params->>'industry' IS NULL 
            OR jsonb_array_length(filter_params->'industry') = 0
            OR al.industry = ANY(
                SELECT jsonb_array_elements_text(filter_params->'industry')
            )
        )
        AND (
            -- Sub-industry filter
            filter_params->>'subIndustry' IS NULL 
            OR jsonb_array_length(filter_params->'subIndustry') = 0
            OR al.sub_industry = ANY(
                SELECT jsonb_array_elements_text(filter_params->'subIndustry')
            )
        )
        AND (
            -- Location filter (normalized country names)
            filter_params->>'location' IS NULL 
            OR jsonb_array_length(filter_params->'location') = 0
            OR al.location = ANY(
                SELECT jsonb_array_elements_text(filter_params->'location')
            )
        )
        AND (
            -- Company size filter
            filter_params->'companySize' IS NULL
            OR (
                (filter_params->'companySize'->>'min' IS NULL OR al.company_size >= (filter_params->'companySize'->>'min')::integer)
                AND 
                (filter_params->'companySize'->>'max' IS NULL OR al.company_size <= (filter_params->'companySize'->>'max')::integer)
            )
        )
        -- Priority sorting: fewest conversions → verified → newest
        ORDER BY 
            al.conversions ASC NULLS FIRST,
            al.verified DESC NULLS LAST,
            al.created_at DESC
        LIMIT effective_limit
    LOOP
        -- Collect selected lead IDs
        selected_leads := selected_leads || lead_record.lead_id;
        
        -- Return the lead data
        RETURN QUERY SELECT 
            lead_record.lead_id,
            lead_record.company_id,
            lead_record.first_name,
            lead_record.last_name,
            lead_record.email,
            lead_record.job_title,
            lead_record.company_name,
            lead_record.company_domain,
            lead_record.verified,
            lead_record.conversions,
            lead_record.created_at;
    END LOOP;
    
    -- Atomically claim all selected leads for today
    -- Using INSERT ... ON CONFLICT to ensure idempotency
    INSERT INTO smart_conversion_daily_claims (client_id, lead_id, claimed_on)
    SELECT p_client_id, lead_id, CURRENT_DATE
    FROM unnest(selected_leads) AS lead_id
    ON CONFLICT (client_id, lead_id, claimed_on) DO NOTHING;
    
END;
$$;

-- =====================================================
-- 6. SUPPORT RPC FUNCTIONS
-- =====================================================

-- Upsert configuration for a client
CREATE OR REPLACE FUNCTION smart_conversion_upsert_config(
    p_client_id uuid,
    p_is_enabled boolean,
    p_daily_lead_quota integer,
    p_filters jsonb
) RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    -- Validate parameters
    IF p_daily_lead_quota <= 0 THEN
        RAISE EXCEPTION 'daily_lead_quota must be greater than 0';
    END IF;
    
    IF p_filters IS NULL THEN
        p_filters := '{}'::jsonb;
    END IF;
    
    -- Upsert configuration
    INSERT INTO smart_conversion (client_id, is_enabled, daily_lead_quota, filters, updated_at)
    VALUES (p_client_id, p_is_enabled, p_daily_lead_quota, p_filters, NOW())
    ON CONFLICT (client_id) 
    DO UPDATE SET
        is_enabled = EXCLUDED.is_enabled,
        daily_lead_quota = EXCLUDED.daily_lead_quota,
        filters = EXCLUDED.filters,
        updated_at = NOW();
END;
$$;

-- Get stats for today's claims
CREATE OR REPLACE FUNCTION smart_conversion_stats_today(
    p_client_id uuid
) RETURNS TABLE (
    claimed_count bigint,
    daily_quota integer,
    remaining integer,
    is_enabled boolean
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    config_record RECORD;
    today_claims bigint;
BEGIN
    -- Get configuration
    SELECT sc.daily_lead_quota, sc.is_enabled
    INTO config_record
    FROM smart_conversion sc
    WHERE sc.client_id = p_client_id;
    
    -- Count today's claims
    SELECT COUNT(*)
    INTO today_claims
    FROM smart_conversion_daily_claims scd
    WHERE scd.client_id = p_client_id
    AND scd.claimed_on = CURRENT_DATE;
    
    -- Return stats
    RETURN QUERY SELECT
        today_claims,
        COALESCE(config_record.daily_lead_quota, 0),
        GREATEST(0, COALESCE(config_record.daily_lead_quota, 0) - today_claims::integer),
        COALESCE(config_record.is_enabled, false);
END;
$$;

-- =====================================================
-- 7. PERMISSIONS
-- =====================================================

-- Grant execute permissions to authenticated users
GRANT EXECUTE ON FUNCTION smart_conversion_pick_and_claim(uuid, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION smart_conversion_upsert_config(uuid, boolean, integer, jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION smart_conversion_stats_today(uuid) TO authenticated;

-- Grant execute permissions to service role (for n8n)
GRANT EXECUTE ON FUNCTION smart_conversion_pick_and_claim(uuid, integer) TO service_role;
GRANT EXECUTE ON FUNCTION smart_conversion_upsert_config(uuid, boolean, integer, jsonb) TO service_role;
GRANT EXECUTE ON FUNCTION smart_conversion_stats_today(uuid) TO service_role;

-- Grant SELECT on available_leads view
GRANT SELECT ON available_leads TO authenticated;
GRANT SELECT ON available_leads TO service_role;

-- =====================================================
-- 8. VALIDATION
-- =====================================================

-- Verify tables were created
DO $$
BEGIN
    -- Check smart_conversion table
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_name = 'smart_conversion' AND table_schema = 'public'
    ) THEN
        RAISE EXCEPTION 'smart_conversion table was not created';
    END IF;
    
    -- Check smart_conversion_daily_claims table  
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_name = 'smart_conversion_daily_claims' AND table_schema = 'public'
    ) THEN
        RAISE EXCEPTION 'smart_conversion_daily_claims table was not created';
    END IF;
    
    -- Check available_leads view
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.views 
        WHERE table_name = 'available_leads' AND table_schema = 'public'
    ) THEN
        RAISE EXCEPTION 'available_leads view was not created';
    END IF;
    
    -- Check main RPC function
    IF NOT EXISTS (
        SELECT 1 FROM pg_proc 
        WHERE proname = 'smart_conversion_pick_and_claim'
    ) THEN
        RAISE EXCEPTION 'smart_conversion_pick_and_claim function was not created';
    END IF;
    
    RAISE NOTICE 'Smart conversion simple implementation completed successfully';
END $$;

COMMIT;