-- Migration: Create get_filtered_email_ready_leads RPC function
-- Description: Unified function for filtering email ready leads with include/exclude support

-- Drop existing function if it exists
DROP FUNCTION IF EXISTS public.get_filtered_email_ready_leads;

-- Create the unified filtering function
CREATE OR REPLACE FUNCTION public.get_filtered_email_ready_leads(
  -- Include filters
  include_function_groups text[] DEFAULT NULL,
  include_industries text[] DEFAULT NULL,
  include_sub_industries text[] DEFAULT NULL,
  include_market_segments text[] DEFAULT NULL,
  include_business_models text[] DEFAULT NULL,
  include_countries text[] DEFAULT NULL,
  include_states text[] DEFAULT NULL,
  include_cities text[] DEFAULT NULL,
  include_seniorities text[] DEFAULT NULL,
  include_job_titles text[] DEFAULT NULL,
  
  -- Exclude filters
  exclude_function_groups text[] DEFAULT NULL,
  exclude_industries text[] DEFAULT NULL,
  exclude_sub_industries text[] DEFAULT NULL,
  exclude_market_segments text[] DEFAULT NULL,
  exclude_business_models text[] DEFAULT NULL,
  exclude_countries text[] DEFAULT NULL,
  exclude_states text[] DEFAULT NULL,
  exclude_cities text[] DEFAULT NULL,
  exclude_seniorities text[] DEFAULT NULL,
  exclude_job_titles text[] DEFAULT NULL,
  
  -- Company size filters
  company_size_min int DEFAULT NULL,
  company_size_max int DEFAULT NULL,
  
  -- Control parameters
  count_only boolean DEFAULT false,
  page_number int DEFAULT 1,
  page_size int DEFAULT 25
)
RETURNS json
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
AS $$
DECLARE
  result json;
  total_count bigint;
  offset_val int;
