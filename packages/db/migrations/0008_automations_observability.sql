-- =====================================================
-- Automations System Observability & Metrics
-- Views and materialized views for monitoring
-- =====================================================

-- =====================================================
-- AUTOMATION PERFORMANCE METRICS
-- =====================================================

-- Real-time automation status view
CREATE OR REPLACE VIEW automation_status AS
SELECT 
    a.id,
    a.client_id,
    a.name,
    a.is_enabled,
    a.schedule_type,
    a.priority,
    a.concurrency_limit,
    a.consecutive_failures,
    
    -- Template information
    t.type as template_type,
    t.name as template_name,
    
    -- Run statistics (last 30 days)
    COALESCE(stats.total_runs, 0) as total_runs_30d,
    COALESCE(stats.successful_runs, 0) as successful_runs_30d,
    COALESCE(stats.failed_runs, 0) as failed_runs_30d,
    COALESCE(stats.success_rate, 0) as success_rate_30d,
    COALESCE(stats.avg_duration_seconds, 0) as avg_duration_seconds_30d,
    
    -- Current state
    COALESCE(current.running_count, 0) as currently_running,
    COALESCE(current.queued_count, 0) as currently_queued,
    
    -- Timing information
    a.last_run_at,
    a.next_run_at,
    a.created_at,
    a.updated_at

FROM automations a
JOIN automation_templates t ON t.id = a.template_id
LEFT JOIN (
    -- 30-day statistics
    SELECT 
        automation_id,
        COUNT(*) as total_runs,
        COUNT(*) FILTER (WHERE status = 'succeeded') as successful_runs,
        COUNT(*) FILTER (WHERE status = 'failed') as failed_runs,
        ROUND(
            COUNT(*) FILTER (WHERE status = 'succeeded')::NUMERIC / 
            NULLIF(COUNT(*), 0) * 100, 
            2
        ) as success_rate,
        ROUND(
            EXTRACT(EPOCH FROM AVG(finished_at - started_at))::NUMERIC, 
            2
        ) as avg_duration_seconds
    FROM automation_runs
    WHERE created_at >= NOW() - INTERVAL '30 days'
    AND status IN ('succeeded', 'failed')
    GROUP BY automation_id
) stats ON stats.automation_id = a.id
LEFT JOIN (
    -- Current running/queued counts
    SELECT 
        automation_id,
        COUNT(*) FILTER (WHERE status = 'running') as running_count,
        COUNT(*) FILTER (WHERE status = 'queued') as queued_count
    FROM automation_runs
    WHERE status IN ('running', 'queued')
    GROUP BY automation_id
) current ON current.automation_id = a.id;

-- =====================================================
-- RUN METRICS BY STATUS
-- =====================================================

-- Detailed run metrics view
CREATE OR REPLACE VIEW automation_run_metrics AS
SELECT 
    ar.client_id,
    ar.automation_id,
    a.name as automation_name,
    t.type as template_type,
    
    -- Run details
    ar.id as run_id,
    ar.status,
    ar.attempt,
    ar.scheduled_at,
    ar.claimed_at,
    ar.started_at,
    ar.finished_at,
    ar.worker_id,
    ar.correlation_id,
    ar.error_code,
    
    -- Duration calculations
    CASE 
        WHEN ar.started_at IS NOT NULL AND ar.finished_at IS NOT NULL THEN
            EXTRACT(EPOCH FROM (ar.finished_at - ar.started_at))
        ELSE NULL
    END as duration_seconds,
    
    CASE 
        WHEN ar.started_at IS NOT NULL AND ar.status = 'running' THEN
            EXTRACT(EPOCH FROM (NOW() - ar.started_at))
        ELSE NULL
    END as current_duration_seconds,
    
    -- Queue time
    CASE 
        WHEN ar.claimed_at IS NOT NULL THEN
            EXTRACT(EPOCH FROM (ar.claimed_at - ar.scheduled_at))
        ELSE 
            EXTRACT(EPOCH FROM (NOW() - ar.scheduled_at))
    END as queue_time_seconds,
    
    -- Health indicators
    CASE 
        WHEN ar.status = 'running' AND ar.heartbeat_at < NOW() - INTERVAL '5 minutes' THEN 'stale'
        WHEN ar.status = 'queued' AND ar.scheduled_at < NOW() - INTERVAL '1 hour' THEN 'overdue'
        WHEN ar.status = 'failed' AND ar.attempt >= a.max_retries THEN 'exhausted'
        ELSE 'healthy'
    END as health_status,
    
    ar.created_at

