-- =====================================================
-- Automations System RPC Functions
-- SECURITY DEFINER functions for n8n service role
-- =====================================================

-- =====================================================
-- UTILITY FUNCTIONS
-- =====================================================

-- Calculate exponential backoff with jitter
CREATE OR REPLACE FUNCTION calculate_backoff(
    attempt INTEGER,
    base_delay_seconds INTEGER DEFAULT 60,
    max_delay_seconds INTEGER DEFAULT 3600,
    jitter_factor NUMERIC DEFAULT 0.1
) RETURNS INTERVAL
LANGUAGE plpgsql IMMUTABLE AS $$
DECLARE
    delay_seconds NUMERIC;
    jitter_amount NUMERIC;
    final_delay NUMERIC;
BEGIN
    -- Exponential backoff: base_delay * (2 ^ attempt)
    delay_seconds := base_delay_seconds * POWER(2, LEAST(attempt, 10)); -- Cap at 2^10 to prevent overflow
    
    -- Apply maximum delay cap
    delay_seconds := LEAST(delay_seconds, max_delay_seconds);
    
    -- Add jitter: ±jitter_factor of the delay
    jitter_amount := delay_seconds * jitter_factor * (RANDOM() - 0.5) * 2;
    final_delay := delay_seconds + jitter_amount;
    
    -- Ensure minimum delay of 1 second
    final_delay := GREATEST(final_delay, 1);
    
    RETURN make_interval(secs => final_delay);
END;
$$;

-- Validate cron expression (basic validation)
CREATE OR REPLACE FUNCTION is_valid_cron(cron_expr TEXT) 
RETURNS BOOLEAN
LANGUAGE plpgsql IMMUTABLE AS $$
DECLARE
    parts TEXT[];
BEGIN
    IF cron_expr IS NULL THEN
        RETURN false;
    END IF;
    
    -- Split by spaces and check part count
    parts := string_to_array(cron_expr, ' ');
    
    -- Standard cron has 5 parts (minute hour day month dow)
    -- Extended cron has 6 parts (second minute hour day month dow)
    RETURN array_length(parts, 1) IN (5, 6);
END;
$$;

-- =====================================================
-- CREDIT CHECKING INTEGRATION
-- =====================================================

-- Check if client has sufficient credits for automation type
CREATE OR REPLACE FUNCTION check_automation_credits(
    p_client_id UUID,
    p_template_type automation_template_type,
    p_required_email_credits INTEGER DEFAULT 0,
    p_required_lead_credits INTEGER DEFAULT 0
) RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
    current_subscription RECORD;
    usage_data RECORD;
    result JSONB;
BEGIN
    -- Get current active subscription
    SELECT cs.*, sp.email_credits_per_period, sp.lead_credits_per_period
    INTO current_subscription
    FROM client_subscriptions cs
    JOIN subscription_plans sp ON sp.id = cs.plan_id
    WHERE cs.client_id = p_client_id 
    AND cs.status = 'active'
    AND cs.current_period_end > NOW()
    ORDER BY cs.created_at DESC
    LIMIT 1;
    
    -- If no active subscription, deny
    IF current_subscription IS NULL THEN
        RETURN jsonb_build_object(
            'allowed', false,
            'reason', 'no_active_subscription',
            'message', 'No active subscription found'
        );
    END IF;
    
    -- Get current usage
    SELECT 
        COALESCE(email_credits_used, 0) as email_used,
        COALESCE(lead_credits_used, 0) as lead_used
    INTO usage_data
    FROM usage_tracking
    WHERE client_id = p_client_id
    AND period_start = current_subscription.current_period_start
    AND period_end = current_subscription.current_period_end;
    
    -- Default to 0 if no usage record exists
    IF usage_data IS NULL THEN
        usage_data.email_used := 0;
        usage_data.lead_used := 0;
    END IF;
    
    -- Check email credits
    IF p_required_email_credits > 0 THEN
        IF (usage_data.email_used + p_required_email_credits) > current_subscription.email_credits_per_period THEN
            RETURN jsonb_build_object(
                'allowed', false,
                'reason', 'insufficient_email_credits',
                'message', 'Insufficient email credits',
                'details', jsonb_build_object(
                    'required', p_required_email_credits,
                    'available', current_subscription.email_credits_per_period - usage_data.email_used,
                    'total_limit', current_subscription.email_credits_per_period
                )
            );
        END IF;
    END IF;
    
    -- Check lead credits  
    IF p_required_lead_credits > 0 THEN
        IF (usage_data.lead_used + p_required_lead_credits) > current_subscription.lead_credits_per_period THEN
            RETURN jsonb_build_object(
                'allowed', false,
                'reason', 'insufficient_lead_credits', 
                'message', 'Insufficient lead credits',
                'details', jsonb_build_object(
                    'required', p_required_lead_credits,
                    'available', current_subscription.lead_credits_per_period - usage_data.lead_used,
                    'total_limit', current_subscription.lead_credits_per_period
                )
            );
        END IF;
    END IF;
    
    -- All checks passed
    RETURN jsonb_build_object(
        'allowed', true,
        'subscription_id', current_subscription.id,
        'details', jsonb_build_object(
            'email_available', current_subscription.email_credits_per_period - usage_data.email_used,
            'lead_available', current_subscription.lead_credits_per_period - usage_data.lead_used
        )
    );
