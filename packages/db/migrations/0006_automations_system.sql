-- =====================================================
-- Automations System Migration
-- Production-ready multi-tenant automations with n8n
-- =====================================================

-- Create custom types
DO $$ BEGIN
    -- Automation template types
    CREATE TYPE automation_template_type AS ENUM (
        'smart_conversion',
        'smart_assign',
        'lead_scoring', 
        'deal_followup',
        'email_sequence',
        'data_enrichment',
        'custom'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    -- Schedule types for automations
    CREATE TYPE automation_schedule_type AS ENUM (
        'schedule',  -- cron-based scheduling
        'event',     -- event-driven triggers
        'manual'     -- manually triggered only
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    -- Run status for state machine
    CREATE TYPE automation_run_status AS ENUM (
        'queued',     -- waiting to be claimed
        'claimed',    -- claimed by worker, not yet started
        'running',    -- actively executing
        'succeeded',  -- completed successfully
        'failed',     -- failed permanently (exhausted retries)
        'canceled',   -- manually canceled
        'expired'     -- worker died/timed out
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- =====================================================
-- 1. AUTOMATION TEMPLATES (Global)
-- =====================================================
CREATE TABLE IF NOT EXISTS automation_templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    type automation_template_type NOT NULL,
    name TEXT NOT NULL,
    display_name TEXT NOT NULL,
    description TEXT,
    latest_version INTEGER NOT NULL DEFAULT 1,
    is_active BOOLEAN NOT NULL DEFAULT true,
    
    -- Metadata
    tags TEXT[] DEFAULT '{}',
    category TEXT,
    
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    
    -- Ensure unique template names per type
    CONSTRAINT uk_automation_templates_type_name UNIQUE(type, name)
);

-- =====================================================
-- 2. AUTOMATION TEMPLATE VERSIONS
-- =====================================================
CREATE TABLE IF NOT EXISTS automation_template_versions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    template_id UUID NOT NULL REFERENCES automation_templates(id) ON DELETE CASCADE,
    version INTEGER NOT NULL,
    
    -- Configuration schemas (JSON Schema format)
    config_schema JSONB NOT NULL DEFAULT '{}',
    filter_schema JSONB NOT NULL DEFAULT '{}',
    
    -- Default configurations
    default_action_config JSONB NOT NULL DEFAULT '{}',
    default_filter JSONB NOT NULL DEFAULT '{}',
    default_schedule_cron TEXT,
    default_concurrency_limit INTEGER NOT NULL DEFAULT 1,
    default_max_retries INTEGER NOT NULL DEFAULT 5,
    default_timeout_seconds INTEGER NOT NULL DEFAULT 300,
    
    -- Version metadata
    changelog TEXT,
    is_stable BOOLEAN NOT NULL DEFAULT false,
    deprecated_at TIMESTAMPTZ,
    
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    
    -- Ensure unique versions per template
    CONSTRAINT uk_automation_template_versions_template_version UNIQUE(template_id, version)
);

-- =====================================================
-- 3. AUTOMATIONS (Tenant instances)
-- =====================================================
CREATE TABLE IF NOT EXISTS automations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
    template_id UUID NOT NULL REFERENCES automation_templates(id) ON DELETE RESTRICT,
    template_version INTEGER NOT NULL,
    
    -- Basic configuration
    name TEXT NOT NULL,
    description TEXT,
    is_enabled BOOLEAN NOT NULL DEFAULT true,
    
    -- Execution configuration
    priority INTEGER NOT NULL DEFAULT 0, -- Higher numbers = higher priority
    concurrency_limit INTEGER NOT NULL DEFAULT 1,
    max_retries INTEGER NOT NULL DEFAULT 5,
    timeout_seconds INTEGER NOT NULL DEFAULT 300,
    
    -- Scheduling
    schedule_type automation_schedule_type NOT NULL DEFAULT 'manual',
    schedule_cron TEXT, -- Required if schedule_type = 'schedule'
    
    -- Configuration
    filter JSONB NOT NULL DEFAULT '{}',
    action_config JSONB NOT NULL DEFAULT '{}',
    
    -- Runtime state
    last_run_at TIMESTAMPTZ,
    next_run_at TIMESTAMPTZ,
    consecutive_failures INTEGER NOT NULL DEFAULT 0,
    
    -- Metadata
    version INTEGER NOT NULL DEFAULT 1,
    created_by TEXT, -- user_id
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    
    -- Foreign key to specific template version
    CONSTRAINT fk_automations_template_version 
        FOREIGN KEY (template_id, template_version) 
        REFERENCES automation_template_versions(template_id, version)
        ON DELETE RESTRICT
);

