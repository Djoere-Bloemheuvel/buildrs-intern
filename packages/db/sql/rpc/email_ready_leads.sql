-- =====================================================================
-- EMAIL READY LEADS RPC FUNCTIONS
-- =====================================================================
-- Efficient RPC functions for querying email_ready_leads view with
-- filtering, sorting, and pagination capabilities
-- =====================================================================

-- Drop existing functions if they exist
DROP FUNCTION IF EXISTS public.get_email_ready_leads;
DROP FUNCTION IF EXISTS public.count_email_ready_leads;

-- =====================================================================
-- GET EMAIL READY LEADS WITH FILTERING AND PAGINATION
-- =====================================================================

CREATE OR REPLACE FUNCTION public.get_email_ready_leads(
  q text DEFAULT NULL,
  function_groups text[] DEFAULT NULL,
  industries text[] DEFAULT NULL,
  sub_industries text[] DEFAULT NULL,
  market_segments text[] DEFAULT NULL,
  business_models text[] DEFAULT NULL,
  countries text[] DEFAULT NULL,
  company_size_min int DEFAULT NULL,
  company_size_max int DEFAULT NULL,
  sort_by text DEFAULT 'lead_created_at',
  direction text DEFAULT 'desc',
  page int DEFAULT 1,
  page_size int DEFAULT 25
)
RETURNS SETOF email_ready_leads
LANGUAGE sql
STABLE
SECURITY INVOKER
AS $$
  WITH base_filtered AS (
    SELECT erl.*
    FROM email_ready_leads erl
    WHERE 
      -- Text search across key fields
      (q IS NULL OR (
        COALESCE(erl.full_name, '')     ILIKE '%' || q || '%' OR
        COALESCE(erl.email, '')         ILIKE '%' || q || '%' OR
        COALESCE(erl.company_name, '')  ILIKE '%' || q || '%' OR
        COALESCE(erl.job_title, '')     ILIKE '%' || q || '%'
      ))
      -- Function group filter
      AND (
        function_groups IS NULL OR
        lower(trim(COALESCE(erl.function_group, ''))) = ANY(
          SELECT lower(trim(unnest(function_groups)))
        )
      )
      -- Industry filter
      AND (
        industries IS NULL OR
        lower(trim(COALESCE(erl.ai_industry, ''))) = ANY(
          SELECT lower(trim(unnest(industries)))
        )
      )
      -- Sub-industry filter
      AND (
        sub_industries IS NULL OR
        lower(trim(COALESCE(erl.ai_subindustry, ''))) = ANY(
          SELECT lower(trim(unnest(sub_industries)))
        )
      )
      -- Market segment filter
      AND (
        market_segments IS NULL OR
        lower(trim(COALESCE(erl.market_segment, ''))) = ANY(
          SELECT lower(trim(unnest(market_segments)))
        )
      )
      -- Business model filter
      AND (
        business_models IS NULL OR
        lower(trim(COALESCE(erl.business_model, ''))) = ANY(
          SELECT lower(trim(unnest(business_models)))
        )
      )
      -- Country filter
      AND (
        countries IS NULL OR
        lower(trim(COALESCE(erl.country, ''))) = ANY(
          SELECT lower(trim(unnest(countries)))
        )
      )
      -- Company size filters (parse employee_count text field)
      AND (
        company_size_min IS NULL OR 
        CASE 
          WHEN erl.employee_count ~ '^[0-9]+$' THEN erl.employee_count::int >= company_size_min
          WHEN erl.employee_count ~ '^[0-9]+-[0-9]+$' THEN 
            split_part(erl.employee_count, '-', 2)::int >= company_size_min
          ELSE true
        END
      )
      AND (
        company_size_max IS NULL OR 
        CASE 
          WHEN erl.employee_count ~ '^[0-9]+$' THEN erl.employee_count::int <= company_size_max
          WHEN erl.employee_count ~ '^[0-9]+-[0-9]+$' THEN 
            split_part(erl.employee_count, '-', 1)::int <= company_size_max
          ELSE true
        END
      )
  )
  SELECT *
  FROM base_filtered
  ORDER BY
    -- Dynamic sorting with proper NULL handling
    CASE WHEN sort_by = 'lead_created_at' AND direction = 'asc'
         THEN lead_created_at END ASC NULLS LAST,
    CASE WHEN sort_by = 'lead_created_at' AND direction = 'desc'
         THEN lead_created_at END DESC NULLS LAST,
    CASE WHEN sort_by = 'full_name' AND direction = 'asc'
         THEN lower(full_name) END ASC NULLS LAST,
    CASE WHEN sort_by = 'full_name' AND direction = 'desc'
         THEN lower(full_name) END DESC NULLS LAST,
    CASE WHEN sort_by = 'company_name' AND direction = 'asc'
         THEN lower(company_name) END ASC NULLS LAST,
    CASE WHEN sort_by = 'company_name' AND direction = 'desc'
         THEN lower(company_name) END DESC NULLS LAST,
    CASE WHEN sort_by = 'contact_conversions' AND direction = 'asc'
         THEN contact_conversions END ASC NULLS LAST,
    CASE WHEN sort_by = 'contact_conversions' AND direction = 'desc'
         THEN contact_conversions END DESC NULLS LAST,
    -- Default fallback sort
    lead_created_at DESC
  OFFSET GREATEST((page - 1), 0) * page_size
  LIMIT page_size;