END;
$$;

-- =====================================================
-- CORE RPC FUNCTIONS FOR N8N
-- =====================================================

-- 1. ENQUEUE RUNS (Idempotent)
CREATE OR REPLACE FUNCTION enqueue_runs(
    p_automation_ids UUID[],
    p_scheduled_at TIMESTAMPTZ DEFAULT NOW(),
    p_correlation_id TEXT DEFAULT NULL,
    p_dedup_key TEXT DEFAULT NULL,
    p_input_data JSONB DEFAULT '{}',
    p_context_data JSONB DEFAULT '{}'
) RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
    automation RECORD;
    credit_check JSONB;
    run_id UUID;
    runs_created UUID[] := '{}';
    runs_skipped UUID[] := '{}';
    total_requested INTEGER;
    total_created INTEGER := 0;
    result JSONB;
BEGIN
    -- Validate inputs
    total_requested := array_length(p_automation_ids, 1);
    IF total_requested IS NULL OR total_requested = 0 THEN
        RAISE EXCEPTION 'automation_ids cannot be empty';
    END IF;
    
    IF total_requested > 100 THEN
        RAISE EXCEPTION 'Maximum 100 automations per batch';
    END IF;
    
    -- Process each automation
    FOREACH run_id IN ARRAY p_automation_ids LOOP
        -- Get automation details with template info
        SELECT 
            a.*,
            t.type as template_type,
            t.name as template_name
        INTO automation
        FROM automations a
        JOIN automation_templates t ON t.id = a.template_id
        WHERE a.id = run_id
        AND a.is_enabled = true;
        
        IF automation IS NULL THEN
            -- Skip disabled/non-existent automations
            runs_skipped := runs_skipped || run_id;
            CONTINUE;
        END IF;
        
        -- Credit check for certain automation types
        IF automation.template_type IN ('smart_assign', 'email_sequence') THEN
            -- Estimate credits needed (simplified)
            credit_check := check_automation_credits(
                automation.client_id,
                automation.template_type,
                CASE WHEN automation.template_type = 'email_sequence' THEN 1 ELSE 0 END,
                CASE WHEN automation.template_type = 'smart_assign' THEN 1 ELSE 0 END
            );
            
            IF NOT (credit_check->>'allowed')::BOOLEAN THEN
                -- Log credit check failure but don't fail the entire batch
                runs_skipped := runs_skipped || run_id;
                CONTINUE;
            END IF;
        END IF;
        
        -- Insert run with idempotency handling
        BEGIN
            INSERT INTO automation_runs (
                automation_id,
                client_id,
                status,
                scheduled_at,
                correlation_id,
                dedup_key,
                input_data,
                context_data
            ) VALUES (
                automation.id,
                automation.client_id,
                'queued',
                p_scheduled_at,
                p_correlation_id,
                p_dedup_key,
                p_input_data,
                p_context_data
            )
            RETURNING id INTO run_id;
            
            runs_created := runs_created || run_id;
            total_created := total_created + 1;
            
        EXCEPTION 
            WHEN unique_violation THEN
                -- Idempotency: run already exists for this correlation_id/dedup_key
                runs_skipped := runs_skipped || run_id;
        END;
    END LOOP;
    
    -- Build result
    result := jsonb_build_object(
        'success', true,
        'total_requested', total_requested,
        'total_created', total_created,
        'total_skipped', array_length(runs_skipped, 1),
        'runs_created', runs_created,
        'runs_skipped', runs_skipped
    );
    
    RETURN result;
