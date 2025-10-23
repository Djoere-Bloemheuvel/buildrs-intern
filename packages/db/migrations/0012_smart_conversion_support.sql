-- =====================================================
-- Smart Conversion Automation Support
-- Add templates and helper RPC functions for smart conversion
-- =====================================================

-- =====================================================
-- 1. ADD SMART_CONVERSION TEMPLATE
-- =====================================================

-- Insert smart_conversion template if it doesn't exist
INSERT INTO automation_templates (
  type,
  name,
  display_name,
  description,
  latest_version,
  is_active
) VALUES (
  'smart_conversion',
  'smart_conversion',
  'Smart Conversion',
  'Automatically convert leads to contacts based on filters and daily limits',
  1,
  true
) ON CONFLICT (type, name) DO UPDATE SET
  display_name = EXCLUDED.display_name,
  description = EXCLUDED.description,
  is_active = EXCLUDED.is_active;

-- Insert template version if it doesn't exist
DO $$
DECLARE
  template_id_var UUID;
BEGIN
  -- Get the template ID
  SELECT id INTO template_id_var
  FROM automation_templates 
  WHERE type = 'smart_conversion' AND name = 'smart_conversion';
  
  -- Insert version if it doesn't exist
  INSERT INTO automation_template_versions (
    template_id,
    version,
    config_schema,
    filter_schema,
    default_action_config,
    default_filter,
    default_concurrency_limit,
    default_max_retries,
    default_timeout_seconds,
    is_stable
  ) VALUES (
    template_id_var,
    1,
    '{
      "type": "object",
      "properties": {
        "daily_limit": {
          "type": "integer",
          "minimum": 1,
          "maximum": 1000,
          "description": "Maximum number of leads to process per day"
        },
        "concurrent_runs": {
          "type": "integer",
          "minimum": 1,
          "maximum": 10,
          "default": 1
        },
        "timeout_minutes": {
          "type": "integer",
          "minimum": 5,
          "maximum": 60,
          "default": 30
        }
      },
      "required": ["daily_limit"]
    }'::jsonb,
    '{
      "type": "object",
      "properties": {
        "functionGroup": {
          "type": "array",
          "items": {"type": "string"}
        },
        "industry": {
          "type": "array", 
          "items": {"type": "string"}
        },
        "subIndustry": {
          "type": "array",
          "items": {"type": "string"}
        },
        "location": {
          "type": "array",
          "items": {"type": "string"}
        },
        "companySize": {
          "type": "object",
          "properties": {
            "min": {"type": "integer", "minimum": 0},
            "max": {"type": "integer", "minimum": 0}
          }
        }
      }
    }'::jsonb,
    '{
      "daily_limit": 10,
      "concurrent_runs": 1,
      "timeout_minutes": 30
    }'::jsonb,
    '{}'::jsonb,
    1,
    3,
    1800,
    true
  ) ON CONFLICT (template_id, version) DO UPDATE SET
    config_schema = EXCLUDED.config_schema,
    filter_schema = EXCLUDED.filter_schema,
    default_action_config = EXCLUDED.default_action_config,
    is_stable = EXCLUDED.is_stable;
END $$;

-- =====================================================
-- 2. HELPER RPC FUNCTIONS
-- =====================================================

-- Function to count processed leads today for an automation
CREATE OR REPLACE FUNCTION count_processed_today(
  p_client_id UUID,
  p_automation_id UUID
) RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  processed_count INTEGER := 0;
  today_start TIMESTAMPTZ;
  today_end TIMESTAMPTZ;
BEGIN
  -- Calculate today's date range in UTC
  today_start := DATE_TRUNC('day', NOW() AT TIME ZONE 'UTC');
  today_end := today_start + INTERVAL '1 day' - INTERVAL '1 second';
  
  -- Count succeeded leads from automation runs today
  SELECT COALESCE(SUM(
    CASE 
      WHEN (output->>'succeeded_count')::INTEGER IS NOT NULL 
      THEN (output->>'succeeded_count')::INTEGER
      ELSE 0
    END
  ), 0) INTO processed_count
  FROM automation_runs
  WHERE automation_id = p_automation_id
    AND client_id = p_client_id
    AND status = 'succeeded'
    AND created_at >= today_start
    AND created_at <= today_end;
    
  RETURN processed_count;
END;
$$;

