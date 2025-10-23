-- Import companies data and create leads
DO $$
DECLARE
    client_uuid UUID;
    company_count INTEGER := 0;
    lead_count INTEGER := 0;
BEGIN
    -- Get the first available client_id
    SELECT id INTO client_uuid FROM clients LIMIT 1;
    
    IF client_uuid IS NULL THEN
        RAISE EXCEPTION 'No clients found. Please create a client first.';
    END IF;
    
    RAISE NOTICE 'Using client_id: %', client_uuid;
    
    -- Import companies by modifying the original INSERT to add client_id
    -- We'll do this in chunks to avoid memory issues
    
    -- First, let's check what we have
    SELECT COUNT(*) INTO company_count FROM companies WHERE client_id = client_uuid;
    RAISE NOTICE 'Existing companies for this client: %', company_count;
    
END $$;