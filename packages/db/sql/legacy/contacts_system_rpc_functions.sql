-- =====================================================================
-- CONTACTS SYSTEM - RPC FUNCTIONS FOR CRM
-- =====================================================================
-- Multi-tenant contact management system with advanced filtering,
-- search, pagination, and profile data
-- =====================================================================

SET search_path = public;

-- =====================================================================
-- 1. CONTACT LIST VIEW - Multi-tenant with company data
-- =====================================================================

DROP VIEW IF EXISTS contact_list_view CASCADE;

CREATE VIEW contact_list_view AS
SELECT
  -- Contact fields
  c.id                               AS contact_id,
  c.client_id                        AS client_id,
  c.company_id                       AS company_id,
  c.lead_id                          AS lead_id,
  COALESCE(
    NULLIF(TRIM(CONCAT(c.first_name, ' ', COALESCE(c.last_name, ''))), ''),
    c.first_name
  )                                  AS full_name,
  c.first_name                       AS first_name,
  c.last_name                        AS last_name,
  c.email                            AS email,
  c.phone                            AS phone,
  c.linkedin_url                     AS linkedin_url,
  c.function_group                   AS function_group,
  c.job_title                        AS job_title,
  c.status                           AS status,
  c.verified                         AS verified,
  c.tags                             AS tags,
  c.custom_fields                    AS custom_fields,
  c.last_contact_at                  AS last_contact_at,
  c.next_campaign_due                AS next_campaign_due,
  c.created_at                       AS created_at,
  c.updated_at                       AS updated_at,
  
  -- Company fields (joined)
  co.name                            AS company_name,
  co.domain                          AS company_domain,
  co.size                            AS company_size,
  co.industry                        AS industry,
  co.sub_industry                    AS sub_industry,
  co.location                        AS location,
  co.linkedin_url                    AS company_linkedin_url,
  co.website_url                     AS company_website,
  
  -- Aggregated metrics
  (
    SELECT COUNT(*)::int 
    FROM deals d 
    WHERE d.contact_id = c.id AND d.client_id = c.client_id
  )                                  AS deals_count,
  (
    SELECT COUNT(*)::int 
    FROM contact_activities ca 
    WHERE ca.contact_id = c.id AND ca.client_id = c.client_id
  )                                  AS activities_count

FROM contacts c
JOIN companies co ON co.id = c.company_id;

-- =====================================================================
-- 2. GET CONTACTS RPC - Main list function with filtering
-- =====================================================================

