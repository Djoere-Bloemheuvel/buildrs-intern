-- =====================================================
-- Remove Automations System
-- Complete cleanup of all automation-related database objects
-- =====================================================

-- =====================================================
-- 1. DROP TABLES (in dependency order)
-- =====================================================

-- Drop automation runs first (has FK to automations)
DROP TABLE IF EXISTS automation_runs CASCADE;

-- Drop automation events  
DROP TABLE IF EXISTS automation_events CASCADE;

-- Drop automations (has FK to templates)
DROP TABLE IF EXISTS automations CASCADE;

-- Drop automation template versions (has FK to templates)
DROP TABLE IF EXISTS automation_template_versions CASCADE;

-- Drop automation templates
DROP TABLE IF EXISTS automation_templates CASCADE;

-- =====================================================
-- 2. DROP FUNCTIONS AND TRIGGERS
-- =====================================================

-- Drop automation-related functions
DROP FUNCTION IF EXISTS update_automation_template_updated_at() CASCADE;
DROP FUNCTION IF EXISTS update_automation_updated_at() CASCADE;
DROP FUNCTION IF EXISTS update_template_latest_version() CASCADE;
DROP FUNCTION IF EXISTS update_automation_failure_tracking() CASCADE;

-- Drop smart conversion RPC functions
DROP FUNCTION IF EXISTS count_processed_today(UUID, UUID) CASCADE;
DROP FUNCTION IF EXISTS claim_leads(UUID, TEXT[], INTEGER) CASCADE;
DROP FUNCTION IF EXISTS get_automation_stats(UUID, INTEGER) CASCADE;

-- Drop any automation queue/run functions
DROP FUNCTION IF EXISTS enqueue_runs(UUID) CASCADE;
DROP FUNCTION IF EXISTS process_automation_queue() CASCADE;

-- =====================================================
-- 3. DROP CUSTOM TYPES AND ENUMS
-- =====================================================

-- Drop automation-related enums
DROP TYPE IF EXISTS automation_run_status CASCADE;
DROP TYPE IF EXISTS automation_schedule_type CASCADE; 
DROP TYPE IF EXISTS automation_template_type CASCADE;

-- =====================================================
-- 4. DROP INDEXES (cleanup, though CASCADE should handle this)
-- =====================================================

-- Most indexes should be automatically dropped with tables,
-- but explicitly drop any that might remain
DROP INDEX IF EXISTS idx_automation_templates_type_active;
DROP INDEX IF EXISTS idx_automation_template_versions_template;
DROP INDEX IF EXISTS idx_automations_client_enabled;
DROP INDEX IF EXISTS idx_automations_schedule_enabled;
DROP INDEX IF EXISTS idx_automations_template;
DROP INDEX IF EXISTS idx_automation_runs_queue;
DROP INDEX IF EXISTS idx_automation_runs_backoff_queue;
DROP INDEX IF EXISTS idx_automation_runs_client_status;
DROP INDEX IF EXISTS idx_automation_runs_automation_status;
DROP INDEX IF EXISTS idx_automation_runs_worker_heartbeat;
DROP INDEX IF EXISTS idx_automation_events_client_type_created;
DROP INDEX IF EXISTS idx_automation_events_processing;
DROP INDEX IF EXISTS uk_automation_templates_type_name;
DROP INDEX IF EXISTS uk_automation_template_versions_template_version;
DROP INDEX IF EXISTS uk_automation_runs_correlation;
DROP INDEX IF EXISTS uk_automation_runs_dedup;

-- =====================================================
-- 5. CLEANUP VALIDATION
-- =====================================================

-- Verify that all automation tables are gone
DO $$
DECLARE
  table_count INTEGER := 0;
  type_count INTEGER := 0;
  function_count INTEGER := 0;
BEGIN
  -- Check for remaining automation tables
  SELECT COUNT(*) INTO table_count
  FROM information_schema.tables 
  WHERE table_schema = 'public' 
    AND table_name LIKE '%automation%';
    
  -- Check for remaining automation types
  SELECT COUNT(*) INTO type_count
  FROM pg_type t
  JOIN pg_namespace n ON n.oid = t.typnamespace
  WHERE n.nspname = 'public' 
    AND t.typname LIKE '%automation%';
    
  -- Check for remaining automation functions
  SELECT COUNT(*) INTO function_count
  FROM pg_proc p
  JOIN pg_namespace n ON n.oid = p.pronamespace
  WHERE n.nspname = 'public' 
    AND p.proname LIKE '%automation%';
  
  -- Report results
  IF table_count > 0 THEN
    RAISE WARNING 'Warning: % automation tables still exist', table_count;
  END IF;
  
  IF type_count > 0 THEN
    RAISE WARNING 'Warning: % automation types still exist', type_count;
  END IF;
  
  IF function_count > 0 THEN
    RAISE WARNING 'Warning: % automation functions still exist', function_count;
  END IF;
  
  IF table_count = 0 AND type_count = 0 AND function_count = 0 THEN
    RAISE NOTICE '✅ All automation objects successfully removed from database';
  ELSE
    RAISE NOTICE '⚠️  Some automation objects may still exist - see warnings above';
  END IF;
END $$;

-- =====================================================
-- 6. MIGRATION COMPLETION LOG
-- =====================================================

-- Log the successful completion of automation removal
DO $$
BEGIN
  RAISE NOTICE '🗑️  Automation system removal migration (0013) completed';
  RAISE NOTICE '📝 Note: This migration removes all automation functionality from the database';
  RAISE NOTICE '🎨 Frontend UI components remain intact but will show empty states';
END $$;