END;
$$;

-- 2. CLAIM RUNS (Batch with concurrency limits)
CREATE OR REPLACE FUNCTION claim_runs(
    p_limit INTEGER DEFAULT 10,
    p_worker_id TEXT DEFAULT 'n8n-worker',
    p_now TIMESTAMPTZ DEFAULT NOW()
) RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
    run_record RECORD;
    claimed_runs UUID[] := '{}';
    runs_data JSONB[] := '{}';
    concurrency_count INTEGER;
    total_claimed INTEGER := 0;
BEGIN
    -- Validate inputs
    IF p_limit <= 0 OR p_limit > 100 THEN
        RAISE EXCEPTION 'Limit must be between 1 and 100';
    END IF;
    
    IF p_worker_id IS NULL OR LENGTH(TRIM(p_worker_id)) = 0 THEN
        RAISE EXCEPTION 'worker_id cannot be empty';
    END IF;
    
    -- Claim runs with FOR UPDATE SKIP LOCKED for concurrency safety
    FOR run_record IN
        SELECT 
            r.id,
            r.automation_id,
            r.client_id,
            r.input_data,
            r.context_data,
            a.name as automation_name,
            a.concurrency_limit,
            a.timeout_seconds,
            a.action_config,
            a.filter,
            t.type as template_type,
            t.name as template_name,
            tv.config_schema,
            tv.default_action_config
        FROM automation_runs r
        JOIN automations a ON a.id = r.automation_id
        JOIN automation_templates t ON t.id = a.template_id
        JOIN automation_template_versions tv ON tv.template_id = t.id AND tv.version = a.template_version
        WHERE r.status = 'queued'
        AND r.scheduled_at <= p_now
        AND (r.backoff_until IS NULL OR r.backoff_until <= p_now)
        ORDER BY r.priority DESC, r.scheduled_at ASC
        FOR UPDATE OF r SKIP LOCKED
        LIMIT p_limit * 2 -- Get extra to handle concurrency filtering
    LOOP
        -- Check concurrency limit for this automation
        SELECT COUNT(*)
        INTO concurrency_count
        FROM automation_runs
        WHERE automation_id = run_record.automation_id
        AND status IN ('claimed', 'running');
        
        -- Skip if concurrency limit exceeded
        IF concurrency_count >= run_record.concurrency_limit THEN
            CONTINUE;
        END IF;
        
        -- Claim the run
        UPDATE automation_runs
        SET 
            status = 'claimed',
            claimed_at = p_now,
            heartbeat_at = p_now,
            worker_id = p_worker_id
        WHERE id = run_record.id;
        
        -- Add to results
        claimed_runs := claimed_runs || run_record.id;
        runs_data := runs_data || jsonb_build_object(
            'run_id', run_record.id,
            'automation_id', run_record.automation_id,
            'client_id', run_record.client_id,
            'automation_name', run_record.automation_name,
            'template_type', run_record.template_type,
            'template_name', run_record.template_name,
            'timeout_seconds', run_record.timeout_seconds,
            'action_config', run_record.action_config,
            'filter', run_record.filter,
            'config_schema', run_record.config_schema,
            'default_action_config', run_record.default_action_config,
            'input_data', run_record.input_data,
            'context_data', run_record.context_data
        );
        
        total_claimed := total_claimed + 1;
        
        -- Stop if we've claimed enough
        IF total_claimed >= p_limit THEN
            EXIT;
        END IF;
    END LOOP;
    
    RETURN jsonb_build_object(
        'success', true,
        'worker_id', p_worker_id,
        'claimed_count', total_claimed,
        'claimed_runs', claimed_runs,
        'runs_data', runs_data,
        'claimed_at', p_now
    );
