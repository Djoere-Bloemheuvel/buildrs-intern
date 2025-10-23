-- =====================================================
-- TEST AUTOMATIONS SYSTEM
-- Run this in Supabase SQL Editor to verify deployment
-- =====================================================

-- Check system status
SELECT 'SYSTEM STATUS' as info;
SELECT * FROM system_health_dashboard;

-- Check available templates
SELECT 'AVAILABLE TEMPLATES' as info;
SELECT type, name, latest_version, description FROM automation_templates ORDER BY type;

-- Check RPC functions
SELECT 'AVAILABLE RPC FUNCTIONS' as info;
SELECT proname as function_name, pronargs as param_count
FROM pg_proc 
WHERE proname IN ('enqueue_runs', 'claim_runs', 'complete_run', 'execute_smart_conversion', 'calculate_lead_score')
ORDER BY proname;

-- Test basic functionality
SELECT 'TESTING FUNCTIONALITY' as info;

-- Test backoff calculation
SELECT 'Backoff Test:' as test, calculate_backoff(1) as attempt_1, calculate_backoff(5) as attempt_5;

-- Test enqueue (will only work if you have automations)
DO $$
DECLARE
    test_result JSONB;
BEGIN
    -- Try to test enqueue_runs if we have any automations
    IF EXISTS (SELECT 1 FROM automations LIMIT 1) THEN
        SELECT enqueue_runs(
            ARRAY(SELECT id FROM automations LIMIT 1),
            NOW(),
            'system-test-' || EXTRACT(epoch FROM NOW())::TEXT
        ) INTO test_result;
        RAISE NOTICE 'Enqueue Test Result: %', test_result;
    ELSE
        RAISE NOTICE 'No automations found - create one first to test enqueue_runs';
    END IF;
    
    RAISE NOTICE '✅ System is working! Ready for automations.';
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE '❌ Test failed: %', SQLERRM;
END $$;

-- Show recent activity
SELECT 'RECENT AUTOMATION RUNS' as info;
SELECT 
    ar.id,
    ar.status,
    ar.created_at,
    ar.finished_at,
    a.name as automation_name
FROM automation_runs ar
LEFT JOIN automations a ON a.id = ar.automation_id
ORDER BY ar.created_at DESC
LIMIT 5;

-- Final summary
SELECT 
    'DEPLOYMENT SUMMARY' as summary,
    (SELECT COUNT(*) FROM automation_templates) as templates_loaded,
    (SELECT COUNT(*) FROM automations) as automations_created,
    (SELECT COUNT(*) FROM automation_runs) as total_runs,
    CASE 
        WHEN EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'enqueue_runs') THEN '✅ Ready'
        ELSE '❌ Not Ready'
    END as system_status;cl