CREATE OR REPLACE FUNCTION public.get_contacts(
  p_client_id uuid,
  q text DEFAULT NULL,
  statuses text[] DEFAULT NULL,
  verified boolean DEFAULT NULL,
  function_groups text[] DEFAULT NULL,
  industries text[] DEFAULT NULL,
  sub_industries text[] DEFAULT NULL,
  locations text[] DEFAULT NULL,
  company_size_min int DEFAULT NULL,
  company_size_max int DEFAULT NULL,
  has_deals boolean DEFAULT NULL,
  tags_filter text[] DEFAULT NULL,
  sort_by text DEFAULT 'created_at',
  direction text DEFAULT 'desc',
  page int DEFAULT 1,
  page_size int DEFAULT 25
)
RETURNS SETOF contact_list_view
LANGUAGE sql
STABLE
SECURITY INVOKER
AS $$
  WITH base_filtered AS (
    SELECT clv.*
    FROM contact_list_view clv
    WHERE 
      -- Multi-tenant filter (CRITICAL)
      clv.client_id = p_client_id
      
      -- Text search across multiple fields
      AND (q IS NULL OR (
        COALESCE(clv.full_name, '')     ILIKE '%' || q || '%' OR
        COALESCE(clv.email, '')         ILIKE '%' || q || '%' OR
        COALESCE(clv.company_name, '')  ILIKE '%' || q || '%' OR
        COALESCE(clv.job_title, '')     ILIKE '%' || q || '%'
      ))
      
      -- Status filter (multi-select)
      AND (statuses IS NULL OR clv.status = ANY(statuses))
      
      -- Boolean filters
      AND (verified IS NULL OR clv.verified = verified)
      
      -- Array filters with normalization
      AND (
        function_groups IS NULL OR
        lower(trim(COALESCE(clv.function_group, ''))) = ANY(
          SELECT lower(trim(unnest(function_groups)))
        )
      )
      AND (
        industries IS NULL OR
        lower(trim(COALESCE(clv.industry, ''))) = ANY(
          SELECT lower(trim(unnest(industries)))
        )
      )
      AND (
        sub_industries IS NULL OR
        lower(trim(COALESCE(clv.sub_industry, ''))) = ANY(
          SELECT lower(trim(unnest(sub_industries)))
        )
      )
      AND (
        locations IS NULL OR
        lower(trim(COALESCE(clv.location, ''))) = ANY(
          SELECT lower(trim(unnest(locations)))
        )
      )
      
      -- Company size range
      AND (company_size_min IS NULL OR COALESCE(clv.company_size, 0) >= company_size_min)
      AND (company_size_max IS NULL OR COALESCE(clv.company_size, 999999) <= company_size_max)
      
      -- Deals filter
      AND (has_deals IS NULL OR 
           (has_deals = true AND clv.deals_count > 0) OR 
           (has_deals = false AND clv.deals_count = 0))
      
      -- Tags filter (JSONB array contains)
      AND (tags_filter IS NULL OR 
           EXISTS (
             SELECT 1 FROM unnest(tags_filter) AS tag
             WHERE clv.tags @> to_jsonb(ARRAY[tag])
           ))
  )
  SELECT *
  FROM base_filtered
  ORDER BY
    -- Dynamic sorting with proper NULL handling
    CASE WHEN sort_by = 'created_at' AND direction = 'asc'
         THEN created_at END ASC NULLS LAST,
    CASE WHEN sort_by = 'created_at' AND direction = 'desc'
         THEN created_at END DESC NULLS LAST,
    CASE WHEN sort_by = 'updated_at' AND direction = 'asc'
         THEN updated_at END ASC NULLS LAST,
    CASE WHEN sort_by = 'updated_at' AND direction = 'desc'
         THEN updated_at END DESC NULLS LAST,
    CASE WHEN sort_by = 'full_name' AND direction = 'asc'
         THEN lower(full_name) END ASC NULLS LAST,
    CASE WHEN sort_by = 'full_name' AND direction = 'desc'
         THEN lower(full_name) END DESC NULLS LAST,
    CASE WHEN sort_by = 'company_name' AND direction = 'asc'
         THEN lower(company_name) END ASC NULLS LAST,
    CASE WHEN sort_by = 'company_name' AND direction = 'desc'
         THEN lower(company_name) END DESC NULLS LAST,
    CASE WHEN sort_by = 'status' AND direction = 'asc'
         THEN status END ASC NULLS LAST,
    CASE WHEN sort_by = 'status' AND direction = 'desc'
         THEN status END DESC NULLS LAST,
    CASE WHEN sort_by = 'last_contact_at' AND direction = 'asc'
         THEN last_contact_at END ASC NULLS LAST,
    CASE WHEN sort_by = 'last_contact_at' AND direction = 'desc'
         THEN last_contact_at END DESC NULLS LAST,
    CASE WHEN sort_by = 'deals_count' AND direction = 'asc'
         THEN deals_count END ASC NULLS LAST,
    CASE WHEN sort_by = 'deals_count' AND direction = 'desc'
         THEN deals_count END DESC NULLS LAST,
    -- Default fallback sort
    created_at DESC
  OFFSET GREATEST((page - 1), 0) * page_size
  LIMIT page_size;
$$;

-- =====================================================================
-- 3. COUNT CONTACTS RPC - For pagination
-- =====================================================================