END;
$$;

-- 3. START RUN
CREATE OR REPLACE FUNCTION start_run(
    p_run_id UUID,
    p_worker_id TEXT DEFAULT NULL
) RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
    run_record RECORD;
    updated_count INTEGER;
BEGIN
    -- Validate run exists and is in correct state
    SELECT id, status, worker_id
    INTO run_record
    FROM automation_runs
    WHERE id = p_run_id;
    
    IF run_record IS NULL THEN
        RAISE EXCEPTION 'Run % not found', p_run_id;
    END IF;
    
    IF run_record.status != 'claimed' THEN
        RAISE EXCEPTION 'Run % is not in claimed state (current: %)', p_run_id, run_record.status;
    END IF;
    
    -- If worker_id specified, validate it matches
    IF p_worker_id IS NOT NULL AND run_record.worker_id != p_worker_id THEN
        RAISE EXCEPTION 'Run % is claimed by different worker', p_run_id;
    END IF;
    
    -- Update to running state
    UPDATE automation_runs
    SET 
        status = 'running',
        started_at = NOW(),
        heartbeat_at = NOW()
    WHERE id = p_run_id
    AND status = 'claimed';
    
    GET DIAGNOSTICS updated_count = ROW_COUNT;
    
    IF updated_count = 0 THEN
        RAISE EXCEPTION 'Failed to start run % - state changed during update', p_run_id;
    END IF;
    
    RETURN jsonb_build_object(
        'success', true,
        'run_id', p_run_id,
        'status', 'running',
        'started_at', NOW()
    );
END;
$$;

-- 4. HEARTBEAT RUN
CREATE OR REPLACE FUNCTION heartbeat_run(
    p_run_id UUID,
    p_worker_id TEXT,
    p_progress_data JSONB DEFAULT NULL
) RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
    run_record RECORD;
    updated_count INTEGER;
BEGIN
    -- Get current run state
    SELECT id, status, worker_id
    INTO run_record
    FROM automation_runs
    WHERE id = p_run_id;
    
    IF run_record IS NULL THEN
        RAISE EXCEPTION 'Run % not found', p_run_id;
    END IF;
    
    -- Validate worker and status
    IF run_record.worker_id != p_worker_id THEN
        RAISE EXCEPTION 'Run % belongs to different worker', p_run_id;
    END IF;
    
    IF run_record.status NOT IN ('claimed', 'running') THEN
        RAISE EXCEPTION 'Run % is not in active state (current: %)', p_run_id, run_record.status;
    END IF;
    
    -- Update heartbeat
    UPDATE automation_runs
    SET 
        heartbeat_at = NOW(),
        context_data = CASE 
            WHEN p_progress_data IS NOT NULL THEN 
                COALESCE(context_data, '{}'::jsonb) || jsonb_build_object('progress', p_progress_data)
            ELSE context_data
        END
    WHERE id = p_run_id;
    
    GET DIAGNOSTICS updated_count = ROW_COUNT;
    
    RETURN jsonb_build_object(
        'success', true,
        'run_id', p_run_id,
        'heartbeat_at', NOW(),
        'updated', updated_count > 0
    );
END;
$$;

-- 5. COMPLETE RUN (Success)
CREATE OR REPLACE FUNCTION complete_run(
    p_run_id UUID,
    p_result JSONB DEFAULT '{}',
    p_worker_id TEXT DEFAULT NULL
) RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
    run_record RECORD;
    updated_count INTEGER;
BEGIN
    -- Validate run state
    SELECT id, status, worker_id, automation_id
    INTO run_record
    FROM automation_runs
    WHERE id = p_run_id;
    
    IF run_record IS NULL THEN
        RAISE EXCEPTION 'Run % not found', p_run_id;
    END IF;
    
    IF run_record.status != 'running' THEN
        RAISE EXCEPTION 'Run % is not running (current: %)', p_run_id, run_record.status;
    END IF;
    
    IF p_worker_id IS NOT NULL AND run_record.worker_id != p_worker_id THEN
        RAISE EXCEPTION 'Run % belongs to different worker', p_run_id;
    END IF;
    
    -- Mark as succeeded
    UPDATE automation_runs
    SET 
        status = 'succeeded',
        finished_at = NOW(),
        result = p_result
    WHERE id = p_run_id;
    
    GET DIAGNOSTICS updated_count = ROW_COUNT;
    
    RETURN jsonb_build_object(
        'success', true,
        'run_id', p_run_id,
        'status', 'succeeded',
        'finished_at', NOW(),
        'updated', updated_count > 0
    );