FROM automation_runs ar
JOIN automations a ON a.id = ar.automation_id
JOIN automation_templates t ON t.id = a.template_id;

-- =====================================================
-- DEAD LETTER QUEUE VIEW
-- =====================================================

-- Failed and expired runs that need attention
CREATE OR REPLACE VIEW dead_letter_queue AS
SELECT 
    ar.id as run_id,
    ar.client_id,
    ar.automation_id,
    a.name as automation_name,
    t.type as template_type,
    t.name as template_name,
    
    ar.status,
    ar.attempt,
    ar.error,
    ar.error_code,
    ar.finished_at,
    ar.correlation_id,
    
    -- Priority for reprocessing (higher number = higher priority)
    CASE 
        WHEN ar.status = 'expired' THEN 10
        WHEN ar.status = 'failed' AND ar.error_code IN ('timeout', 'network_error') THEN 8
        WHEN ar.status = 'failed' AND ar.attempt <= 2 THEN 6
        WHEN ar.status = 'canceled' THEN 2
        ELSE 1
    END as requeue_priority,
    
    -- Days since failure
    EXTRACT(DAY FROM (NOW() - ar.finished_at)) as days_since_failure,
    
    ar.created_at

FROM automation_runs ar
JOIN automations a ON a.id = ar.automation_id
JOIN automation_templates t ON t.id = a.template_id
WHERE ar.status IN ('failed', 'expired', 'canceled')
AND ar.finished_at >= NOW() - INTERVAL '7 days' -- Only recent failures
ORDER BY requeue_priority DESC, ar.finished_at DESC;

-- =====================================================
-- CLIENT AUTOMATION SUMMARY
-- =====================================================

-- Per-client automation overview
CREATE OR REPLACE VIEW client_automation_summary AS
SELECT 
    c.id as client_id,
    c.company_name,
    c.domain,
    
    -- Automation counts
    COUNT(a.id) as total_automations,
    COUNT(a.id) FILTER (WHERE a.is_enabled = true) as enabled_automations,
    COUNT(a.id) FILTER (WHERE a.schedule_type = 'schedule') as scheduled_automations,
    COUNT(a.id) FILTER (WHERE a.schedule_type = 'event') as event_automations,
    
    -- Template type distribution
    COUNT(a.id) FILTER (WHERE t.type = 'smart_conversion') as smart_conversion_count,
    COUNT(a.id) FILTER (WHERE t.type = 'smart_assign') as smart_assign_count,
    COUNT(a.id) FILTER (WHERE t.type = 'email_sequence') as email_sequence_count,
    
    -- Recent activity (last 24 hours)
    COALESCE(recent.total_runs, 0) as runs_24h,
    COALESCE(recent.successful_runs, 0) as successful_runs_24h,
    COALESCE(recent.failed_runs, 0) as failed_runs_24h,
    COALESCE(recent.currently_running, 0) as currently_running,
    
    -- Health indicators
    COUNT(a.id) FILTER (WHERE a.consecutive_failures >= 5) as unhealthy_automations,
    
    c.created_at as client_created_at

