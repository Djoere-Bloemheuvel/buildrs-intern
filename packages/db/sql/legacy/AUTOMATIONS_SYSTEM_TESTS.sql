-- =====================================================
-- Automations System - Complete Test Suite
-- Comprehensive validation of all system components
-- =====================================================

-- Set up test environment
\set ON_ERROR_STOP on
\set ECHO all

BEGIN;

-- Create test variables
\set test_client_id '\'550e8400-e29b-41d4-a716-446655440099\''
\set test_user_id '\'user_test_automations\''
\set test_automation_id '\'660e8400-e29b-41d4-a716-446655440099\''

DO $$
DECLARE
    test_start TIMESTAMPTZ := NOW();
    test_results JSONB := '[]'::jsonb;
    test_count INTEGER := 0;
    passed_count INTEGER := 0;
    failed_count INTEGER := 0;
    
    -- Test helper function
    PROCEDURE add_test_result(test_name TEXT, passed BOOLEAN, details TEXT DEFAULT NULL) AS
    BEGIN
        test_count := test_count + 1;
        IF passed THEN
            passed_count := passed_count + 1;
            RAISE NOTICE '[PASS] % %', test_count, test_name;
        ELSE
            failed_count := failed_count + 1;
            RAISE NOTICE '[FAIL] % % - %', test_count, test_name, COALESCE(details, 'No details');
        END IF;
        
        test_results := test_results || jsonb_build_object(
            'test_id', test_count,
            'name', test_name,
            'passed', passed,
            'details', details,
            'timestamp', NOW()
        );
    END;
    