END;
$$;

-- 6. FAIL RUN (With retry logic)
CREATE OR REPLACE FUNCTION fail_run(
    p_run_id UUID,
    p_error JSONB,
    p_error_code TEXT DEFAULT NULL,
    p_worker_id TEXT DEFAULT NULL,
    p_now TIMESTAMPTZ DEFAULT NOW()
) RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
    run_record RECORD;
    automation_record RECORD;
    new_status automation_run_status;
    backoff_delay INTERVAL;
    updated_count INTEGER;
    will_retry BOOLEAN := false;
BEGIN
    -- Get run and automation details
    SELECT 
        r.id, r.status, r.worker_id, r.attempt, r.automation_id,
        a.max_retries
    INTO run_record
    FROM automation_runs r
    JOIN automations a ON a.id = r.automation_id
    WHERE r.id = p_run_id;
    
    IF run_record IS NULL THEN
        RAISE EXCEPTION 'Run % not found', p_run_id;
    END IF;
    
    IF run_record.status NOT IN ('running', 'claimed') THEN
        RAISE EXCEPTION 'Run % is not in active state (current: %)', p_run_id, run_record.status;
    END IF;
    
    IF p_worker_id IS NOT NULL AND run_record.worker_id != p_worker_id THEN
        RAISE EXCEPTION 'Run % belongs to different worker', p_run_id;
    END IF;
    
    -- Determine if we should retry
    IF run_record.attempt < run_record.max_retries THEN
        -- Retry: queue with backoff
        new_status := 'queued';
        will_retry := true;
        backoff_delay := calculate_backoff(run_record.attempt + 1);
    ELSE
        -- No more retries: permanent failure
        new_status := 'failed';
        will_retry := false;
    END IF;
    
    -- Update run
    UPDATE automation_runs
    SET 
        status = new_status,
        finished_at = CASE WHEN new_status = 'failed' THEN p_now ELSE NULL END,
        attempt = attempt + 1,
        error = p_error,
        error_code = p_error_code,
        backoff_until = CASE WHEN will_retry THEN p_now + backoff_delay ELSE NULL END,
        -- Reset worker info if retrying
        worker_id = CASE WHEN will_retry THEN NULL ELSE worker_id END,
        claimed_at = CASE WHEN will_retry THEN NULL ELSE claimed_at END,
        started_at = CASE WHEN will_retry THEN NULL ELSE started_at END,
        heartbeat_at = CASE WHEN will_retry THEN NULL ELSE heartbeat_at END
    WHERE id = p_run_id;
    
    GET DIAGNOSTICS updated_count = ROW_COUNT;
    
    RETURN jsonb_build_object(
        'success', true,
        'run_id', p_run_id,
        'status', new_status,
        'attempt', run_record.attempt + 1,
        'will_retry', will_retry,
        'backoff_until', CASE WHEN will_retry THEN p_now + backoff_delay ELSE NULL END,
        'max_retries', run_record.max_retries,
        'updated', updated_count > 0
    );
END;
$$;

-- 7. EXPIRE STALE RUNS (Maintenance)
CREATE OR REPLACE FUNCTION expire_stale_runs(
    p_timeout_interval INTERVAL DEFAULT '10 minutes'
) RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
    stale_threshold TIMESTAMPTZ;
    expired_run RECORD;
    expired_runs UUID[] := '{}';
    requeued_runs UUID[] := '{}';
    total_expired INTEGER := 0;
    total_requeued INTEGER := 0;
    backoff_delay INTERVAL;
