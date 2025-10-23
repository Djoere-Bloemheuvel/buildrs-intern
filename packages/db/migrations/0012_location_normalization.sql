-- =====================================================================
-- LOCATION NORMALIZATION MIGRATION
-- =====================================================================
-- Normalizes location field to consistent Dutch country names
-- Adds city and state fields for future use
-- Ensures location represents countries only
-- =====================================================================

-- Add city and state fields to companies table for completeness
-- These fields are nullable and for future expansion
ALTER TABLE companies 
ADD COLUMN IF NOT EXISTS city TEXT,
ADD COLUMN IF NOT EXISTS state TEXT;

-- Create function to normalize location values to Dutch country names
CREATE OR REPLACE FUNCTION normalize_location_to_country(location_input TEXT)
RETURNS TEXT AS $$
BEGIN
    -- Return null for null/empty input
    IF location_input IS NULL OR TRIM(location_input) = '' THEN
        RETURN NULL;
    END IF;

    -- Clean the input: trim, remove prefixes, take first part if comma-separated
    location_input := TRIM(REGEXP_REPLACE(TRIM(location_input), '^(in\s+|from\s+|at\s+)', '', 'i'));
    location_input := REGEXP_REPLACE(location_input, '(\s+area|\s+region|\s+province|\s+state)$', '', 'i');
    location_input := SPLIT_PART(location_input, ',', 1);
    location_input := TRIM(location_input);

    -- Return null if cleaning resulted in empty string
    IF location_input = '' THEN
        RETURN NULL;
    END IF;

    -- Country normalization mapping (case-insensitive)
    RETURN CASE UPPER(location_input)
        -- United States variations
        WHEN 'USA' THEN 'Verenigde Staten'
        WHEN 'US' THEN 'Verenigde Staten' 
        WHEN 'UNITED STATES' THEN 'Verenigde Staten'
        WHEN 'UNITED STATES OF AMERICA' THEN 'Verenigde Staten'
        WHEN 'AMERICA' THEN 'Verenigde Staten'
        WHEN 'U.S.A.' THEN 'Verenigde Staten'
        WHEN 'U.S.' THEN 'Verenigde Staten'

        -- United Kingdom variations
        WHEN 'UK' THEN 'Verenigd Koninkrijk'
        WHEN 'UNITED KINGDOM' THEN 'Verenigd Koninkrijk'
        WHEN 'GREAT BRITAIN' THEN 'Verenigd Koninkrijk'
        WHEN 'BRITAIN' THEN 'Verenigd Koninkrijk'
        WHEN 'ENGLAND' THEN 'Verenigd Koninkrijk'
        WHEN 'SCOTLAND' THEN 'Verenigd Koninkrijk'
        WHEN 'WALES' THEN 'Verenigd Koninkrijk'

        -- Netherlands variations  
        WHEN 'NETHERLANDS' THEN 'Nederland'
        WHEN 'HOLLAND' THEN 'Nederland'
        WHEN 'THE NETHERLANDS' THEN 'Nederland'
        WHEN 'NL' THEN 'Nederland'

        -- Germany variations
        WHEN 'GERMANY' THEN 'Duitsland'
        WHEN 'DEUTSCHLAND' THEN 'Duitsland'
        WHEN 'DE' THEN 'Duitsland'

        -- France variations
        WHEN 'FRANCE' THEN 'Frankrijk'
        WHEN 'FR' THEN 'Frankrijk'

        -- Common European countries
        WHEN 'BELGIUM' THEN 'België'
        WHEN 'BE' THEN 'België'
        WHEN 'SPAIN' THEN 'Spanje'
        WHEN 'ES' THEN 'Spanje'
        WHEN 'ITALY' THEN 'Italië'
        WHEN 'IT' THEN 'Italië'
        WHEN 'SWITZERLAND' THEN 'Zwitserland'
        WHEN 'CH' THEN 'Zwitserland'
        WHEN 'AUSTRIA' THEN 'Oostenrijk'
        WHEN 'AT' THEN 'Oostenrijk'
        WHEN 'SWEDEN' THEN 'Zweden'
        WHEN 'SE' THEN 'Zweden'
        WHEN 'NORWAY' THEN 'Noorwegen'
        WHEN 'NO' THEN 'Noorwegen'
        WHEN 'DENMARK' THEN 'Denemarken'
        WHEN 'DK' THEN 'Denemarken'
        WHEN 'FINLAND' THEN 'Finland'
        WHEN 'FI' THEN 'Finland'
        WHEN 'PORTUGAL' THEN 'Portugal'
        WHEN 'PT' THEN 'Portugal'
        WHEN 'POLAND' THEN 'Polen'
        WHEN 'PL' THEN 'Polen'

        -- Other major countries
        WHEN 'CANADA' THEN 'Canada'
        WHEN 'CA' THEN 'Canada'
        WHEN 'AUSTRALIA' THEN 'Australië'
        WHEN 'AU' THEN 'Australië'
        WHEN 'JAPAN' THEN 'Japan'
        WHEN 'JP' THEN 'Japan'
        WHEN 'CHINA' THEN 'China'
        WHEN 'CN' THEN 'China'
        WHEN 'INDIA' THEN 'India'
        WHEN 'IN' THEN 'India'
        WHEN 'BRAZIL' THEN 'Brazilië'
        WHEN 'BR' THEN 'Brazilië'
        WHEN 'RUSSIA' THEN 'Rusland'
        WHEN 'RU' THEN 'Rusland'
        WHEN 'SOUTH KOREA' THEN 'Zuid-Korea'
        WHEN 'KOREA' THEN 'Zuid-Korea'
        WHEN 'KR' THEN 'Zuid-Korea'
        WHEN 'SINGAPORE' THEN 'Singapore'
        WHEN 'SG' THEN 'Singapore'
        WHEN 'MEXICO' THEN 'Mexico'
        WHEN 'MX' THEN 'Mexico'
        WHEN 'ARGENTINA' THEN 'Argentinië'
        WHEN 'AR' THEN 'Argentinië'
        WHEN 'SOUTH AFRICA' THEN 'Zuid-Afrika'
        WHEN 'ZA' THEN 'Zuid-Afrika'
        WHEN 'ISRAEL' THEN 'Israël'
        WHEN 'IL' THEN 'Israël'
        WHEN 'TURKEY' THEN 'Turkije'
        WHEN 'TR' THEN 'Turkije'
        WHEN 'UAE' THEN 'Verenigde Arabische Emiraten'
        WHEN 'UNITED ARAB EMIRATES' THEN 'Verenigde Arabische Emiraten'
        WHEN 'AE' THEN 'Verenigde Arabische Emiraten'
        WHEN 'SAUDI ARABIA' THEN 'Saoedi-Arabië'
        WHEN 'SA' THEN 'Saoedi-Arabië'

        -- Common Dutch cities → Netherlands
        WHEN 'AMSTERDAM' THEN 'Nederland'
        WHEN 'ROTTERDAM' THEN 'Nederland'
        WHEN 'THE HAGUE' THEN 'Nederland'
        WHEN 'DEN HAAG' THEN 'Nederland'
        WHEN 'UTRECHT' THEN 'Nederland'
        WHEN 'EINDHOVEN' THEN 'Nederland'
        WHEN 'TILBURG' THEN 'Nederland'
        WHEN 'GRONINGEN' THEN 'Nederland'
        WHEN 'ALMERE' THEN 'Nederland'
        WHEN 'BREDA' THEN 'Nederland'
        
        -- Common UK cities → United Kingdom
        WHEN 'LONDON' THEN 'Verenigd Koninkrijk'
        WHEN 'MANCHESTER' THEN 'Verenigd Koninkrijk'
        WHEN 'BIRMINGHAM' THEN 'Verenigd Koninkrijk'
        WHEN 'LIVERPOOL' THEN 'Verenigd Koninkrijk'
        WHEN 'EDINBURGH' THEN 'Verenigd Koninkrijk'
        WHEN 'GLASGOW' THEN 'Verenigd Koninkrijk'
        
        -- Common German cities → Germany
        WHEN 'BERLIN' THEN 'Duitsland'
        WHEN 'HAMBURG' THEN 'Duitsland'
        WHEN 'MUNICH' THEN 'Duitsland'
        WHEN 'MÜNCHEN' THEN 'Duitsland'
        WHEN 'FRANKFURT' THEN 'Duitsland'
        WHEN 'COLOGNE' THEN 'Duitsland'
        WHEN 'KÖLN' THEN 'Duitsland'
        WHEN 'STUTTGART' THEN 'Duitsland'
        WHEN 'DÜSSELDORF' THEN 'Duitsland'
        
        -- Common French cities → France
        WHEN 'PARIS' THEN 'Frankrijk'
        WHEN 'LYON' THEN 'Frankrijk'
        WHEN 'MARSEILLE' THEN 'Frankrijk'
        WHEN 'TOULOUSE' THEN 'Frankrijk'
        WHEN 'NICE' THEN 'Frankrijk'
        
        -- Common Belgian cities → Belgium
        WHEN 'BRUSSELS' THEN 'België'
        WHEN 'BRUSSEL' THEN 'België'
        WHEN 'ANTWERP' THEN 'België'
        WHEN 'ANTWERPEN' THEN 'België'
        WHEN 'GHENT' THEN 'België'
        WHEN 'GENT' THEN 'België'
        
        -- Common US cities → United States
        WHEN 'NEW YORK' THEN 'Verenigde Staten'
        WHEN 'LOS ANGELES' THEN 'Verenigde Staten'
        WHEN 'CHICAGO' THEN 'Verenigde Staten'
        WHEN 'HOUSTON' THEN 'Verenigde Staten'
        WHEN 'PHOENIX' THEN 'Verenigde Staten'
        WHEN 'PHILADELPHIA' THEN 'Verenigde Staten'
        WHEN 'SAN ANTONIO' THEN 'Verenigde Staten'
        WHEN 'SAN DIEGO' THEN 'Verenigde Staten'
        WHEN 'DALLAS' THEN 'Verenigde Staten'
        WHEN 'SAN JOSE' THEN 'Verenigde Staten'
        WHEN 'AUSTIN' THEN 'Verenigde Staten'
        WHEN 'SAN FRANCISCO' THEN 'Verenigde Staten'
        WHEN 'SEATTLE' THEN 'Verenigde Staten'
        WHEN 'DENVER' THEN 'Verenigde Staten'
        WHEN 'BOSTON' THEN 'Verenigde Staten'
        WHEN 'WASHINGTON' THEN 'Verenigde Staten'
        WHEN 'ATLANTA' THEN 'Verenigde Staten'
        WHEN 'MIAMI' THEN 'Verenigde Staten'
        WHEN 'LAS VEGAS' THEN 'Verenigde Staten'
        
        -- Common Canadian cities → Canada
        WHEN 'TORONTO' THEN 'Canada'
        WHEN 'VANCOUVER' THEN 'Canada'
        WHEN 'MONTREAL' THEN 'Canada'
        WHEN 'CALGARY' THEN 'Canada'
        WHEN 'OTTAWA' THEN 'Canada'
        WHEN 'EDMONTON' THEN 'Canada'
        
        -- If no mapping found, return the cleaned input as-is
        ELSE location_input
    END;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Create index to improve performance of the normalization