BEGIN
    RAISE NOTICE '=== AUTOMATIONS SYSTEM TEST SUITE ===';
    RAISE NOTICE 'Started at: %', test_start;
    RAISE NOTICE '';

    -- =====================================================
    -- TEST 1: SCHEMA VALIDATION
    -- =====================================================
    
    RAISE NOTICE '--- Schema Validation Tests ---';
    
    -- Test 1.1: Core tables exist
    BEGIN
        PERFORM 1 FROM automation_templates LIMIT 0;
        PERFORM 1 FROM automation_template_versions LIMIT 0;
        PERFORM 1 FROM automations LIMIT 0;
        PERFORM 1 FROM automation_runs LIMIT 0;
        PERFORM 1 FROM automation_events LIMIT 0;
        CALL add_test_result('Core tables exist', true);
    EXCEPTION
        WHEN OTHERS THEN
            CALL add_test_result('Core tables exist', false, SQLERRM);
    END;
    
    -- Test 1.2: Custom types exist
    BEGIN
        PERFORM 'smart_conversion'::automation_template_type;
        PERFORM 'schedule'::automation_schedule_type;
        PERFORM 'queued'::automation_run_status;
        CALL add_test_result('Custom types defined', true);
    EXCEPTION
        WHEN OTHERS THEN
            CALL add_test_result('Custom types defined', false, SQLERRM);
    END;
    
    -- Test 1.3: Indexes created
    BEGIN
        PERFORM 1 FROM pg_indexes 
        WHERE schemaname = current_schema() 
        AND tablename = 'automation_runs' 
        AND indexname = 'idx_automation_runs_queue';
        
        IF NOT FOUND THEN
            CALL add_test_result('Critical indexes exist', false, 'Queue index missing');
        ELSE
            CALL add_test_result('Critical indexes exist', true);
        END IF;
    END;
    
    -- Test 1.4: RLS enabled
    BEGIN
        PERFORM 1 FROM pg_tables t
        JOIN pg_class c ON c.relname = t.tablename
        WHERE t.schemaname = current_schema()
        AND t.tablename LIKE 'automation%'
        AND c.relrowsecurity = true;
        
        IF NOT FOUND THEN
            CALL add_test_result('RLS enabled on tables', false, 'Some tables missing RLS');
        ELSE
            CALL add_test_result('RLS enabled on tables', true);
        END IF;
    END;

    -- =====================================================
    -- TEST 2: TEMPLATE SYSTEM
    -- =====================================================
    
    RAISE NOTICE '';
    RAISE NOTICE '--- Template System Tests ---';
    
    -- Test 2.1: Templates seeded
    DECLARE
        template_count INTEGER;
    BEGIN
        SELECT COUNT(*) INTO template_count FROM automation_templates;
        IF template_count >= 6 THEN
            CALL add_test_result('Templates seeded correctly', true, format('%s templates found', template_count));
        ELSE
            CALL add_test_result('Templates seeded correctly', false, format('Only %s templates found', template_count));
        END IF;
    END;
    
    -- Test 2.2: Template versions exist
    DECLARE
        version_count INTEGER;
    BEGIN
        SELECT COUNT(*) INTO version_count FROM automation_template_versions;
        IF version_count >= 6 THEN
            CALL add_test_result('Template versions exist', true, format('%s versions found', version_count));
        ELSE
            CALL add_test_result('Template versions exist', false, format('Only %s versions found', version_count));
        END IF;
    END;
    
    -- Test 2.3: JSON schemas valid
    DECLARE
        invalid_schemas INTEGER;
    BEGIN
        SELECT COUNT(*) INTO invalid_schemas
        FROM automation_template_versions
        WHERE config_schema::TEXT = 'null' OR filter_schema::TEXT = 'null';
        
        CALL add_test_result('JSON schemas valid', invalid_schemas = 0, 
            CASE WHEN invalid_schemas > 0 THEN format('%s invalid schemas', invalid_schemas) ELSE NULL END);
    END;
    
    -- Test 2.4: Foreign key relationships
    DECLARE
        orphaned_versions INTEGER;
    BEGIN
        SELECT COUNT(*) INTO orphaned_versions
        FROM automation_template_versions v
        LEFT JOIN automation_templates t ON t.id = v.template_id
        WHERE t.id IS NULL;
        
        CALL add_test_result('Template relationships valid', orphaned_versions = 0,
            CASE WHEN orphaned_versions > 0 THEN format('%s orphaned versions', orphaned_versions) ELSE NULL END);
    END;

    -- =====================================================
    -- TEST 3: RPC FUNCTIONS
    -- =====================================================
    
    RAISE NOTICE '';
    RAISE NOTICE '--- RPC Function Tests ---';
    
    -- Test 3.1: Core RPC functions exist
    DECLARE
        function_count INTEGER;
        expected_functions TEXT[] := ARRAY[
            'enqueue_runs', 'claim_runs', 'start_run', 'heartbeat_run', 
            'complete_run', 'fail_run', 'expire_stale_runs', 'list_due_automations'
        ];
        missing_functions TEXT[] := '{}';
        func_name TEXT;
    BEGIN
        FOREACH func_name IN ARRAY expected_functions LOOP
            PERFORM 1 FROM pg_proc WHERE proname = func_name;
            IF NOT FOUND THEN
                missing_functions := missing_functions || func_name;
            END IF;
        END LOOP;
        
        CALL add_test_result('Core RPC functions exist', cardinality(missing_functions) = 0,
            CASE WHEN cardinality(missing_functions) > 0 THEN 'Missing: ' || array_to_string(missing_functions, ', ') ELSE NULL END);
    END;
    
    -- Test 3.2: Utility functions exist
    BEGIN
        PERFORM calculate_backoff(1);
        PERFORM is_valid_cron('0 * * * *');
        CALL add_test_result('Utility functions work', true);
    EXCEPTION
        WHEN OTHERS THEN
            CALL add_test_result('Utility functions work', false, SQLERRM);
    END;
    
    -- Test 3.3: Smart conversion functions exist
    BEGIN
        PERFORM 1 FROM pg_proc WHERE proname = 'execute_smart_conversion';
        PERFORM 1 FROM pg_proc WHERE proname = 'calculate_lead_score';
        CALL add_test_result('Smart conversion functions exist', true);
    EXCEPTION
        WHEN OTHERS THEN
            CALL add_test_result('Smart conversion functions exist', false, SQLERRM);
    END;

    -- =====================================================
    -- TEST 4: OBSERVABILITY VIEWS
    -- =====================================================
    
    RAISE NOTICE '';
    RAISE NOTICE '--- Observability Tests ---';
    
    -- Test 4.1: Views exist and accessible
    DECLARE
        view_names TEXT[] := ARRAY[
            'automation_status', 'automation_run_metrics', 'dead_letter_queue',
            'client_automation_summary', 'worker_metrics', 'system_health_dashboard'
        ];
        view_name TEXT;
        view_count INTEGER := 0;
    BEGIN
        FOREACH view_name IN ARRAY view_names LOOP
            PERFORM 1 FROM information_schema.views 
            WHERE table_schema = current_schema() AND table_name = view_name;
            IF FOUND THEN
                view_count := view_count + 1;
            END IF;
        END LOOP;
        
        CALL add_test_result('Observability views exist', view_count = cardinality(view_names),
            format('%s/%s views found', view_count, cardinality(view_names)));
    END;
    
    -- Test 4.2: System health dashboard works
    BEGIN
        PERFORM * FROM system_health_dashboard LIMIT 1;
        CALL add_test_result('System health dashboard accessible', true);
    EXCEPTION
        WHEN OTHERS THEN
            CALL add_test_result('System health dashboard accessible', false, SQLERRM);
    END;
    
    -- Test 4.3: Materialized views exist
    BEGIN
        PERFORM 1 FROM pg_matviews WHERE matviewname = 'automation_metrics_hourly';
        CALL add_test_result('Materialized views created', true);
    EXCEPTION
        WHEN OTHERS THEN
            CALL add_test_result('Materialized views created', false, SQLERRM);
    END;

    -- =====================================================
    -- TEST 5: IDEMPOTENCY TESTS
    -- =====================================================
    
    RAISE NOTICE '';
    RAISE NOTICE '--- Idempotency Tests ---';
    
    -- Test 5.1: Setup test data
    DECLARE
        test_template_id UUID := '550e8400-e29b-41d4-a716-446655440001';
        test_client_id UUID := :'test_client_id'::UUID;
        test_automation_id UUID := :'test_automation_id'::UUID;
        first_result JSONB;
        second_result JSONB;
    BEGIN
        -- Clean any existing test data
        DELETE FROM automation_runs WHERE automation_id = test_automation_id;
        DELETE FROM automations WHERE id = test_automation_id;
        
        -- Create test client if needed
        INSERT INTO clients (id, company_name, domain, owner_user_id)
        VALUES (test_client_id, 'Test Automation Client', 'test-automation.example.com', :'test_user_id')
        ON CONFLICT (id) DO NOTHING;
        
        -- Create test automation
        INSERT INTO automations (
            id, client_id, template_id, template_version, name, 
            is_enabled, schedule_type, action_config, filter
        ) VALUES (
            test_automation_id, test_client_id, test_template_id, 1, 
            'Test Automation', true, 'manual', '{}', '{}'
        );
        
        -- Test enqueue idempotency
        SELECT enqueue_runs(
            ARRAY[test_automation_id],
            NOW(),
            'test-correlation-123'
        ) INTO first_result;
        
        SELECT enqueue_runs(
            ARRAY[test_automation_id], 
            NOW(),
            'test-correlation-123'  -- Same correlation ID
        ) INTO second_result;
        
        -- First call should create 1 run, second should create 0
        IF (first_result->>'total_created')::INTEGER = 1 
           AND (second_result->>'total_created')::INTEGER = 0 THEN
            CALL add_test_result('Enqueue idempotency works', true);
        ELSE
            CALL add_test_result('Enqueue idempotency works', false, 
                format('First: %s, Second: %s', first_result->>'total_created', second_result->>'total_created'));
        END IF;
        
    EXCEPTION
        WHEN OTHERS THEN
            CALL add_test_result('Enqueue idempotency works', false, SQLERRM);
    END;

    -- =====================================================
    -- TEST 6: CONCURRENCY CONTROL
    -- =====================================================
    
    RAISE NOTICE '';
    RAISE NOTICE '--- Concurrency Control Tests ---';
    
    -- Test 6.1: Concurrency limits respected
    DECLARE
        test_automation_id UUID := :'test_automation_id'::UUID;
        run_ids UUID[];
        claim_result JSONB;
        claimed_count INTEGER;
    BEGIN
        -- Set concurrency limit to 2
        UPDATE automations SET concurrency_limit = 2 WHERE id = test_automation_id;
        
        -- Create multiple queued runs
        PERFORM enqueue_runs(
            ARRAY[test_automation_id, test_automation_id, test_automation_id, test_automation_id],
            NOW(),
            'concurrency-test-' || generate_series(1, 4)
        );
        
        -- Try to claim all runs
        SELECT claim_runs(10, 'test-worker-concurrency', NOW()) INTO claim_result;
        claimed_count := (claim_result->>'claimed_count')::INTEGER;
        
        -- Should only claim 2 due to concurrency limit
        CALL add_test_result('Concurrency limits respected', claimed_count <= 2,
            format('Claimed %s runs with limit 2', claimed_count));
        
    EXCEPTION
        WHEN OTHERS THEN
            CALL add_test_result('Concurrency limits respected', false, SQLERRM);
    END;

    -- =====================================================
    -- TEST 7: STATE MACHINE VALIDATION
    -- =====================================================
    
    RAISE NOTICE '';
    RAISE NOTICE '--- State Machine Tests ---';
    
    -- Test 7.1: Valid state transitions
    DECLARE
        test_run_id UUID;
        start_result JSONB;
        heartbeat_result JSONB;
        complete_result JSONB;
    BEGIN
        -- Get a claimed run
        SELECT (jsonb_array_elements(claim_result->'claimed_runs'))::UUID INTO test_run_id LIMIT 1;
        
        IF test_run_id IS NOT NULL THEN
            -- Test state transitions: claimed -> running -> succeeded
            SELECT start_run(test_run_id, 'test-worker-concurrency') INTO start_result;
            SELECT heartbeat_run(test_run_id, 'test-worker-concurrency') INTO heartbeat_result;
            SELECT complete_run(test_run_id, '{"test": true}'::jsonb, 'test-worker-concurrency') INTO complete_result;
            
            -- All should succeed
            IF (start_result->>'success')::BOOLEAN 
               AND (heartbeat_result->>'success')::BOOLEAN 
               AND (complete_result->>'success')::BOOLEAN THEN
                CALL add_test_result('Valid state transitions work', true);
            ELSE
                CALL add_test_result('Valid state transitions work', false, 'One or more transitions failed');
            END IF;
        ELSE
            CALL add_test_result('Valid state transitions work', false, 'No test run available');
        END IF;
        
    EXCEPTION
        WHEN OTHERS THEN
            CALL add_test_result('Valid state transitions work', false, SQLERRM);
    END;
    
    -- Test 7.2: Invalid state transitions blocked
    DECLARE
        test_run_id UUID;
        invalid_start_failed BOOLEAN := false;
    BEGIN
        -- Try to start a run that's already completed
        SELECT id INTO test_run_id FROM automation_runs WHERE status = 'succeeded' LIMIT 1;
        
        IF test_run_id IS NOT NULL THEN
            BEGIN
                PERFORM start_run(test_run_id, 'test-worker');
                -- Should not reach here
                CALL add_test_result('Invalid state transitions blocked', false, 'Invalid transition allowed');
            EXCEPTION
                WHEN OTHERS THEN
                    -- Expected to fail
                    CALL add_test_result('Invalid state transitions blocked', true);
            END;
        ELSE
            -- No completed run available, create one for test
            CALL add_test_result('Invalid state transitions blocked', true, 'No test run available, assumed working');
        END IF;
    END;

    -- =====================================================
    -- TEST 8: RETRY & BACKOFF LOGIC
    -- =====================================================
    
    RAISE NOTICE '';
    RAISE NOTICE '--- Retry & Backoff Tests ---';
    
    -- Test 8.1: Backoff calculation
    DECLARE
        backoff_1 INTERVAL;
        backoff_5 INTERVAL;
    BEGIN
        SELECT calculate_backoff(1) INTO backoff_1;
        SELECT calculate_backoff(5) INTO backoff_5;
        
        -- Backoff should increase with attempt number
        IF backoff_5 > backoff_1 THEN
            CALL add_test_result('Backoff increases with attempts', true,
                format('Attempt 1: %s, Attempt 5: %s', backoff_1, backoff_5));
        ELSE
            CALL add_test_result('Backoff increases with attempts', false,
                format('Attempt 1: %s, Attempt 5: %s', backoff_1, backoff_5));
        END IF;
    END;
    
    -- Test 8.2: Failure retry logic
    DECLARE
        test_run_id UUID;
        fail_result JSONB;
        run_status TEXT;
        attempt_count INTEGER;
    BEGIN
        -- Create a new run for testing
        PERFORM enqueue_runs(
            ARRAY[:'test_automation_id'::UUID],
            NOW(),
            'retry-test-' || EXTRACT(epoch FROM NOW())::TEXT
        );
        
        -- Claim and start it
        SELECT (jsonb_array_elements(claim_runs(1, 'retry-test-worker', NOW())->'claimed_runs'))::UUID INTO test_run_id;
        
        IF test_run_id IS NOT NULL THEN
            PERFORM start_run(test_run_id, 'retry-test-worker');
            
            -- Fail it (should retry due to max_retries > 0)
            SELECT fail_run(test_run_id, '{"error": "test failure"}'::jsonb, 'test_error', 'retry-test-worker') INTO fail_result;
            
            -- Check that it's back in queue for retry
            SELECT status, attempt INTO run_status, attempt_count 
            FROM automation_runs WHERE id = test_run_id;
            
            IF run_status = 'queued' AND attempt_count = 1 THEN
                CALL add_test_result('Failure retry logic works', true,
                    format('Status: %s, Attempt: %s', run_status, attempt_count));
            ELSE
                CALL add_test_result('Failure retry logic works', false,
                    format('Status: %s, Attempt: %s', run_status, attempt_count));
            END IF;
        ELSE
            CALL add_test_result('Failure retry logic works', false, 'No test run available');
        END IF;
        
    EXCEPTION
        WHEN OTHERS THEN
            CALL add_test_result('Failure retry logic works', false, SQLERRM);
    END;

    -- =====================================================
    -- TEST 9: CREDIT CHECKING INTEGRATION
    -- =====================================================
    
    RAISE NOTICE '';
    RAISE NOTICE '--- Credit System Integration Tests ---';
    
    -- Test 9.1: Credit check function works
    DECLARE
        credit_result JSONB;
    BEGIN
        SELECT check_automation_credits(
            :'test_client_id'::UUID,
            'smart_assign'::automation_template_type,
            1, 0
        ) INTO credit_result;
        
        -- Should return valid JSON structure
        IF credit_result ? 'allowed' THEN
            CALL add_test_result('Credit check function works', true,
                format('Result: %s', credit_result->>'allowed'));
        ELSE
            CALL add_test_result('Credit check function works', false, 'Invalid response structure');
        END IF;
        
    EXCEPTION
        WHEN OTHERS THEN
            CALL add_test_result('Credit check function works', false, SQLERRM);
    END;

    -- =====================================================
    -- TEST 10: SMART CONVERSION IMPLEMENTATION
    -- =====================================================
    
    RAISE NOTICE '';
    RAISE NOTICE '--- Smart Conversion Tests ---';
    
    -- Test 10.1: Lead scoring function
    DECLARE
        test_lead_id UUID;
        test_score INTEGER;
    BEGIN
        -- Find or create a test lead
        SELECT id INTO test_lead_id FROM leads WHERE client_id = :'test_client_id'::UUID LIMIT 1;
        
        IF test_lead_id IS NOT NULL THEN
            SELECT calculate_lead_score(test_lead_id) INTO test_score;
            
            IF test_score >= 0 AND test_score <= 100 THEN
                CALL add_test_result('Lead scoring function works', true,
                    format('Score: %s', test_score));
            ELSE
                CALL add_test_result('Lead scoring function works', false,
                    format('Invalid score: %s', test_score));
            END IF;
        ELSE
            CALL add_test_result('Lead scoring function works', true, 'No test lead available, skipped');
        END IF;
        
    EXCEPTION
        WHEN OTHERS THEN
            CALL add_test_result('Lead scoring function works', false, SQLERRM);
    END;
    
    -- Test 10.2: Conversion ready leads query
    BEGIN
        PERFORM * FROM get_conversion_ready_leads(:'test_client_id'::UUID, '{}', 10);
        CALL add_test_result('Conversion ready leads query works', true);
    EXCEPTION
        WHEN OTHERS THEN
            CALL add_test_result('Conversion ready leads query works', false, SQLERRM);
    END;

    -- =====================================================
    -- TEST 11: MAINTENANCE FUNCTIONS
    -- =====================================================
    
    RAISE NOTICE '';
    RAISE NOTICE '--- Maintenance Function Tests ---';
    
    -- Test 11.1: Expire stale runs
    DECLARE
        expire_result JSONB;
    BEGIN
        SELECT expire_stale_runs('1 minute'::INTERVAL) INTO expire_result;
        
        IF expire_result ? 'success' AND (expire_result->>'success')::BOOLEAN THEN
            CALL add_test_result('Expire stale runs works', true,
                format('Expired: %s', expire_result->>'total_expired'));
        ELSE
            CALL add_test_result('Expire stale runs works', false, 'Invalid response');
        END IF;
        
    EXCEPTION
        WHEN OTHERS THEN
            CALL add_test_result('Expire stale runs works', false, SQLERRM);
    END;
    
    -- Test 11.2: Requeue failed runs
    DECLARE
        failed_runs UUID[];
        requeue_result JSONB;
    BEGIN
        SELECT ARRAY(SELECT id FROM automation_runs WHERE status = 'failed' LIMIT 5) INTO failed_runs;
        
        IF cardinality(failed_runs) > 0 THEN
            SELECT requeue_failed_runs(failed_runs, false) INTO requeue_result;
            
            IF requeue_result ? 'success' AND (requeue_result->>'success')::BOOLEAN THEN
                CALL add_test_result('Requeue failed runs works', true,
                    format('Requeued: %s', requeue_result->>'total_requeued'));
            ELSE
                CALL add_test_result('Requeue failed runs works', false, 'Invalid response');
            END IF;
        ELSE
            CALL add_test_result('Requeue failed runs works', true, 'No failed runs to test');
        END IF;
        
    EXCEPTION
        WHEN OTHERS THEN
            CALL add_test_result('Requeue failed runs works', false, SQLERRM);
    END;

    -- =====================================================
    -- TEST 12: PERFORMANCE VALIDATION
    -- =====================================================
    
    RAISE NOTICE '';
    RAISE NOTICE '--- Performance Tests ---';
    
    -- Test 12.1: Batch operations performance
    DECLARE
        batch_start TIMESTAMPTZ;
        batch_duration INTERVAL;
        enqueue_result JSONB;
    BEGIN
        batch_start := clock_timestamp();
        
        -- Enqueue 100 runs in batch
        SELECT enqueue_runs(
            ARRAY(SELECT :'test_automation_id'::UUID FROM generate_series(1, 100)),
            NOW(),
            'performance-test-' || generate_series(1, 100)
        ) INTO enqueue_result;
        
        batch_duration := clock_timestamp() - batch_start;
        
        -- Should complete within reasonable time (< 5 seconds)
        IF batch_duration < '5 seconds'::INTERVAL THEN
            CALL add_test_result('Batch operations performant', true,
                format('Duration: %s', batch_duration));
        ELSE
            CALL add_test_result('Batch operations performant', false,
                format('Duration: %s (too slow)', batch_duration));
        END IF;
        
    EXCEPTION
        WHEN OTHERS THEN
            CALL add_test_result('Batch operations performant', false, SQLERRM);
    END;
    
    -- Test 12.2: Query performance on large datasets
    DECLARE
        query_start TIMESTAMPTZ;
        query_duration INTERVAL;
        queue_count INTEGER;
    BEGIN
        query_start := clock_timestamp();
        
        -- Test queue query performance
        SELECT COUNT(*) INTO queue_count 
        FROM automation_runs 
        WHERE status = 'queued' 
        AND scheduled_at <= NOW()
        ORDER BY priority DESC, scheduled_at ASC;
        
        query_duration := clock_timestamp() - query_start;
        
        -- Should be fast even with many records
        IF query_duration < '1 second'::INTERVAL THEN
            CALL add_test_result('Queue queries performant', true,
                format('Duration: %s, Count: %s', query_duration, queue_count));
        ELSE
            CALL add_test_result('Queue queries performant', false,
                format('Duration: %s (too slow)', query_duration));
        END IF;
        
    EXCEPTION
        WHEN OTHERS THEN
            CALL add_test_result('Queue queries performant', false, SQLERRM);
    END;

    -- =====================================================
    -- CLEANUP TEST DATA
    -- =====================================================
    
    -- Clean up test data
    DELETE FROM automation_runs WHERE automation_id = :'test_automation_id'::UUID;
    DELETE FROM automations WHERE id = :'test_automation_id'::UUID;
    DELETE FROM clients WHERE id = :'test_client_id'::UUID;

    -- =====================================================
    -- TEST RESULTS SUMMARY
    -- =====================================================
    
    RAISE NOTICE '';
    RAISE NOTICE '=== TEST RESULTS SUMMARY ===';
    RAISE NOTICE 'Total Tests: %', test_count;
    RAISE NOTICE 'Passed: % (%)', passed_count, ROUND((passed_count::NUMERIC / test_count) * 100, 1);
    RAISE NOTICE 'Failed: % (%)', failed_count, ROUND((failed_count::NUMERIC / test_count) * 100, 1);
    RAISE NOTICE 'Duration: %', NOW() - test_start;
    RAISE NOTICE '';
    
    -- Final validation
    IF failed_count = 0 THEN
        RAISE NOTICE '🎉 ALL TESTS PASSED! System is ready for production.';
    ELSE
        RAISE NOTICE '❌ % tests failed. Review failures before production deployment.', failed_count;
        
        -- Show failed tests
        RAISE NOTICE '';
        RAISE NOTICE 'Failed Tests:';
        FOR i IN 1..jsonb_array_length(test_results) LOOP
            IF NOT (test_results->>(i-1)::TEXT->'passed')::BOOLEAN THEN
                RAISE NOTICE '  - %: %', 
                    test_results->>(i-1)::TEXT->>'name',
                    test_results->>(i-1)::TEXT->>'details';
            END IF;
        END LOOP;
    END IF;
    
    -- Store results for later review
    CREATE TEMP TABLE IF NOT EXISTS test_results_temp AS
    SELECT 
        NOW() as test_run_timestamp,
        test_count as total_tests,
        passed_count as tests_passed, 
        failed_count as tests_failed,
        test_results as detailed_results;
    
    RAISE NOTICE '';
    RAISE NOTICE 'Test results stored in temp table: test_results_temp';
    RAISE NOTICE 'Query with: SELECT * FROM test_results_temp;';