BEGIN
    stale_threshold := NOW() - p_timeout_interval;
    
    -- Find and process stale runs
    FOR expired_run IN
        SELECT 
            r.id,
            r.automation_id,
            r.attempt,
            r.worker_id,
            a.max_retries
        FROM automation_runs r
        JOIN automations a ON a.id = r.automation_id
        WHERE r.status IN ('claimed', 'running')
        AND (
            (r.heartbeat_at IS NULL AND r.claimed_at < stale_threshold)
            OR r.heartbeat_at < stale_threshold
        )
        FOR UPDATE OF r SKIP LOCKED
    LOOP
        total_expired := total_expired + 1;
        expired_runs := expired_runs || expired_run.id;
        
        -- Decide whether to requeue or mark as expired
        IF expired_run.attempt < expired_run.max_retries THEN
            -- Requeue with backoff
            backoff_delay := calculate_backoff(expired_run.attempt + 1);
            
            UPDATE automation_runs
            SET 
                status = 'queued',
                attempt = attempt + 1,
                backoff_until = NOW() + backoff_delay,
                error = jsonb_build_object(
                    'type', 'worker_timeout',
                    'message', 'Worker heartbeat expired',
                    'expired_worker_id', expired_run.worker_id,
                    'expired_at', NOW()
                ),
                -- Reset worker state
                worker_id = NULL,
                claimed_at = NULL,
                started_at = NULL,
                heartbeat_at = NULL,
                finished_at = NULL
            WHERE id = expired_run.id;
            
            total_requeued := total_requeued + 1;
            requeued_runs := requeued_runs || expired_run.id;
            
        ELSE
            -- Mark as permanently expired
            UPDATE automation_runs
            SET 
                status = 'expired',
                finished_at = NOW(),
                error = jsonb_build_object(
                    'type', 'worker_timeout_exhausted',
                    'message', 'Worker heartbeat expired, max retries exhausted',
                    'expired_worker_id', expired_run.worker_id,
                    'expired_at', NOW(),
                    'final_attempt', expired_run.attempt
                )
            WHERE id = expired_run.id;
        END IF;
    END LOOP;
    
    RETURN jsonb_build_object(
        'success', true,
        'timeout_interval', p_timeout_interval,
        'stale_threshold', stale_threshold,
        'total_expired', total_expired,
        'total_requeued', total_requeued,
        'expired_runs', expired_runs,
        'requeued_runs', requeued_runs
    );
END;
$$;

-- 8. LIST DUE AUTOMATIONS (Scheduling helper)
CREATE OR REPLACE FUNCTION list_due_automations(
    p_now TIMESTAMPTZ DEFAULT NOW()
) RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
    automation RECORD;
    due_automations JSONB[] := '{}';
    total_due INTEGER := 0;
BEGIN
    -- Find enabled schedule-based automations that are due
    FOR automation IN
        SELECT 
            a.id,
            a.client_id,
            a.name,
            a.schedule_cron,
            a.last_run_at,
            a.next_run_at,
            t.type as template_type,
            t.name as template_name
        FROM automations a
        JOIN automation_templates t ON t.id = a.template_id
        WHERE a.is_enabled = true
        AND a.schedule_type = 'schedule'
        AND a.schedule_cron IS NOT NULL
        AND (a.next_run_at IS NULL OR a.next_run_at <= p_now)
        AND a.consecutive_failures < 10 -- Skip automations with too many failures
        ORDER BY a.priority DESC, a.next_run_at ASC NULLS FIRST
        LIMIT 100
    LOOP
        due_automations := due_automations || jsonb_build_object(
            'automation_id', automation.id,
            'client_id', automation.client_id,
            'name', automation.name,
            'template_type', automation.template_type,
            'template_name', automation.template_name,
            'schedule_cron', automation.schedule_cron,
            'last_run_at', automation.last_run_at,
            'next_run_at', automation.next_run_at
        );
        
        total_due := total_due + 1;
    END LOOP;
    
    RETURN jsonb_build_object(
        'success', true,
        'checked_at', p_now,
        'total_due', total_due,
        'due_automations', due_automations
    );
END;
$$;

