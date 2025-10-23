-- Function to normalize domain (extract domain from URL and convert to lowercase)
CREATE OR REPLACE FUNCTION normalize_domain(input_domain TEXT)
RETURNS TEXT AS $$
BEGIN
    -- Return null if input is null or empty
    IF input_domain IS NULL OR trim(input_domain) = '' THEN
        RETURN NULL;
    END IF;
    
    -- Remove protocol (http://, https://, etc.)
    input_domain := regexp_replace(input_domain, '^https?://', '', 'i');
    
    -- Remove www. prefix
    input_domain := regexp_replace(input_domain, '^www\.', '', 'i');
    
    -- Extract domain part (remove path, query params, etc.)
    input_domain := split_part(input_domain, '/', 1);
    input_domain := split_part(input_domain, '?', 1);
    input_domain := split_part(input_domain, '#', 1);
    
    -- Convert to lowercase and trim whitespace
    input_domain := lower(trim(input_domain));
    
    -- Basic domain validation (must contain at least one dot)
    IF input_domain !~ '^[a-z0-9.-]+\.[a-z]{2,}$' THEN
        RAISE EXCEPTION 'Invalid domain format: %', input_domain;
    END IF;
    
    RETURN input_domain;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Function to handle domain normalization on insert/update
CREATE OR REPLACE FUNCTION normalize_clients_domain()
RETURNS TRIGGER AS $$
BEGIN
    -- Normalize the domain before insert/update
    IF NEW.domain IS NOT NULL THEN
        NEW.domain := normalize_domain(NEW.domain);
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to normalize domain
DROP TRIGGER IF EXISTS normalize_domain_trigger ON clients;
CREATE TRIGGER normalize_domain_trigger
    BEFORE INSERT OR UPDATE ON clients
    FOR EACH ROW
    EXECUTE FUNCTION normalize_clients_domain();