-- Function to claim leads for processing (optional, for preventing duplicates)
CREATE OR REPLACE FUNCTION claim_leads(
  p_client_id UUID,
  p_lead_ids TEXT[],
  p_lock_minutes INTEGER DEFAULT 10
) RETURNS TABLE(
  lead_id TEXT,
  claimed BOOLEAN,
  reason TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  lock_until TIMESTAMPTZ;
  lead_id_var TEXT;
  lead_exists BOOLEAN;
BEGIN
  -- Calculate lock expiration time
  lock_until := NOW() + (p_lock_minutes || ' minutes')::INTERVAL;
  
  -- Process each lead ID
  FOREACH lead_id_var IN ARRAY p_lead_ids
  LOOP
    -- Check if lead exists and is available
    SELECT EXISTS(
      SELECT 1 FROM available_leads 
      WHERE (lead_id = lead_id_var OR contact_id = lead_id_var)
        AND client_id = p_client_id
    ) INTO lead_exists;
    
    IF NOT lead_exists THEN
      -- Lead doesn't exist or not available
      RETURN QUERY SELECT lead_id_var, FALSE, 'Lead not found or not available';
    ELSE
      -- For now, just return success (no actual locking table implemented)
      -- In a production system, you might want to create a lead_locks table
      RETURN QUERY SELECT lead_id_var, TRUE, 'Claimed successfully';
    END IF;
  END LOOP;
  
  RETURN;
END;
$$;

-- Function to get automation run statistics for a client
CREATE OR REPLACE FUNCTION get_automation_stats(
  p_client_id UUID,
  p_days INTEGER DEFAULT 7
) RETURNS TABLE(
  automation_id UUID,
  automation_name TEXT,
  total_runs BIGINT,
  succeeded_runs BIGINT,
  failed_runs BIGINT,
  success_rate NUMERIC(5,2),
  total_processed BIGINT,
  last_run_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    a.id as automation_id,
    a.name as automation_name,
    COUNT(ar.id) as total_runs,
    COUNT(CASE WHEN ar.status = 'succeeded' THEN 1 END) as succeeded_runs,
    COUNT(CASE WHEN ar.status = 'failed' THEN 1 END) as failed_runs,
    CASE 
      WHEN COUNT(ar.id) > 0 
      THEN ROUND((COUNT(CASE WHEN ar.status = 'succeeded' THEN 1 END)::NUMERIC / COUNT(ar.id)::NUMERIC) * 100, 2)
      ELSE 0
    END as success_rate,
    COALESCE(SUM(
      CASE 
        WHEN ar.output->>'succeeded_count' IS NOT NULL 
        THEN (ar.output->>'succeeded_count')::INTEGER
        ELSE 0
      END
    ), 0) as total_processed,
    MAX(ar.finished_at) as last_run_at
  FROM automations a
  LEFT JOIN automation_runs ar ON ar.automation_id = a.id 
    AND ar.created_at >= NOW() - (p_days || ' days')::INTERVAL
  WHERE a.client_id = p_client_id
    AND a.is_enabled = true
  GROUP BY a.id, a.name
  ORDER BY a.name;
END;
$$;

-- =====================================================
-- 3. GRANTS AND PERMISSIONS
-- =====================================================

-- Grant execute permissions to authenticated users
GRANT EXECUTE ON FUNCTION count_processed_today(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION claim_leads(UUID, TEXT[], INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION get_automation_stats(UUID, INTEGER) TO authenticated;

-- Grant execute permissions to service role (for edge functions)
GRANT EXECUTE ON FUNCTION count_processed_today(UUID, UUID) TO service_role;
GRANT EXECUTE ON FUNCTION claim_leads(UUID, TEXT[], INTEGER) TO service_role;
GRANT EXECUTE ON FUNCTION get_automation_stats(UUID, INTEGER) TO service_role;

-- =====================================================
-- 4. VALIDATION
-- =====================================================

-- Test that the smart_conversion template exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM automation_templates 
    WHERE type = 'smart_conversion' AND name = 'smart_conversion'
  ) THEN
    RAISE EXCEPTION 'Smart conversion template was not created successfully';
  END IF;
  
  -- Test RPC functions exist
  IF NOT EXISTS (
    SELECT 1 FROM pg_proc 
    WHERE proname = 'count_processed_today'
  ) THEN
    RAISE EXCEPTION 'count_processed_today function was not created';
  END IF;
  
  IF NOT EXISTS (
    SELECT 1 FROM pg_proc 
    WHERE proname = 'claim_leads'
  ) THEN
    RAISE EXCEPTION 'claim_leads function was not created';
  END IF;
  
  IF NOT EXISTS (
    SELECT 1 FROM pg_proc 
    WHERE proname = 'get_automation_stats'
  ) THEN
    RAISE EXCEPTION 'get_automation_stats function was not created';
  END IF;
  
  RAISE NOTICE 'Smart conversion automation support migration completed successfully';
END $$;