FROM clients c
LEFT JOIN automations a ON a.client_id = c.id
LEFT JOIN automation_templates t ON t.id = a.template_id
LEFT JOIN (
    -- 24-hour run statistics per client
    SELECT 
        client_id,
        COUNT(*) as total_runs,
        COUNT(*) FILTER (WHERE status = 'succeeded') as successful_runs,
        COUNT(*) FILTER (WHERE status = 'failed') as failed_runs,
        COUNT(*) FILTER (WHERE status = 'running') as currently_running
    FROM automation_runs
    WHERE created_at >= NOW() - INTERVAL '24 hours'
    GROUP BY client_id
) recent ON recent.client_id = c.id
GROUP BY c.id, c.company_name, c.domain, c.created_at, recent.total_runs, recent.successful_runs, recent.failed_runs, recent.currently_running;

-- =====================================================
-- WORKER PERFORMANCE METRICS
-- =====================================================

-- Worker performance and health tracking
CREATE OR REPLACE VIEW worker_metrics AS
SELECT 
    worker_id,
    
    -- Current workload
    COUNT(*) FILTER (WHERE status = 'running') as currently_running,
    COUNT(*) FILTER (WHERE status = 'claimed') as currently_claimed,
    
    -- 24-hour statistics
    COUNT(*) FILTER (
        WHERE status IN ('succeeded', 'failed') 
        AND finished_at >= NOW() - INTERVAL '24 hours'
    ) as completed_24h,
    
    COUNT(*) FILTER (
        WHERE status = 'succeeded' 
        AND finished_at >= NOW() - INTERVAL '24 hours'
    ) as successful_24h,
    
    -- Performance metrics
    ROUND(
        AVG(EXTRACT(EPOCH FROM (finished_at - started_at))) FILTER (
            WHERE status = 'succeeded' 
            AND finished_at >= NOW() - INTERVAL '24 hours'
            AND started_at IS NOT NULL
        ), 2
    ) as avg_success_duration_seconds_24h,
    
    -- Reliability metrics
    MAX(heartbeat_at) as last_heartbeat,
    COUNT(*) FILTER (WHERE status = 'expired') as expired_runs_total,
    
    -- Activity timeline
    MIN(claimed_at) FILTER (WHERE claimed_at >= NOW() - INTERVAL '24 hours') as first_claim_24h,
    MAX(finished_at) FILTER (WHERE finished_at >= NOW() - INTERVAL '24 hours') as last_completion_24h

FROM automation_runs
WHERE worker_id IS NOT NULL
GROUP BY worker_id
HAVING COUNT(*) > 0
ORDER BY currently_running DESC, successful_24h DESC;

-- =====================================================
-- MATERIALIZED VIEWS FOR PERFORMANCE
-- =====================================================

-- Hourly automation metrics (materialized for performance)
CREATE MATERIALIZED VIEW IF NOT EXISTS automation_metrics_hourly AS
SELECT 
    date_trunc('hour', ar.created_at) as hour,
    ar.client_id,
    ar.automation_id,
    a.name as automation_name,
    t.type as template_type,
    
    -- Run counts
    COUNT(*) as total_runs,
    COUNT(*) FILTER (WHERE ar.status = 'succeeded') as successful_runs,
    COUNT(*) FILTER (WHERE ar.status = 'failed') as failed_runs,
    COUNT(*) FILTER (WHERE ar.status = 'expired') as expired_runs,
    
    -- Performance metrics
    ROUND(AVG(EXTRACT(EPOCH FROM (ar.finished_at - ar.started_at))) FILTER (
        WHERE ar.status = 'succeeded' AND ar.started_at IS NOT NULL
    ), 2) as avg_duration_seconds,
    
    ROUND(PERCENTILE_CONT(0.95) WITHIN GROUP (
        ORDER BY EXTRACT(EPOCH FROM (ar.finished_at - ar.started_at))
    ) FILTER (
        WHERE ar.status = 'succeeded' AND ar.started_at IS NOT NULL
    ), 2) as p95_duration_seconds,
    
    -- Queue metrics
    ROUND(AVG(EXTRACT(EPOCH FROM (ar.claimed_at - ar.scheduled_at))) FILTER (
        WHERE ar.claimed_at IS NOT NULL
    ), 2) as avg_queue_time_seconds