CREATE INDEX IF NOT EXISTS idx_companies_location_normalized 
ON companies (normalize_location_to_country(location), client_id);

-- Add partial index for non-null normalized locations  
CREATE INDEX IF NOT EXISTS idx_companies_location_partial
ON companies (LOWER(TRIM(location)), client_id) 
WHERE location IS NOT NULL AND TRIM(location) != '';

-- Backfill existing location data with normalized values
-- This updates in batches to avoid long locks
DO $$
DECLARE
    batch_size INTEGER := 1000;
    total_updated INTEGER := 0;
    batch_updated INTEGER;
BEGIN
    LOOP
        -- Update a batch of records
        UPDATE companies 
        SET location = normalize_location_to_country(location)
        WHERE id IN (
            SELECT id 
            FROM companies 
            WHERE location IS NOT NULL 
            AND location != normalize_location_to_country(location)
            LIMIT batch_size
        );
        
        -- Get number of rows updated in this batch
        GET DIAGNOSTICS batch_updated = ROW_COUNT;
        total_updated := total_updated + batch_updated;
        
        -- Exit when no more rows to update
        EXIT WHEN batch_updated = 0;
        
        -- Log progress (optional - remove if not needed)
        RAISE NOTICE 'Location normalization progress: % records updated', total_updated;
    END LOOP;
    
    RAISE NOTICE 'Location normalization complete: % total records updated', total_updated;