$$;

-- =====================================================================
-- COUNT EMAIL READY LEADS WITH FILTERING
-- =====================================================================

CREATE OR REPLACE FUNCTION public.count_email_ready_leads(
  q text DEFAULT NULL,
  function_groups text[] DEFAULT NULL,
  industries text[] DEFAULT NULL,
  sub_industries text[] DEFAULT NULL,
  market_segments text[] DEFAULT NULL,
  business_models text[] DEFAULT NULL,
  countries text[] DEFAULT NULL,
  company_size_min int DEFAULT NULL,
  company_size_max int DEFAULT NULL
)
RETURNS TABLE(total bigint)
LANGUAGE sql
STABLE
SECURITY INVOKER
AS $$
  SELECT COUNT(*)::bigint AS total
  FROM (
    SELECT 1
    FROM email_ready_leads erl
    WHERE 
      -- Same filtering logic as get_email_ready_leads (DRY principle)
      (q IS NULL OR (
        COALESCE(erl.full_name, '')     ILIKE '%' || q || '%' OR
        COALESCE(erl.email, '')         ILIKE '%' || q || '%' OR
        COALESCE(erl.company_name, '')  ILIKE '%' || q || '%' OR
        COALESCE(erl.job_title, '')     ILIKE '%' || q || '%'
      ))
      AND (
        function_groups IS NULL OR
        lower(trim(COALESCE(erl.function_group, ''))) = ANY(
          SELECT lower(trim(unnest(function_groups)))
        )
      )
      AND (
        industries IS NULL OR
        lower(trim(COALESCE(erl.ai_industry, ''))) = ANY(
          SELECT lower(trim(unnest(industries)))
        )
      )
      AND (
        sub_industries IS NULL OR
        lower(trim(COALESCE(erl.ai_subindustry, ''))) = ANY(
          SELECT lower(trim(unnest(sub_industries)))
        )
      )
      AND (
        market_segments IS NULL OR
        lower(trim(COALESCE(erl.market_segment, ''))) = ANY(
          SELECT lower(trim(unnest(market_segments)))
        )
      )
      AND (
        business_models IS NULL OR
        lower(trim(COALESCE(erl.business_model, ''))) = ANY(
          SELECT lower(trim(unnest(business_models)))
        )
      )
      AND (
        countries IS NULL OR
        lower(trim(COALESCE(erl.country, ''))) = ANY(
          SELECT lower(trim(unnest(countries)))
        )
      )
      AND (
        company_size_min IS NULL OR 
        CASE 
          WHEN erl.employee_count ~ '^[0-9]+$' THEN erl.employee_count::int >= company_size_min
          WHEN erl.employee_count ~ '^[0-9]+-[0-9]+$' THEN 
            split_part(erl.employee_count, '-', 2)::int >= company_size_min
          ELSE true
        END
      )
      AND (
        company_size_max IS NULL OR 
        CASE 
          WHEN erl.employee_count ~ '^[0-9]+$' THEN erl.employee_count::int <= company_size_max
          WHEN erl.employee_count ~ '^[0-9]+-[0-9]+$' THEN 
            split_part(erl.employee_count, '-', 1)::int <= company_size_max
          ELSE true
        END
      )
  ) counted;
$$;

-- Add helpful comments
COMMENT ON FUNCTION get_email_ready_leads IS 'Get email ready leads with filtering, sorting and pagination';
COMMENT ON FUNCTION count_email_ready_leads IS 'Count email ready leads with filtering (for pagination)';

-- =====================================================================
-- COMPLETION SUMMARY
-- =====================================================================

DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '🎉 ===== EMAIL READY LEADS RPC FUNCTIONS CREATED =====';
  RAISE NOTICE '';
  RAISE NOTICE '✅ Functions Created:';
  RAISE NOTICE '   • get_email_ready_leads() - Query with filters, sorting, pagination';
  RAISE NOTICE '   • count_email_ready_leads() - Count with filters';
  RAISE NOTICE '';
  RAISE NOTICE '🚀 Features:';
  RAISE NOTICE '   • Text search across name, email, company, job title';
  RAISE NOTICE '   • Filtering by function groups, industries, market segments etc.';
  RAISE NOTICE '   • Company size filtering with text range parsing';
  RAISE NOTICE '   • Dynamic sorting by multiple fields';
  RAISE NOTICE '   • Efficient pagination';
  RAISE NOTICE '';
  RAISE NOTICE '📊 Ready for frontend integration!';
  RAISE NOTICE '';
END $$;