FROM automation_runs ar
JOIN automations a ON a.id = ar.automation_id
JOIN automation_templates t ON t.id = a.template_id
WHERE ar.created_at >= NOW() - INTERVAL '7 days'
GROUP BY 
    date_trunc('hour', ar.created_at),
    ar.client_id,
    ar.automation_id,
    a.name,
    t.type;

-- Create unique index for materialized view refresh
CREATE UNIQUE INDEX IF NOT EXISTS idx_automation_metrics_hourly_unique
    ON automation_metrics_hourly (hour, client_id, automation_id);

-- =====================================================
-- SYSTEM HEALTH DASHBOARD VIEW
-- =====================================================

-- Overall system health metrics
CREATE OR REPLACE VIEW system_health_dashboard AS
SELECT 
    -- Current timestamp
    NOW() as checked_at,
    
    -- Overall statistics
    (SELECT COUNT(*) FROM automations WHERE is_enabled = true) as total_enabled_automations,
    (SELECT COUNT(DISTINCT client_id) FROM automations WHERE is_enabled = true) as active_clients,
    
    -- Queue statistics
    (SELECT COUNT(*) FROM automation_runs WHERE status = 'queued') as queued_runs,
    (SELECT COUNT(*) FROM automation_runs WHERE status = 'running') as running_runs,
    (SELECT COUNT(*) FROM automation_runs WHERE status = 'claimed') as claimed_runs,
    
    -- Health indicators
    (SELECT COUNT(*) FROM automation_runs 
     WHERE status = 'running' AND heartbeat_at < NOW() - INTERVAL '10 minutes'
    ) as stale_runs,
    
    (SELECT COUNT(*) FROM automation_runs 
     WHERE status = 'queued' AND scheduled_at < NOW() - INTERVAL '1 hour'
    ) as overdue_runs,
    
    -- Performance metrics (last hour)
    (SELECT COUNT(*) FROM automation_runs 
     WHERE status = 'succeeded' AND finished_at >= NOW() - INTERVAL '1 hour'
    ) as successful_runs_1h,
    
    (SELECT COUNT(*) FROM automation_runs 
     WHERE status = 'failed' AND finished_at >= NOW() - INTERVAL '1 hour'
    ) as failed_runs_1h,
    
    -- Worker statistics
    (SELECT COUNT(DISTINCT worker_id) FROM automation_runs 
     WHERE status IN ('running', 'claimed') AND worker_id IS NOT NULL
    ) as active_workers,
    
    (SELECT COUNT(DISTINCT worker_id) FROM automation_runs 
     WHERE heartbeat_at >= NOW() - INTERVAL '5 minutes' AND worker_id IS NOT NULL
    ) as healthy_workers,
    
    -- Dead letter queue
    (SELECT COUNT(*) FROM automation_runs 
     WHERE status IN ('failed', 'expired') AND finished_at >= NOW() - INTERVAL '24 hours'
    ) as dead_letter_count_24h;

-- =====================================================
-- AUTOMATION HEALTH CHECK FUNCTIONS
-- =====================================================

-- Function to get automation health details
CREATE OR REPLACE FUNCTION get_automation_health(p_automation_id UUID DEFAULT NULL)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
    health_data JSONB;
    automation_data RECORD;