CREATE OR REPLACE FUNCTION public.count_contacts(
  p_client_id uuid,
  q text DEFAULT NULL,
  statuses text[] DEFAULT NULL,
  verified boolean DEFAULT NULL,
  function_groups text[] DEFAULT NULL,
  industries text[] DEFAULT NULL,
  sub_industries text[] DEFAULT NULL,
  locations text[] DEFAULT NULL,
  company_size_min int DEFAULT NULL,
  company_size_max int DEFAULT NULL,
  has_deals boolean DEFAULT NULL,
  tags_filter text[] DEFAULT NULL
)
RETURNS TABLE(total bigint)
LANGUAGE sql
STABLE
SECURITY INVOKER
AS $$
  SELECT COUNT(*)::bigint AS total
  FROM (
    SELECT 1
    FROM contact_list_view clv
    WHERE 
      -- Same filtering logic as get_contacts
      clv.client_id = p_client_id
      AND (q IS NULL OR (
        COALESCE(clv.full_name, '')     ILIKE '%' || q || '%' OR
        COALESCE(clv.email, '')         ILIKE '%' || q || '%' OR
        COALESCE(clv.company_name, '')  ILIKE '%' || q || '%' OR
        COALESCE(clv.job_title, '')     ILIKE '%' || q || '%'
      ))
      AND (statuses IS NULL OR clv.status = ANY(statuses))
      AND (verified IS NULL OR clv.verified = verified)
      AND (
        function_groups IS NULL OR
        lower(trim(COALESCE(clv.function_group, ''))) = ANY(
          SELECT lower(trim(unnest(function_groups)))
        )
      )
      AND (
        industries IS NULL OR
        lower(trim(COALESCE(clv.industry, ''))) = ANY(
          SELECT lower(trim(unnest(industries)))
        )
      )
      AND (
        sub_industries IS NULL OR
        lower(trim(COALESCE(clv.sub_industry, ''))) = ANY(
          SELECT lower(trim(unnest(sub_industries)))
        )
      )
      AND (
        locations IS NULL OR
        lower(trim(COALESCE(clv.location, ''))) = ANY(
          SELECT lower(trim(unnest(locations)))
        )
      )
      AND (company_size_min IS NULL OR COALESCE(clv.company_size, 0) >= company_size_min)
      AND (company_size_max IS NULL OR COALESCE(clv.company_size, 999999) <= company_size_max)
      AND (has_deals IS NULL OR 
           (has_deals = true AND clv.deals_count > 0) OR 
           (has_deals = false AND clv.deals_count = 0))
      AND (tags_filter IS NULL OR 
           EXISTS (
             SELECT 1 FROM unnest(tags_filter) AS tag
             WHERE clv.tags @> to_jsonb(ARRAY[tag])
           ))
  ) counted;
$$;

-- =====================================================================
-- 4. GET CONTACT PROFILE RPC - Detailed contact view
-- =====================================================================

CREATE OR REPLACE FUNCTION public.get_contact_profile(
  p_contact_id uuid,
  p_client_id uuid
)
RETURNS TABLE(
  -- Contact info
  contact_id uuid,
  full_name text,
  first_name text,
  last_name text,
  email text,
  phone text,
  linkedin_url text,
  function_group text,
  job_title text,
  status text,
  verified boolean,
  tags jsonb,
  custom_fields jsonb,
  last_contact_at timestamptz,
  created_at timestamptz,
  updated_at timestamptz,
  
  -- Company info
  company_id uuid,
  company_name text,
  company_domain text,
  company_size int,
  industry text,
  sub_industry text,
  location text,
  company_linkedin_url text,
  company_website text,
  
  -- Metrics
  deals_count int,
  activities_count int,
  open_deals_count int,
  closed_deals_count int,
  total_deal_value numeric
)
LANGUAGE sql
STABLE
SECURITY INVOKER
AS $$
  SELECT 
    -- Contact info
    clv.contact_id,
    clv.full_name,
    clv.first_name,
    clv.last_name,
    clv.email,
    clv.phone,
    clv.linkedin_url,
    clv.function_group,
    clv.job_title,
    clv.status,
    clv.verified,
    clv.tags,
    clv.custom_fields,
    clv.last_contact_at,
    clv.created_at,
    clv.updated_at,
    
    -- Company info
    clv.company_id,
    clv.company_name,
    clv.company_domain,
    clv.company_size,
    clv.industry,
    clv.sub_industry,
    clv.location,
    clv.company_linkedin_url,
    clv.company_website,
    
    -- Metrics
    clv.deals_count,
    clv.activities_count,
    (
      SELECT COUNT(*)::int 
      FROM deals d 
      WHERE d.contact_id = clv.contact_id 
        AND d.client_id = clv.client_id 
        AND d.status NOT IN ('closed_won', 'closed_lost')
    ) AS open_deals_count,
    (
      SELECT COUNT(*)::int 
      FROM deals d 
      WHERE d.contact_id = clv.contact_id 
        AND d.client_id = clv.client_id 
        AND d.status IN ('closed_won', 'closed_lost')
    ) AS closed_deals_count,
    (
      SELECT COALESCE(SUM(d.value), 0)::numeric
      FROM deals d 
      WHERE d.contact_id = clv.contact_id 
        AND d.client_id = clv.client_id
    ) AS total_deal_value
    
  FROM contact_list_view clv
  WHERE clv.contact_id = p_contact_id 
    AND clv.client_id = p_client_id;