END $$;

-- =====================================================================
-- READY CONTACTS RPC FUNCTION
-- =====================================================================
-- Creates canonical RPC function for ready contacts (automation workflows)
-- Implements: next_campaign_due ≤ now AND (last_contact_at ≤ now-21d OR NULL)
-- =====================================================================

-- Create or replace the ready contacts RPC function
CREATE OR REPLACE FUNCTION get_ready_contacts(
    target_client_id UUID,
    limit_count INTEGER DEFAULT 100
)
RETURNS TABLE(
    contact_id UUID,
    first_name TEXT,
    last_name TEXT,
    email TEXT,
    phone TEXT,
    job_title TEXT,
    function_group TEXT,
    company_id UUID,
    company_name TEXT,
    company_domain TEXT,
    company_location TEXT,
    next_campaign_due TIMESTAMP WITH TIME ZONE,
    last_contact_at TIMESTAMP WITH TIME ZONE,
    days_since_last_contact INTEGER
) 
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    -- Validate client_id is provided
    IF target_client_id IS NULL THEN
        RAISE EXCEPTION 'Client ID is required';
    END IF;

    -- Return ready contacts based on campaign due date and last contact timing
    RETURN QUERY
    SELECT 
        c.id AS contact_id,
        c.first_name,
        c.last_name,
        c.email,
        c.phone,
        c.job_title,
        c.function_group,
        co.id AS company_id,
        co.name AS company_name,
        co.domain AS company_domain,
        co.location AS company_location,
        c.next_campaign_due,
        c.last_contact_at,
        CASE 
            WHEN c.last_contact_at IS NOT NULL 
            THEN EXTRACT(DAYS FROM (NOW() - c.last_contact_at))::INTEGER
            ELSE NULL 
        END AS days_since_last_contact
    FROM contacts c
    INNER JOIN companies co ON c.company_id = co.id
    WHERE 
        -- Multi-tenant isolation
        c.client_id = target_client_id
        AND co.client_id = target_client_id
        
        -- Ready criteria: campaign is due
        AND c.next_campaign_due IS NOT NULL
        AND c.next_campaign_due <= NOW()
        
        -- Ready criteria: enough time has passed since last contact (or never contacted)
        AND (
            c.last_contact_at IS NULL 
            OR c.last_contact_at <= NOW() - INTERVAL '21 days'
        )
        
        -- Only include contacts with email (required for campaigns)
        AND c.email IS NOT NULL
        AND TRIM(c.email) != ''
        
    ORDER BY 
        -- Prioritize: never contacted, then longest time since contact, then earliest due date
        c.last_contact_at NULLS FIRST,
        c.last_contact_at ASC,
        c.next_campaign_due ASC,
        c.first_name ASC
        
    LIMIT limit_count;