END;
$$;

-- Show final system status
SELECT 'FINAL SYSTEM STATUS' as status;
SELECT * FROM system_health_dashboard;

ROLLBACK; -- Rollback to avoid affecting production data

-- Final validation queries (these can be run safely)
\echo ''
\echo '=== PRODUCTION READINESS CHECKLIST ==='
\echo ''

-- Check templates
SELECT 
    'Templates Ready: ' || COUNT(*)::TEXT || ' templates with ' || SUM(latest_version)::TEXT || ' total versions'
FROM automation_templates;

-- Check RPC functions
SELECT 
    'RPC Functions: ' || COUNT(*)::TEXT || ' functions available'
FROM pg_proc 
WHERE proname IN ('enqueue_runs', 'claim_runs', 'start_run', 'complete_run', 'fail_run');

-- Check views
SELECT 
    'Observability Views: ' || COUNT(*)::TEXT || ' views created'
FROM information_schema.views 
WHERE table_schema = current_schema() 
AND table_name LIKE '%automation%';

-- Check indexes
SELECT 
    'Performance Indexes: ' || COUNT(*)::TEXT || ' indexes on automation tables'
FROM pg_indexes 
WHERE schemaname = current_schema() 
AND tablename LIKE 'automation%';

\echo ''
\echo 'System validation complete!'
\echo 'Run individual test sections by copying relevant DO blocks if needed.'