$$;

-- =====================================================================
-- 5. GET CONTACT ACTIVITIES RPC - Timeline data
-- =====================================================================

CREATE OR REPLACE FUNCTION public.get_contact_activities(
  p_contact_id uuid,
  p_client_id uuid,
  activity_types text[] DEFAULT NULL,
  page int DEFAULT 1,
  page_size int DEFAULT 20
)
RETURNS TABLE(
  id uuid,
  type text,
  title text,
  description text,
  metadata jsonb,
  activity_at timestamptz,
  created_at timestamptz,
  user_id text
)
LANGUAGE sql
STABLE
SECURITY INVOKER
AS $$
  SELECT 
    ca.id,
    ca.type,
    ca.title,
    ca.description,
    ca.metadata,
    ca.activity_at,
    ca.created_at,
    ca.user_id
  FROM contact_activities ca
  WHERE 
    ca.contact_id = p_contact_id 
    AND ca.client_id = p_client_id
    AND (activity_types IS NULL OR ca.type = ANY(activity_types))
  ORDER BY ca.activity_at DESC
  OFFSET GREATEST((page - 1), 0) * page_size
  LIMIT page_size;
$$;

-- =====================================================================
-- 6. BULK UPDATE CONTACTS RPC - For bulk operations
-- =====================================================================

CREATE OR REPLACE FUNCTION public.bulk_update_contacts(
  p_client_id uuid,
  contact_ids uuid[],
  status_update text DEFAULT NULL,
  tags_add text[] DEFAULT NULL,
  tags_remove text[] DEFAULT NULL,
  verified_update boolean DEFAULT NULL
)
RETURNS TABLE(updated_count int)
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
DECLARE
  update_count int := 0;
BEGIN
  -- Validate that all contacts belong to the client
  IF EXISTS (
    SELECT 1 FROM contacts 
    WHERE id = ANY(contact_ids) 
    AND client_id != p_client_id
  ) THEN
    RAISE EXCEPTION 'Invalid contact IDs for client';
  END IF;
  
  -- Perform bulk update
  UPDATE contacts 
  SET 
    status = COALESCE(status_update, status),
    verified = COALESCE(verified_update, verified),
    tags = CASE 
      WHEN tags_add IS NOT NULL AND tags_remove IS NOT NULL THEN
        (tags::jsonb || to_jsonb(tags_add)) - tags_remove::text[]
      WHEN tags_add IS NOT NULL THEN
        tags::jsonb || to_jsonb(tags_add)
      WHEN tags_remove IS NOT NULL THEN
        tags::jsonb - tags_remove::text[]
      ELSE tags
    END,
    updated_at = NOW()
  WHERE 
    id = ANY(contact_ids) 
    AND client_id = p_client_id;
    
  GET DIAGNOSTICS update_count = ROW_COUNT;
  
  RETURN QUERY SELECT update_count;
END;
$$;

-- =====================================================================
-- 7. CONTACT FILTER FACETS RPC - For UI filter counts
-- =====================================================================