BEGIN
    -- If specific automation requested
    IF p_automation_id IS NOT NULL THEN
        SELECT 
            a.id,
            a.name,
            a.is_enabled,
            a.consecutive_failures,
            a.last_run_at,
            a.next_run_at,
            t.type as template_type,
            
            -- Recent statistics
            COUNT(ar.id) FILTER (WHERE ar.created_at >= NOW() - INTERVAL '24 hours') as runs_24h,
            COUNT(ar.id) FILTER (WHERE ar.status = 'succeeded' AND ar.created_at >= NOW() - INTERVAL '24 hours') as success_24h,
            COUNT(ar.id) FILTER (WHERE ar.status = 'failed' AND ar.created_at >= NOW() - INTERVAL '24 hours') as failed_24h,
            COUNT(ar.id) FILTER (WHERE ar.status = 'running') as currently_running,
            
            -- Health score (0-100)
            CASE 
                WHEN a.consecutive_failures >= 10 THEN 0
                WHEN a.consecutive_failures >= 5 THEN 25
                WHEN COUNT(ar.id) FILTER (WHERE ar.status = 'failed' AND ar.created_at >= NOW() - INTERVAL '24 hours') >= 5 THEN 50
                WHEN a.last_run_at < NOW() - INTERVAL '7 days' THEN 60
                ELSE 100
            END as health_score
            
        INTO automation_data
        FROM automations a
        JOIN automation_templates t ON t.id = a.template_id
        LEFT JOIN automation_runs ar ON ar.automation_id = a.id
        WHERE a.id = p_automation_id
        GROUP BY a.id, a.name, a.is_enabled, a.consecutive_failures, a.last_run_at, a.next_run_at, t.type;
        
        IF automation_data IS NULL THEN
            RETURN jsonb_build_object('error', 'Automation not found');
        END IF;
        
        RETURN jsonb_build_object(
            'automation_id', automation_data.id,
            'name', automation_data.name,
            'template_type', automation_data.template_type,
            'is_enabled', automation_data.is_enabled,
            'health_score', automation_data.health_score,
            'consecutive_failures', automation_data.consecutive_failures,
            'last_run_at', automation_data.last_run_at,
            'next_run_at', automation_data.next_run_at,
            'runs_24h', automation_data.runs_24h,
            'success_24h', automation_data.success_24h,
            'failed_24h', automation_data.failed_24h,
            'currently_running', automation_data.currently_running
        );
    ELSE
        -- System-wide health
        SELECT jsonb_build_object(
            'timestamp', NOW(),
            'total_automations', COUNT(*),
            'enabled_automations', COUNT(*) FILTER (WHERE is_enabled = true),
            'healthy_automations', COUNT(*) FILTER (WHERE consecutive_failures < 5),
            'unhealthy_automations', COUNT(*) FILTER (WHERE consecutive_failures >= 5),
            'disabled_automations', COUNT(*) FILTER (WHERE is_enabled = false)
        )
        INTO health_data
        FROM automations;
        
        RETURN health_data;
    END IF;
END;
$$;

-- =====================================================
-- REFRESH FUNCTIONS FOR MATERIALIZED VIEWS
-- =====================================================

-- Function to refresh materialized views
CREATE OR REPLACE FUNCTION refresh_automation_metrics()
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
    REFRESH MATERIALIZED VIEW CONCURRENTLY automation_metrics_hourly;
END;
$$;

-- Grant access to observability functions
GRANT EXECUTE ON FUNCTION get_automation_health(UUID) TO service_role;
GRANT EXECUTE ON FUNCTION refresh_automation_metrics() TO service_role;

-- Grant SELECT access to views for application users
GRANT SELECT ON automation_status TO authenticated;
GRANT SELECT ON automation_run_metrics TO authenticated;
GRANT SELECT ON dead_letter_queue TO authenticated;  
GRANT SELECT ON client_automation_summary TO authenticated;
GRANT SELECT ON worker_metrics TO service_role; -- Workers metrics only for service role
GRANT SELECT ON automation_metrics_hourly TO authenticated;
GRANT SELECT ON system_health_dashboard TO service_role;

-- =====================================================
-- VALIDATION
-- =====================================================

DO $$
DECLARE
    view_count INTEGER;
BEGIN
    -- Check that views were created
    SELECT COUNT(*) INTO view_count
    FROM information_schema.views
    WHERE table_schema = current_schema()
    AND table_name LIKE '%automation%';
    
    IF view_count >= 5 THEN
        RAISE NOTICE 'Observability views created successfully (% views)', view_count;
    ELSE
        RAISE EXCEPTION 'Expected at least 5 automation views, found %', view_count;
    END IF;
END $$;