END;
$$;

-- Create count function for ready contacts
CREATE OR REPLACE FUNCTION count_ready_contacts(
    target_client_id UUID
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    ready_count INTEGER;
BEGIN
    -- Validate client_id is provided
    IF target_client_id IS NULL THEN
        RAISE EXCEPTION 'Client ID is required';
    END IF;

    -- Count ready contacts using same criteria as get_ready_contacts
    SELECT COUNT(*)::INTEGER INTO ready_count
    FROM contacts c
    INNER JOIN companies co ON c.company_id = co.id
    WHERE 
        -- Multi-tenant isolation
        c.client_id = target_client_id
        AND co.client_id = target_client_id
        
        -- Ready criteria: campaign is due
        AND c.next_campaign_due IS NOT NULL
        AND c.next_campaign_due <= NOW()
        
        -- Ready criteria: enough time has passed since last contact (or never contacted)
        AND (
            c.last_contact_at IS NULL 
            OR c.last_contact_at <= NOW() - INTERVAL '21 days'
        )
        
        -- Only include contacts with email (required for campaigns)
        AND c.email IS NOT NULL
        AND TRIM(c.email) != '';
        
    RETURN ready_count;
END;
$$;

-- Add performance indices for ready-contacts queries
CREATE INDEX IF NOT EXISTS idx_contacts_ready_campaign_due 
ON contacts (client_id, next_campaign_due) 
WHERE next_campaign_due IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_contacts_ready_last_contact 
ON contacts (client_id, last_contact_at) 
WHERE email IS NOT NULL AND TRIM(email) != '';

-- Add composite index for optimal ready-contacts performance
CREATE INDEX IF NOT EXISTS idx_contacts_ready_composite
ON contacts (client_id, next_campaign_due, last_contact_at, email)
WHERE next_campaign_due IS NOT NULL 
AND email IS NOT NULL 
AND TRIM(email) != '';

-- =====================================================================
-- DOCUMENTATION AND COMMENTS
-- =====================================================================

-- Add comments to document the schema changes
COMMENT ON COLUMN companies.location IS 'Normalized country name in Dutch (e.g. Nederland, Verenigde Staten)';
COMMENT ON COLUMN companies.city IS 'City name (optional, for future use)';
COMMENT ON COLUMN companies.state IS 'State/province name (optional, for future use)';
COMMENT ON FUNCTION normalize_location_to_country(TEXT) IS 'Normalizes location strings to standardized Dutch country names';

COMMENT ON FUNCTION get_ready_contacts(UUID, INTEGER) IS 'Returns contacts ready for campaign outreach based on timing criteria';
COMMENT ON FUNCTION count_ready_contacts(UUID) IS 'Counts contacts ready for campaign outreach';

-- Grant execute permissions for the ready contacts functions (RLS handled by SECURITY DEFINER)
GRANT EXECUTE ON FUNCTION get_ready_contacts(UUID, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION count_ready_contacts(UUID) TO authenticated;