-- =====================================================
-- 4. AUTOMATION RUNS (Queue & execution tracking)
-- =====================================================
CREATE TABLE IF NOT EXISTS automation_runs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    automation_id UUID NOT NULL REFERENCES automations(id) ON DELETE CASCADE,
    client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
    
    -- Status tracking
    status automation_run_status NOT NULL DEFAULT 'queued',
    attempt INTEGER NOT NULL DEFAULT 0,
    
    -- Timestamps for state machine
    scheduled_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    claimed_at TIMESTAMPTZ,
    started_at TIMESTAMPTZ,
    finished_at TIMESTAMPTZ,
    heartbeat_at TIMESTAMPTZ,
    
    -- Worker information
    worker_id TEXT,
    worker_metadata JSONB DEFAULT '{}',
    
    -- Results and error handling
    result JSONB,
    error JSONB,
    error_code TEXT,
    
    -- Idempotency and deduplication
    correlation_id TEXT, -- For idempotent operations (e.g., 'lead:123:conversion')
    dedup_key TEXT,      -- For time-window deduplication (e.g., 'lead:123:2024-01-01')
    
    -- Retry management
    backoff_until TIMESTAMPTZ,
    backoff_multiplier NUMERIC(4,2) NOT NULL DEFAULT 2.0,
    
    -- Context data
    input_data JSONB DEFAULT '{}',
    context_data JSONB DEFAULT '{}',
    
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Add unique constraints for idempotency (allowing NULLs)
CREATE UNIQUE INDEX IF NOT EXISTS uk_automation_runs_correlation 
    ON automation_runs (automation_id, correlation_id) 
    WHERE correlation_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uk_automation_runs_dedup 
    ON automation_runs (automation_id, dedup_key) 
    WHERE dedup_key IS NOT NULL;

-- =====================================================
-- 5. AUTOMATION EVENTS (Event-driven triggers)
-- =====================================================
CREATE TABLE IF NOT EXISTS automation_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
    
    -- Event identification
    event_type TEXT NOT NULL,
    event_source TEXT NOT NULL DEFAULT 'system',
    
    -- Event data
    payload JSONB NOT NULL DEFAULT '{}',
    entity_refs JSONB NOT NULL DEFAULT '{}', -- References to entities (lead_id, company_id, etc.)
    
    -- Processing tracking
    processed_at TIMESTAMPTZ,
    correlation_id TEXT,
    
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =====================================================
-- PERFORMANCE INDEXES
-- =====================================================

-- Template queries
CREATE INDEX IF NOT EXISTS idx_automation_templates_type_active 
    ON automation_templates(type, is_active);

-- Template version queries  
CREATE INDEX IF NOT EXISTS idx_automation_template_versions_template 
    ON automation_template_versions(template_id, version DESC);

-- Automation queries (tenant-specific)
CREATE INDEX IF NOT EXISTS idx_automations_client_enabled 
    ON automations(client_id, is_enabled) 
    WHERE is_enabled = true;

CREATE INDEX IF NOT EXISTS idx_automations_schedule_enabled 
    ON automations(schedule_type, next_run_at) 
    WHERE is_enabled = true AND schedule_type = 'schedule';

CREATE INDEX IF NOT EXISTS idx_automations_template 
    ON automations(template_id, template_version);

-- Run queue optimization (CRITICAL for performance)
CREATE INDEX IF NOT EXISTS idx_automation_runs_queue 
    ON automation_runs(status, scheduled_at, priority DESC) 
    WHERE status = 'queued';

CREATE INDEX IF NOT EXISTS idx_automation_runs_backoff_queue 
    ON automation_runs(status, backoff_until, scheduled_at, priority DESC) 
    WHERE status = 'queued';

CREATE INDEX IF NOT EXISTS idx_automation_runs_client_status 
    ON automation_runs(client_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_automation_runs_automation_status 
    ON automation_runs(automation_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_automation_runs_worker_heartbeat 
    ON automation_runs(worker_id, status, heartbeat_at) 
    WHERE status IN ('claimed', 'running');

-- Event processing
CREATE INDEX IF NOT EXISTS idx_automation_events_client_type_created 
    ON automation_events(client_id, event_type, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_automation_events_processing 
    ON automation_events(processed_at, created_at) 
    WHERE processed_at IS NULL;

-- =====================================================
-- DATA CONSTRAINTS
-- =====================================================

-- Automation constraints
ALTER TABLE automations 
ADD CONSTRAINT chk_automations_schedule_cron 
CHECK (
    (schedule_type = 'schedule' AND schedule_cron IS NOT NULL) 
    OR schedule_type != 'schedule'
);

ALTER TABLE automations 
ADD CONSTRAINT chk_automations_positive_limits 
CHECK (
    concurrency_limit > 0 
    AND max_retries >= 0 
    AND timeout_seconds > 0
    AND priority >= 0
);

-- Run constraints
ALTER TABLE automation_runs 
ADD CONSTRAINT chk_automation_runs_positive_attempt 
CHECK (attempt >= 0);

ALTER TABLE automation_runs 
ADD CONSTRAINT chk_automation_runs_backoff_multiplier 
CHECK (backoff_multiplier >= 1.0 AND backoff_multiplier <= 10.0);

-- State machine timestamp constraints
ALTER TABLE automation_runs 
ADD CONSTRAINT chk_automation_runs_claimed_after_scheduled 
CHECK (claimed_at IS NULL OR claimed_at >= scheduled_at);

ALTER TABLE automation_runs 
ADD CONSTRAINT chk_automation_runs_started_after_claimed 
CHECK (started_at IS NULL OR (claimed_at IS NOT NULL AND started_at >= claimed_at));

ALTER TABLE automation_runs 
ADD CONSTRAINT chk_automation_runs_finished_after_started 
CHECK (finished_at IS NULL OR (started_at IS NOT NULL AND finished_at >= started_at));

-- =====================================================
-- ENABLE ROW LEVEL SECURITY
-- =====================================================
ALTER TABLE automation_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE automation_template_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE automations ENABLE ROW LEVEL SECURITY;  
ALTER TABLE automation_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE automation_events ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- RLS POLICIES
-- =====================================================

-- Templates are globally readable (no sensitive data), not writable by app users
CREATE POLICY "Templates are globally readable" ON automation_templates
    FOR SELECT USING (true);

CREATE POLICY "Template versions are globally readable" ON automation_template_versions  
    FOR SELECT USING (true);

-- Automations: tenant-scoped access
CREATE POLICY "Users can access automations via client membership" ON automations
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM user_clients uc 
            WHERE uc.user_id = auth.uid() 
            AND uc.client_id = automations.client_id
        )
    );

-- Automation runs: tenant-scoped access  
CREATE POLICY "Users can access automation runs via client membership" ON automation_runs
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM user_clients uc 
            WHERE uc.user_id = auth.uid() 
            AND uc.client_id = automation_runs.client_id
        )
    );