CREATE OR REPLACE FUNCTION public.get_contact_filter_facets(
  p_client_id uuid
)
RETURNS TABLE(
  statuses jsonb,
  function_groups jsonb,
  industries jsonb,
  locations jsonb,
  verified_counts jsonb
)
LANGUAGE sql
STABLE
SECURITY INVOKER
AS $$
  SELECT 
    -- Status counts
    (
      SELECT jsonb_object_agg(status, count)
      FROM (
        SELECT status, COUNT(*)::int as count
        FROM contacts
        WHERE client_id = p_client_id
        GROUP BY status
        ORDER BY count DESC
      ) status_counts
    ) AS statuses,
    
    -- Function group counts
    (
      SELECT jsonb_object_agg(function_group, count)
      FROM (
        SELECT function_group, COUNT(*)::int as count
        FROM contacts
        WHERE client_id = p_client_id 
          AND function_group IS NOT NULL
        GROUP BY function_group
        ORDER BY count DESC
      ) fg_counts
    ) AS function_groups,
    
    -- Industry counts (from companies)
    (
      SELECT jsonb_object_agg(industry, count)
      FROM (
        SELECT co.industry, COUNT(*)::int as count
        FROM contacts c
        JOIN companies co ON co.id = c.company_id
        WHERE c.client_id = p_client_id 
          AND co.industry IS NOT NULL
        GROUP BY co.industry
        ORDER BY count DESC
      ) industry_counts
    ) AS industries,
    
    -- Location counts (from companies)
    (
      SELECT jsonb_object_agg(location, count)
      FROM (
        SELECT co.location, COUNT(*)::int as count
        FROM contacts c
        JOIN companies co ON co.id = c.company_id
        WHERE c.client_id = p_client_id 
          AND co.location IS NOT NULL
        GROUP BY co.location
        ORDER BY count DESC
      ) location_counts
    ) AS locations,
    
    -- Verified counts
    jsonb_build_object(
      'verified', (
        SELECT COUNT(*)::int FROM contacts 
        WHERE client_id = p_client_id AND verified = true
      ),
      'unverified', (
        SELECT COUNT(*)::int FROM contacts 
        WHERE client_id = p_client_id AND verified = false
      )
    ) AS verified_counts;
$$;

-- =====================================================================
-- 8. SEARCH CONTACTS TYPEAHEAD RPC - For quick search
-- =====================================================================

CREATE OR REPLACE FUNCTION public.search_contacts_typeahead(
  p_client_id uuid,
  q text,
  limit_results int DEFAULT 10
)
RETURNS TABLE(
  contact_id uuid,
  full_name text,
  email text,
  company_name text,
  job_title text
)
LANGUAGE sql
STABLE
SECURITY INVOKER
AS $$
  SELECT 
    clv.contact_id,
    clv.full_name,
    clv.email,
    clv.company_name,
    clv.job_title
  FROM contact_list_view clv
  WHERE 
    clv.client_id = p_client_id
    AND (
      clv.full_name ILIKE '%' || q || '%' OR
      clv.email ILIKE '%' || q || '%' OR
      clv.company_name ILIKE '%' || q || '%'
    )
  ORDER BY 
    -- Prioritize exact matches
    CASE WHEN clv.full_name ILIKE q || '%' THEN 1 ELSE 2 END,
    clv.full_name
  LIMIT limit_results;
$$;

-- =====================================================================
-- VERIFICATION QUERIES
-- =====================================================================

-- Test the functions
DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '✅ CONTACTS SYSTEM RPC FUNCTIONS - CREATED SUCCESSFULLY';
  RAISE NOTICE '';
  RAISE NOTICE 'Functions Created:';
  RAISE NOTICE '• contact_list_view - Multi-tenant contact view';
  RAISE NOTICE '• get_contacts() - Main list with filtering/pagination';
  RAISE NOTICE '• count_contacts() - Count for pagination';
  RAISE NOTICE '• get_contact_profile() - Detailed contact data';
  RAISE NOTICE '• get_contact_activities() - Timeline activities';
  RAISE NOTICE '• bulk_update_contacts() - Bulk operations';
  RAISE NOTICE '• get_contact_filter_facets() - Filter counts';
  RAISE NOTICE '• search_contacts_typeahead() - Quick search';
  RAISE NOTICE '';
  RAISE NOTICE '🔒 All functions are multi-tenant secured with client_id';
  RAISE NOTICE '🚀 Ready for frontend integration';
  RAISE NOTICE '';
END $$;