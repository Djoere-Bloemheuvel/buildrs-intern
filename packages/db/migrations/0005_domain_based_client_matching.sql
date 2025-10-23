-- Enhanced function to handle domain-based client matching during user registration
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
    user_domain TEXT;
    matching_client_id UUID;
BEGIN
    -- Extract domain from email (e.g. "user@company.com" -> "company.com")
    user_domain := LOWER(SPLIT_PART(NEW.email, '@', 2));
    
    -- Try to find existing client with matching domain
    SELECT id INTO matching_client_id
    FROM public.clients 
    WHERE domain = user_domain
    LIMIT 1;
    
    -- Insert user record for new auth user
    INSERT INTO public.users (id, email, full_name, active_client_id, created_at)
    VALUES (
        NEW.id,
        NEW.email,
        COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
        matching_client_id, -- Auto-assign client if domain matches
        NOW()
    )
    ON CONFLICT (id) DO UPDATE SET
        email = EXCLUDED.email,
        full_name = COALESCE(EXCLUDED.full_name, users.full_name),
        active_client_id = COALESCE(EXCLUDED.active_client_id, users.active_client_id);
    
    -- Log the domain matching result for debugging
    RAISE NOTICE 'User % registered with domain %, matched to client %', 
        NEW.email, user_domain, matching_client_id;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to create new client for users without matching domain
CREATE OR REPLACE FUNCTION create_client_for_user(user_id UUID, email TEXT)
RETURNS UUID AS $$
DECLARE
    user_domain TEXT;
    company_name TEXT;
    new_client_id UUID;
BEGIN
    -- Extract domain and create company name
    user_domain := LOWER(SPLIT_PART(email, '@', 2));
    company_name := INITCAP(SPLIT_PART(user_domain, '.', 1)) || ' Company';
    
    -- Create new client
    INSERT INTO public.clients (owner_user_id, company_name, domain, created_at)
    VALUES (user_id, company_name, user_domain, NOW())
    RETURNING id INTO new_client_id;
    
    -- Update user with new client
    UPDATE public.users 
    SET active_client_id = new_client_id
    WHERE id = user_id;
    
    RAISE NOTICE 'Created new client % for user % with domain %', 
        new_client_id, email, user_domain;
    
    RETURN new_client_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- RPC function for frontend to call when user has no client
CREATE OR REPLACE FUNCTION ensure_user_has_client(user_email TEXT)
RETURNS TABLE(client_id UUID, company_name TEXT, domain TEXT) AS $$
DECLARE
    auth_user_id UUID;
    current_client_id UUID;
    user_domain TEXT;
    result_record RECORD;
BEGIN
    -- Get the current authenticated user ID
    auth_user_id := auth.uid();
    
    IF auth_user_id IS NULL THEN
        RAISE EXCEPTION 'Not authenticated';
    END IF;
    
    -- Check if user already has a client
    SELECT active_client_id INTO current_client_id
    FROM public.users 
    WHERE id = auth_user_id;
    
    IF current_client_id IS NOT NULL THEN
        -- Return existing client info
        SELECT c.id, c.company_name, c.domain INTO result_record
        FROM public.clients c 
        WHERE c.id = current_client_id;
        
        client_id := result_record.id;
        company_name := result_record.company_name;
        domain := result_record.domain;
        
        RETURN NEXT;
        RETURN;
    END IF;
    
    -- Create new client for user
    current_client_id := create_client_for_user(auth_user_id, user_email);
    
    -- Return new client info
    SELECT c.id, c.company_name, c.domain INTO result_record
    FROM public.clients c 
    WHERE c.id = current_client_id;
    
    client_id := result_record.id;
    company_name := result_record.company_name;
    domain := result_record.domain;
    
    RETURN NEXT;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;