-- Automation events: tenant-scoped access
CREATE POLICY "Users can access automation events via client membership" ON automation_events
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM user_clients uc 
            WHERE uc.user_id = auth.uid() 
            AND uc.client_id = automation_events.client_id
        )
    );

-- =====================================================
-- UPDATE TRIGGERS
-- =====================================================

-- Auto-update timestamps
CREATE OR REPLACE FUNCTION update_automation_template_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION update_automation_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers
DROP TRIGGER IF EXISTS tr_automation_templates_updated_at ON automation_templates;
CREATE TRIGGER tr_automation_templates_updated_at
    BEFORE UPDATE ON automation_templates
    FOR EACH ROW EXECUTE FUNCTION update_automation_template_updated_at();

DROP TRIGGER IF EXISTS tr_automations_updated_at ON automations;  
CREATE TRIGGER tr_automations_updated_at
    BEFORE UPDATE ON automations
    FOR EACH ROW EXECUTE FUNCTION update_automation_updated_at();

-- Template version management
CREATE OR REPLACE FUNCTION update_template_latest_version()
RETURNS TRIGGER AS $$
BEGIN
    -- Update latest_version on template when new version is added
    IF TG_OP = 'INSERT' THEN
        UPDATE automation_templates 
        SET latest_version = GREATEST(latest_version, NEW.version),
            updated_at = NOW()
        WHERE id = NEW.template_id;
    END IF;
    
    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS tr_template_versions_latest ON automation_template_versions;
CREATE TRIGGER tr_template_versions_latest
    AFTER INSERT ON automation_template_versions
    FOR EACH ROW EXECUTE FUNCTION update_template_latest_version();

-- Automation consecutive failures tracking
CREATE OR REPLACE FUNCTION update_automation_failure_tracking()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'UPDATE' AND OLD.status != NEW.status THEN
        -- Run completed
        IF NEW.status IN ('succeeded', 'failed', 'canceled') THEN
            IF NEW.status = 'succeeded' THEN
                -- Reset failure count on success
                UPDATE automations 
                SET consecutive_failures = 0,
                    last_run_at = NEW.finished_at
                WHERE id = NEW.automation_id;
            ELSIF NEW.status = 'failed' THEN
                -- Increment failure count on permanent failure
                UPDATE automations 
                SET consecutive_failures = consecutive_failures + 1,
                    last_run_at = NEW.finished_at
                WHERE id = NEW.automation_id;
            END IF;
        END IF;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS tr_automation_runs_failure_tracking ON automation_runs;
CREATE TRIGGER tr_automation_runs_failure_tracking
    AFTER UPDATE ON automation_runs
    FOR EACH ROW EXECUTE FUNCTION update_automation_failure_tracking();

-- =====================================================
-- MIGRATION VALIDATION
-- =====================================================

-- Validate that all required types exist
DO $$
BEGIN
    -- Test type usage
    PERFORM 'smart_conversion'::automation_template_type;
    PERFORM 'schedule'::automation_schedule_type;  
    PERFORM 'queued'::automation_run_status;
    
    -- Test tables exist
    PERFORM 1 FROM automation_templates LIMIT 0;
    PERFORM 1 FROM automation_template_versions LIMIT 0;
    PERFORM 1 FROM automations LIMIT 0;
    PERFORM 1 FROM automation_runs LIMIT 0;
    PERFORM 1 FROM automation_events LIMIT 0;
    
    RAISE NOTICE 'Automations system migration completed successfully';
END $$;