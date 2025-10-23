-- =====================================================================
-- MIGRATION 0011: READY-CONTACTS DEFAULTS AND ENFORCEMENT
-- =====================================================================
-- Implements ready-contacts logic for campaign timing (21-day minimum)
-- =====================================================================

-- 1. Add default value to next_campaign_due
DO $$
BEGIN
    -- Set default for future inserts
    ALTER TABLE contacts 
    ALTER COLUMN next_campaign_due SET DEFAULT NOW();
END $$;

-- 2. Create check constraint for campaign timing logic
DO $$
BEGIN
    -- Drop constraint if it exists
    IF EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE table_name = 'contacts' AND constraint_name = 'contacts_campaign_timing_check'
    ) THEN
        ALTER TABLE contacts DROP CONSTRAINT contacts_campaign_timing_check;
    END IF;
    
    -- Create new constraint: next_campaign_due must be at least 21 days after last_contact_at
    ALTER TABLE contacts ADD CONSTRAINT contacts_campaign_timing_check
    CHECK (
        (last_contact_at IS NULL) OR 
        (next_campaign_due IS NULL) OR 
        (next_campaign_due >= last_contact_at + INTERVAL '21 days')
    );
END $$;

-- 3. Create trigger function for ready-contacts logic
CREATE OR REPLACE FUNCTION contacts_enforce_campaign_timing()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    min_next_due timestamptz;
BEGIN
    -- Calculate minimum allowed next_campaign_due
    IF NEW.last_contact_at IS NOT NULL THEN
        min_next_due := NEW.last_contact_at + INTERVAL '21 days';
    ELSE
        min_next_due := NOW();
    END IF;
    
    -- Set next_campaign_due if NULL
    IF NEW.next_campaign_due IS NULL THEN
        NEW.next_campaign_due := min_next_due;
    -- Enforce minimum if set too early
    ELSIF NEW.next_campaign_due < min_next_due THEN
        NEW.next_campaign_due := min_next_due;
    END IF;
    
    RETURN NEW;
END;
$$;

-- Drop and recreate trigger
DROP TRIGGER IF EXISTS contacts_enforce_campaign_timing_trigger ON contacts;
CREATE TRIGGER contacts_enforce_campaign_timing_trigger
    BEFORE INSERT OR UPDATE ON contacts
    FOR EACH ROW
    EXECUTE FUNCTION contacts_enforce_campaign_timing();

-- 4. Create indexes for campaign planning queries
CREATE INDEX IF NOT EXISTS idx_contacts_client_next_campaign_due 
ON contacts (client_id, next_campaign_due) 
WHERE next_campaign_due IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_contacts_ready_campaigns
ON contacts (client_id, next_campaign_due, last_contact_at, created_at)
WHERE next_campaign_due IS NOT NULL;

-- 5. Create RPC function to get ready contacts
CREATE OR REPLACE FUNCTION get_ready_contacts(
    p_client_id uuid,
    p_page integer DEFAULT 1,
    p_page_size integer DEFAULT 25
)
RETURNS TABLE(
    contact_id uuid,
    company_id uuid,
    first_name text,
    last_name text,
    email text,
    phone text,
    job_title text,
    function_group text,
    status text,
    last_contact_at timestamptz,
    next_campaign_due timestamptz,
    created_at timestamptz,
    company_name text,
    company_domain text,
    company_location text
)
LANGUAGE sql
STABLE
SECURITY INVOKER
AS $$
    SELECT 
        c.id as contact_id,
        c.company_id,
        c.first_name,
        c.last_name,
        c.email,
        c.phone,
        c.job_title,
        c.function_group,
        c.status,
        c.last_contact_at,
        c.next_campaign_due,
        c.created_at,
        comp.name as company_name,
        comp.domain as company_domain,
        comp.location as company_location
    FROM contacts c
    JOIN companies comp ON comp.id = c.company_id
    WHERE c.client_id = p_client_id
    AND (
        -- Ready criteria: next_campaign_due <= now
        c.next_campaign_due <= NOW()
    )
    AND (
        -- And: no recent contact (21+ days ago or never)
        c.last_contact_at IS NULL 
        OR c.last_contact_at <= NOW() - INTERVAL '21 days'
    )
    ORDER BY 
        c.next_campaign_due ASC NULLS FIRST,
        c.last_contact_at ASC NULLS LAST,
        c.created_at ASC
    OFFSET GREATEST((p_page - 1), 0) * p_page_size
    LIMIT p_page_size;
$$;

-- 6. Create count function for ready contacts
CREATE OR REPLACE FUNCTION count_ready_contacts(
    p_client_id uuid
)
RETURNS TABLE(total bigint)
LANGUAGE sql
STABLE
SECURITY INVOKER
AS $$
    SELECT COUNT(*)::bigint as total
    FROM contacts c
    WHERE c.client_id = p_client_id
    AND (
        c.next_campaign_due <= NOW()
    )
    AND (
        c.last_contact_at IS NULL 
        OR c.last_contact_at <= NOW() - INTERVAL '21 days'
    );
$$;

-- 7. Backfill existing contacts data
DO $$
DECLARE
    rec RECORD;
    new_next_due timestamptz;
    update_count integer := 0;
BEGIN
    FOR rec IN SELECT id, last_contact_at, next_campaign_due FROM contacts LOOP
        new_next_due := NULL;
        
        -- Calculate appropriate next_campaign_due
        IF rec.last_contact_at IS NOT NULL THEN
            -- If had contact, minimum is 21 days later
            new_next_due := rec.last_contact_at + INTERVAL '21 days';
        ELSE
            -- Never contacted, available now
            new_next_due := NOW();
        END IF;
        
        -- Update if NULL or if current value violates timing constraint
        IF rec.next_campaign_due IS NULL OR 
           (rec.last_contact_at IS NOT NULL AND rec.next_campaign_due < rec.last_contact_at + INTERVAL '21 days') THEN
            
            UPDATE contacts 
            SET next_campaign_due = new_next_due
            WHERE id = rec.id;
            
            update_count := update_count + 1;
        END IF;
    END LOOP;
    
    RAISE NOTICE 'Updated % contacts records with campaign timing defaults', update_count;
END $$;

-- Verification
DO $$
BEGIN
    -- Verify functions exist
    IF NOT EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'get_ready_contacts') THEN
        RAISE EXCEPTION 'get_ready_contacts function was not created';
    END IF;
    
    RAISE NOTICE 'Migration 0011 completed: Ready-contacts logic implemented';
END $$;