BEGIN
  -- Calculate offset for pagination
  offset_val := (page_number - 1) * page_size;
  
  IF count_only THEN
    -- Count only mode - return just the count
    SELECT json_build_array(
      json_build_object('lead_count', COUNT(*))
    ) INTO result
    FROM email_ready_leads erl
    WHERE 
      -- Include filters (if specified, lead must match at least one)
      (
        include_function_groups IS NULL OR 
        include_function_groups = '{}' OR
        lower(trim(COALESCE(erl.function_group, ''))) = ANY(
          SELECT lower(trim(unnest(include_function_groups)))
        )
      )
      AND (
        include_industries IS NULL OR 
        include_industries = '{}' OR
        lower(trim(COALESCE(erl.ai_industry, ''))) = ANY(
          SELECT lower(trim(unnest(include_industries)))
        )
      )
      AND (
        include_sub_industries IS NULL OR 
        include_sub_industries = '{}' OR
        lower(trim(COALESCE(erl.ai_subindustry, ''))) = ANY(
          SELECT lower(trim(unnest(include_sub_industries)))
        )
      )
      AND (
        include_market_segments IS NULL OR 
        include_market_segments = '{}' OR
        lower(trim(COALESCE(erl.market_segment, ''))) = ANY(
          SELECT lower(trim(unnest(include_market_segments)))
        )
      )
      AND (
        include_business_models IS NULL OR 
        include_business_models = '{}' OR
        lower(trim(COALESCE(erl.business_model, ''))) = ANY(
          SELECT lower(trim(unnest(include_business_models)))
        )
      )
      AND (
        include_countries IS NULL OR 
        include_countries = '{}' OR
        lower(trim(COALESCE(erl.country, ''))) = ANY(
          SELECT lower(trim(unnest(include_countries)))
        )
      )
      AND (
        include_states IS NULL OR 
        include_states = '{}' OR
        lower(trim(COALESCE(erl.state, ''))) = ANY(
          SELECT lower(trim(unnest(include_states)))
        )
      )
      AND (
        include_cities IS NULL OR 
        include_cities = '{}' OR
        lower(trim(COALESCE(erl.city, ''))) = ANY(
          SELECT lower(trim(unnest(include_cities)))
        )
      )
      AND (
        include_seniorities IS NULL OR 
        include_seniorities = '{}' OR
        lower(trim(COALESCE(erl.seniority, ''))) = ANY(
          SELECT lower(trim(unnest(include_seniorities)))
        )
      )
      AND (
        include_job_titles IS NULL OR 
        include_job_titles = '{}' OR
        lower(trim(COALESCE(erl.job_title, ''))) = ANY(
          SELECT lower(trim(unnest(include_job_titles)))
        )
      )
      -- Exclude filters (if specified, lead must NOT match any)
      AND (
        exclude_function_groups IS NULL OR 
        exclude_function_groups = '{}' OR
        NOT (lower(trim(COALESCE(erl.function_group, ''))) = ANY(
          SELECT lower(trim(unnest(exclude_function_groups)))
        ))
      )
      AND (
        exclude_industries IS NULL OR 
        exclude_industries = '{}' OR
        NOT (lower(trim(COALESCE(erl.ai_industry, ''))) = ANY(
          SELECT lower(trim(unnest(exclude_industries)))
        ))
      )
      AND (
        exclude_sub_industries IS NULL OR 
        exclude_sub_industries = '{}' OR
        NOT (lower(trim(COALESCE(erl.ai_subindustry, ''))) = ANY(
          SELECT lower(trim(unnest(exclude_sub_industries)))
        ))
      )
      AND (
        exclude_market_segments IS NULL OR 
        exclude_market_segments = '{}' OR
        NOT (lower(trim(COALESCE(erl.market_segment, ''))) = ANY(
          SELECT lower(trim(unnest(exclude_market_segments)))
        ))
      )
      AND (
        exclude_business_models IS NULL OR 
        exclude_business_models = '{}' OR
        NOT (lower(trim(COALESCE(erl.business_model, ''))) = ANY(
          SELECT lower(trim(unnest(exclude_business_models)))
        ))
      )
      AND (
        exclude_countries IS NULL OR 
        exclude_countries = '{}' OR
        NOT (lower(trim(COALESCE(erl.country, ''))) = ANY(
          SELECT lower(trim(unnest(exclude_countries)))
        ))
      )
      AND (
        exclude_states IS NULL OR 
        exclude_states = '{}' OR
        NOT (lower(trim(COALESCE(erl.state, ''))) = ANY(
          SELECT lower(trim(unnest(exclude_states)))
        ))
      )
      AND (
        exclude_cities IS NULL OR 
        exclude_cities = '{}' OR
        NOT (lower(trim(COALESCE(erl.city, ''))) = ANY(
          SELECT lower(trim(unnest(exclude_cities)))
        ))
      )
      AND (
        exclude_seniorities IS NULL OR 
        exclude_seniorities = '{}' OR
        NOT (lower(trim(COALESCE(erl.seniority, ''))) = ANY(
          SELECT lower(trim(unnest(exclude_seniorities)))
        ))
      )
      AND (
        exclude_job_titles IS NULL OR 
        exclude_job_titles = '{}' OR
        NOT (lower(trim(COALESCE(erl.job_title, ''))) = ANY(
          SELECT lower(trim(unnest(exclude_job_titles)))
        ))
      )
      -- Company size filters (employee_count is text, needs casting)
      AND (
        company_size_min IS NULL OR 
        CASE 
          WHEN erl.employee_count ~ '^[0-9]+$' THEN erl.employee_count::int >= company_size_min
          ELSE FALSE
        END
      )
      AND (
        company_size_max IS NULL OR 
        CASE 
          WHEN erl.employee_count ~ '^[0-9]+$' THEN erl.employee_count::int <= company_size_max
          ELSE FALSE
        END
      );
      
  ELSE
    -- Data retrieval mode - return actual leads with pagination
    SELECT json_agg(row_to_json(t)) INTO result
    FROM (
      SELECT 
        erl.lead_id,
        erl.first_name,
        erl.last_name,
        erl.email,
        erl.email_status,
        erl.phone,
        erl.job_title,
        erl.function_group,
        erl.seniority,
        erl.linkedin_url,
        erl.company_id,
        erl.company_name,
        erl.company_domain,
        erl.company_linkedin_url,
        erl.employee_count,
        erl.ai_industry,
        erl.ai_subindustry,
        erl.market_segment,
        erl.business_model,
        erl.country,
        erl.state,
        erl.city
      FROM email_ready_leads erl
      WHERE 
        -- Include filters (same as count query)
        (
          include_function_groups IS NULL OR 
          include_function_groups = '{}' OR
          lower(trim(COALESCE(erl.function_group, ''))) = ANY(
            SELECT lower(trim(unnest(include_function_groups)))
          )
        )
        AND (
          include_industries IS NULL OR 
          include_industries = '{}' OR
          lower(trim(COALESCE(erl.ai_industry, ''))) = ANY(
            SELECT lower(trim(unnest(include_industries)))
          )
        )
        AND (
          include_sub_industries IS NULL OR 
          include_sub_industries = '{}' OR
          lower(trim(COALESCE(erl.ai_subindustry, ''))) = ANY(
            SELECT lower(trim(unnest(include_sub_industries)))
          )
        )
        AND (
          include_market_segments IS NULL OR 
          include_market_segments = '{}' OR
          lower(trim(COALESCE(erl.market_segment, ''))) = ANY(
            SELECT lower(trim(unnest(include_market_segments)))
          )
        )
        AND (
          include_business_models IS NULL OR 
          include_business_models = '{}' OR
          lower(trim(COALESCE(erl.business_model, ''))) = ANY(
            SELECT lower(trim(unnest(include_business_models)))
          )
        )
        AND (
          include_countries IS NULL OR 
          include_countries = '{}' OR
          lower(trim(COALESCE(erl.country, ''))) = ANY(
            SELECT lower(trim(unnest(include_countries)))
          )
        )
        AND (
          include_states IS NULL OR 
          include_states = '{}' OR
          lower(trim(COALESCE(erl.state, ''))) = ANY(
            SELECT lower(trim(unnest(include_states)))
          )
        )
        AND (
          include_cities IS NULL OR 
          include_cities = '{}' OR
          lower(trim(COALESCE(erl.city, ''))) = ANY(
            SELECT lower(trim(unnest(include_cities)))
          )
        )
        AND (
          include_seniorities IS NULL OR 
          include_seniorities = '{}' OR
          lower(trim(COALESCE(erl.seniority, ''))) = ANY(
            SELECT lower(trim(unnest(include_seniorities)))
          )
        )
        AND (
          include_job_titles IS NULL OR 
          include_job_titles = '{}' OR
          lower(trim(COALESCE(erl.job_title, ''))) = ANY(
            SELECT lower(trim(unnest(include_job_titles)))
          )
        )
        -- Exclude filters
        AND (
          exclude_function_groups IS NULL OR 
          exclude_function_groups = '{}' OR
          NOT (lower(trim(COALESCE(erl.function_group, ''))) = ANY(
            SELECT lower(trim(unnest(exclude_function_groups)))
          ))
        )
        AND (
          exclude_industries IS NULL OR 
          exclude_industries = '{}' OR
          NOT (lower(trim(COALESCE(erl.ai_industry, ''))) = ANY(
            SELECT lower(trim(unnest(exclude_industries)))
          ))
        )
        AND (
          exclude_sub_industries IS NULL OR 
          exclude_sub_industries = '{}' OR
          NOT (lower(trim(COALESCE(erl.ai_subindustry, ''))) = ANY(
            SELECT lower(trim(unnest(exclude_sub_industries)))
          ))
        )
        AND (
          exclude_market_segments IS NULL OR 
          exclude_market_segments = '{}' OR
          NOT (lower(trim(COALESCE(erl.market_segment, ''))) = ANY(
            SELECT lower(trim(unnest(exclude_market_segments)))
          ))
        )
        AND (
          exclude_business_models IS NULL OR 
          exclude_business_models = '{}' OR
          NOT (lower(trim(COALESCE(erl.business_model, ''))) = ANY(
            SELECT lower(trim(unnest(exclude_business_models)))
          ))
        )
        AND (
          exclude_countries IS NULL OR 
          exclude_countries = '{}' OR
          NOT (lower(trim(COALESCE(erl.country, ''))) = ANY(
            SELECT lower(trim(unnest(exclude_countries)))
          ))
        )
        AND (
          exclude_states IS NULL OR 
          exclude_states = '{}' OR
          NOT (lower(trim(COALESCE(erl.state, ''))) = ANY(
            SELECT lower(trim(unnest(exclude_states)))
          ))
        )
        AND (
          exclude_cities IS NULL OR 
          exclude_cities = '{}' OR
          NOT (lower(trim(COALESCE(erl.city, ''))) = ANY(
            SELECT lower(trim(unnest(exclude_cities)))
          ))
        )
        AND (
          exclude_seniorities IS NULL OR 
          exclude_seniorities = '{}' OR
          NOT (lower(trim(COALESCE(erl.seniority, ''))) = ANY(
            SELECT lower(trim(unnest(exclude_seniorities)))
          ))
        )
        AND (
          exclude_job_titles IS NULL OR 
          exclude_job_titles = '{}' OR
          NOT (lower(trim(COALESCE(erl.job_title, ''))) = ANY(
            SELECT lower(trim(unnest(exclude_job_titles)))
          ))
        )
        -- Company size filters (employee_count is text, needs casting)
        AND (
          company_size_min IS NULL OR 
          CASE 
            WHEN erl.employee_count ~ '^[0-9]+$' THEN erl.employee_count::int >= company_size_min
            ELSE FALSE
          END
        )
        AND (
          company_size_max IS NULL OR 
          CASE 
            WHEN erl.employee_count ~ '^[0-9]+$' THEN erl.employee_count::int <= company_size_max
            ELSE FALSE
          END
        )
      ORDER BY erl.lead_id
      LIMIT page_size
      OFFSET offset_val
    ) t;
    
    -- If result is null (no rows), return empty array
    IF result IS NULL THEN
      result := '[]'::json;
    END IF;
  END IF;
  
  RETURN result;
END;
$$;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION public.get_filtered_email_ready_leads TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_filtered_email_ready_leads TO service_role;