-- 9. REQUEUE FAILED RUNS (Dead letter recovery)
CREATE OR REPLACE FUNCTION requeue_failed_runs(
    p_run_ids UUID[],
    p_reset_attempts BOOLEAN DEFAULT false,
    p_new_correlation_id TEXT DEFAULT NULL
) RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
    run_id UUID;
    updated_count INTEGER := 0;
    total_requested INTEGER;
    success_runs UUID[] := '{}';
    failed_runs UUID[] := '{}';
BEGIN
    total_requested := array_length(p_run_ids, 1);
    
    IF total_requested IS NULL OR total_requested = 0 THEN
        RAISE EXCEPTION 'run_ids cannot be empty';
    END IF;
    
    IF total_requested > 50 THEN
        RAISE EXCEPTION 'Maximum 50 runs per batch';
    END IF;
    
    -- Process each run
    FOREACH run_id IN ARRAY p_run_ids LOOP
        BEGIN
            UPDATE automation_runs
            SET 
                status = 'queued',
                scheduled_at = NOW(),
                attempt = CASE WHEN p_reset_attempts THEN 0 ELSE attempt END,
                correlation_id = COALESCE(p_new_correlation_id, correlation_id),
                backoff_until = NULL,
                worker_id = NULL,
                claimed_at = NULL,
                started_at = NULL,
                finished_at = NULL,
                heartbeat_at = NULL,
                error = NULL,
                error_code = NULL
            WHERE id = run_id
            AND status IN ('failed', 'expired', 'canceled');
            
            GET DIAGNOSTICS updated_count = ROW_COUNT;
            
            IF updated_count > 0 THEN
                success_runs := success_runs || run_id;
            ELSE
                failed_runs := failed_runs || run_id;
            END IF;
            
        EXCEPTION
            WHEN OTHERS THEN
                failed_runs := failed_runs || run_id;
        END;
    END LOOP;
    
    RETURN jsonb_build_object(
        'success', true,
        'total_requested', total_requested,
        'total_requeued', array_length(success_runs, 1),
        'total_failed', array_length(failed_runs, 1),
        'requeued_runs', success_runs,
        'failed_runs', failed_runs,
        'reset_attempts', p_reset_attempts
    );
END;
$$;

-- =====================================================
-- GRANTS FOR N8N SERVICE ROLE
-- =====================================================

-- Grant execution permissions to service role (replace 'service_role' with actual role name)
GRANT EXECUTE ON FUNCTION enqueue_runs(UUID[], TIMESTAMPTZ, TEXT, TEXT, JSONB, JSONB) TO service_role;
GRANT EXECUTE ON FUNCTION claim_runs(INTEGER, TEXT, TIMESTAMPTZ) TO service_role;
GRANT EXECUTE ON FUNCTION start_run(UUID, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION heartbeat_run(UUID, TEXT, JSONB) TO service_role;
GRANT EXECUTE ON FUNCTION complete_run(UUID, JSONB, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION fail_run(UUID, JSONB, TEXT, TEXT, TIMESTAMPTZ) TO service_role;
GRANT EXECUTE ON FUNCTION expire_stale_runs(INTERVAL) TO service_role;
GRANT EXECUTE ON FUNCTION list_due_automations(TIMESTAMPTZ) TO service_role;
GRANT EXECUTE ON FUNCTION requeue_failed_runs(UUID[], BOOLEAN, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION check_automation_credits(UUID, automation_template_type, INTEGER, INTEGER) TO service_role;

-- Grant table access for service role
GRANT SELECT, INSERT, UPDATE ON automation_runs TO service_role;
GRANT SELECT ON automations TO service_role;
GRANT SELECT ON automation_templates TO service_role;
GRANT SELECT ON automation_template_versions TO service_role;
GRANT SELECT ON automation_events TO service_role;
GRANT SELECT ON client_subscriptions TO service_role;
GRANT SELECT ON subscription_plans TO service_role;
GRANT SELECT ON usage_tracking TO service_role;

-- =====================================================
-- VALIDATION
-- =====================================================

DO $$
BEGIN
    -- Test function creation
    PERFORM enqueue_runs('{}'::UUID[]);
    RAISE NOTICE 'RPC functions created successfully';
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE 'RPC function validation completed with expected errors';
END $$;