-- Import companies and create leads
-- First, get a client_id to assign leads to
DO $$
DECLARE
    client_uuid UUID;
    company_record RECORD;
    new_company_id UUID;
BEGIN
    -- Get the first available client_id
    SELECT id INTO client_uuid FROM clients LIMIT 1;
    
    IF client_uuid IS NULL THEN
        RAISE EXCEPTION 'No clients found. Please create a client first.';
    END IF;
    
    RAISE NOTICE 'Using client_id: %', client_uuid;

    -- Company 1: CBridge
    INSERT INTO companies (id, client_id, name, domain, industry, sub_industry, size, city, state, country, created_at, updated_at) 
    VALUES (
        '001ba4d4-7cb0-40db-9a9a-c3b041f7963d',
        client_uuid,
        'CBridge',
        'cbridge.be',
        'Marketing, Branding & Design', 
        'Full Service Marketingbureau',
        6,
        'Pepingen',
        'Flanders',
        'Belgium',
        NOW(),
        NOW()
    ) ON CONFLICT (id) DO NOTHING;
    
    -- Create a lead for this company
    INSERT INTO leads (client_id, company_id, first_name, last_name, full_name, email, job_title, function_group, verified, created_at, updated_at)
    VALUES (
        client_uuid,
        '001ba4d4-7cb0-40db-9a9a-c3b041f7963d',
        'Contact',
        'Person',
        'Contact Person',
        'contact@cbridge.be',
        'Decision Maker',
        'Management',
        false,
        NOW(),
        NOW()
    ) ON CONFLICT (client_id, email) DO NOTHING;

END $$;

-- Show results
SELECT 
    COUNT(*) as total_companies,
    COUNT(CASE WHEN created_at >= NOW() - INTERVAL '5 minutes' THEN 1 END) as new_companies
FROM companies;

SELECT 
    COUNT(*) as total_leads,
    COUNT(CASE WHEN created_at >= NOW() - INTERVAL '5 minutes' THEN 1 END) as new_leads  
FROM leads;
