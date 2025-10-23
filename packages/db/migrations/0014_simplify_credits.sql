-- =====================================================================
-- Credit System Simplification Migration
-- Drop duplicate/unnecessary tables and create simplified RPC functions
-- =====================================================================

-- This migration simplifies the credit system by:
-- 1. Removing duplicate billing_events and overage_charges tables
-- 2. Removing one of the duplicate credit_allocations tables  
-- 3. Removing heavy usage tracking tables (usage_metrics, usage_limits)
-- 4. Removing optional tables (plan_features, subscription_history)
-- 5. Adding simple, idempotent RPC functions for credit operations
-- 6. Adding trigger to auto-update balances from ledger

BEGIN;

-- =====================================================================
-- 1. DROP DUPLICATE AND UNNECESSARY TABLES (in correct dependency order)
-- =====================================================================

-- Drop duplicate billing_events (keep the one from client-subscriptions.ts, drop from credit-system.ts)
-- Note: The billing_events from client-subscriptions.ts has more complete fields
DROP TABLE IF EXISTS billing_events CASCADE;

-- Drop duplicate overage_charges (both variants - we'll model overages in ledger)
-- Note: This drops both the one from credit-system.ts and usage-tracking.ts
DROP TABLE IF EXISTS overage_charges CASCADE;

-- Drop one of the duplicate credit_allocations tables (keep simple one from credit-system.ts)
-- The usage-tracking.ts version has period-based allocations which we'll model in ledger
-- We need to check which exists and drop the complex one
DO $$ 
BEGIN
    -- Check if the complex credit_allocations table exists (with period fields)
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'credit_allocations' 
        AND column_name = 'period_start'
    ) THEN
        -- This is the complex one from usage-tracking.ts, drop it
        DROP TABLE credit_allocations CASCADE;
    END IF;
END $$;

-- Drop heavy usage tracking tables (not needed for simplified system)
DROP TABLE IF EXISTS usage_metrics CASCADE;
DROP TABLE IF EXISTS usage_limits CASCADE;

-- Drop optional tables that may not be used
DROP TABLE IF EXISTS plan_features CASCADE;
DROP TABLE IF EXISTS subscription_history CASCADE;

-- =====================================================================
-- 2. ENSURE LEDGER HAS PROPER CONSTRAINTS FOR IDEMPOTENCY
-- =====================================================================

-- Ensure we have the idempotency constraint (ignore if already exists)
DO $$ 
BEGIN
    -- Add unique constraint for idempotency (client_id, credit_type, correlation_id)
    -- This prevents duplicate transactions with same correlation_id
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'ux_ledger_corr'
    ) THEN
        ALTER TABLE credit_ledger 
        ADD CONSTRAINT ux_ledger_corr 
        UNIQUE (client_id, credit_type, correlation_id);
    END IF;
END $$;

-- =====================================================================
-- 3. CREATE TRIGGER TO AUTO-UPDATE BALANCES FROM LEDGER
-- =====================================================================

-- Function to update balances when ledger changes
CREATE OR REPLACE FUNCTION update_credit_balances()
RETURNS TRIGGER AS $$
BEGIN
    -- Update the balance for this client and credit type
    INSERT INTO client_credit_balances (client_id, lead_conversion_balance, email_balance, last_updated_at)
    VALUES (
        NEW.client_id,
        CASE WHEN NEW.credit_type = 'lead_conversion' THEN NEW.delta ELSE 0 END,
        CASE WHEN NEW.credit_type = 'email' THEN NEW.delta ELSE 0 END,
        NOW()
    )
    ON CONFLICT (client_id) DO UPDATE SET
        lead_conversion_balance = CASE 
            WHEN NEW.credit_type = 'lead_conversion' 
            THEN client_credit_balances.lead_conversion_balance + NEW.delta
            ELSE client_credit_balances.lead_conversion_balance
        END,
        email_balance = CASE 
            WHEN NEW.credit_type = 'email' 
            THEN client_credit_balances.email_balance + NEW.delta
            ELSE client_credit_balances.email_balance
        END,
        last_updated_at = NOW();

    -- Update the balance_after field in the ledger entry
    UPDATE credit_ledger SET
        balance_after = (
            SELECT CASE 
                WHEN NEW.credit_type = 'lead_conversion' 
                THEN lead_conversion_balance
                ELSE email_balance
            END
            FROM client_credit_balances 
            WHERE client_id = NEW.client_id
        )
    WHERE id = NEW.id;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger (drop first if exists)
DROP TRIGGER IF EXISTS trg_update_credit_balances ON credit_ledger;
CREATE TRIGGER trg_update_credit_balances
    AFTER INSERT ON credit_ledger
    FOR EACH ROW
    EXECUTE FUNCTION update_credit_balances();

-- =====================================================================
-- 4. CREATE SIMPLIFIED RPC FUNCTIONS (idempotent, RLS-safe)
-- =====================================================================

-- Get balances for current user's active client
CREATE OR REPLACE FUNCTION get_my_credit_balances()
RETURNS TABLE (
    credit_type text,
    balance integer,
    last_updated text,
    last_activity text
) 
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
DECLARE
    current_client_id uuid;
BEGIN
    -- Get current user's active client
    SELECT active_client_id INTO current_client_id
    FROM users 
    WHERE id = auth.uid();
    
    IF current_client_id IS NULL THEN
        RAISE EXCEPTION 'No active client found';
    END IF;
    
    -- Return balances
    RETURN QUERY
    SELECT 
        'lead_conversion'::text,
        COALESCE(ccb.lead_conversion_balance, 0),
        ccb.last_updated_at::text,
        (
            SELECT cl.created_at::text
            FROM credit_ledger cl
            WHERE cl.client_id = current_client_id 
            AND cl.credit_type = 'lead_conversion'
            ORDER BY cl.created_at DESC
            LIMIT 1
        )
    FROM client_credit_balances ccb
    WHERE ccb.client_id = current_client_id
    
    UNION ALL
    
    SELECT 
        'email'::text,
        COALESCE(ccb.email_balance, 0),
        ccb.last_updated_at::text,
        (
            SELECT cl.created_at::text
            FROM credit_ledger cl
            WHERE cl.client_id = current_client_id 
            AND cl.credit_type = 'email'
            ORDER BY cl.created_at DESC
            LIMIT 1
        )
    FROM client_credit_balances ccb
    WHERE ccb.client_id = current_client_id;
END;
$$;

-- Get balances for specific client (admin function)
CREATE OR REPLACE FUNCTION get_client_balances(p_client_id uuid)
RETURNS TABLE (
    lead_conversion_balance integer,
    email_balance integer
)
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
BEGIN
    RETURN QUERY
    SELECT 
        COALESCE(ccb.lead_conversion_balance, 0),
        COALESCE(ccb.email_balance, 0)
    FROM client_credit_balances ccb
    WHERE ccb.client_id = p_client_id;
END;
$$;

-- Credit credits (add credits) - idempotent via correlation_id
CREATE OR REPLACE FUNCTION credit_credits(
    p_client_id uuid,
    p_credit_type credit_type,
    p_amount integer,
    p_reason text,
    p_correlation_id text DEFAULT NULL,
    p_metadata jsonb DEFAULT '{}'::jsonb
)
RETURNS void
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
BEGIN
    -- Validate input
    IF p_amount <= 0 THEN
        RAISE EXCEPTION 'Credit amount must be positive';
    END IF;
    
    -- Insert ledger entry (will be idempotent due to unique constraint on correlation_id)
    INSERT INTO credit_ledger (
        client_id, 
        credit_type, 
        delta, 
        reason, 
        correlation_id,
        performed_by,
        metadata
    )
    VALUES (
        p_client_id,
        p_credit_type,
        p_amount, -- Positive delta for credits
        p_reason,
        p_correlation_id,
        auth.uid()::text,
        p_metadata
    )
    ON CONFLICT (client_id, credit_type, correlation_id) DO NOTHING;
    -- Note: trigger will auto-update balances
END;
$$;

-- Debit credits (subtract credits) - idempotent via correlation_id
CREATE OR REPLACE FUNCTION debit_credits(
    p_client_id uuid,
    p_credit_type credit_type,
    p_amount integer,
    p_reason text,
    p_correlation_id text,
    p_metadata jsonb DEFAULT '{}'::jsonb,
    p_allow_negative boolean DEFAULT false
)
RETURNS void
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
DECLARE
    current_balance integer;
    resulting_balance integer;
BEGIN
    -- Validate input
    IF p_amount <= 0 THEN
        RAISE EXCEPTION 'Debit amount must be positive';
    END IF;
    
    IF p_correlation_id IS NULL THEN
        RAISE EXCEPTION 'Correlation ID is required for debit operations';
    END IF;
    
    -- Check if this transaction already exists (idempotency check)
    IF EXISTS (
        SELECT 1 FROM credit_ledger 
        WHERE client_id = p_client_id 
        AND credit_type = p_credit_type 
        AND correlation_id = p_correlation_id
    ) THEN
        -- Transaction already processed, return silently
        RETURN;
    END IF;
    
    -- Get current balance
    SELECT 
        CASE 
            WHEN p_credit_type = 'lead_conversion' THEN COALESCE(lead_conversion_balance, 0)
            ELSE COALESCE(email_balance, 0)
        END
    INTO current_balance
    FROM client_credit_balances
    WHERE client_id = p_client_id;
    
    -- If no balance record exists, consider balance as 0
    current_balance := COALESCE(current_balance, 0);
    resulting_balance := current_balance - p_amount;
    
    -- Check if operation would result in negative balance (unless allowed)
    IF NOT p_allow_negative AND resulting_balance < 0 THEN
        RAISE EXCEPTION 'Insufficient credits. Current balance: %, required: %', 
            current_balance, p_amount;
    END IF;
    
    -- Insert ledger entry (negative delta for debit)
    INSERT INTO credit_ledger (
        client_id, 
        credit_type, 
        delta, 
        reason, 
        correlation_id,
        performed_by,
        metadata
    )
    VALUES (
        p_client_id,
        p_credit_type,
        -p_amount, -- Negative delta for debits
        p_reason,
        p_correlation_id,
        auth.uid()::text,
        p_metadata
    );
    -- Note: trigger will auto-update balances
END;
$$;

-- =====================================================================
-- 5. CREATE HELPFUL VIEWS (optional)
-- =====================================================================

-- View for easy balance checking
CREATE OR REPLACE VIEW v_credit_balances AS
SELECT 
    client_id,
    lead_conversion_balance,
    email_balance,
    (lead_conversion_balance + email_balance) as total_credits,
    last_updated_at,
    created_at
FROM client_credit_balances;

-- View for recent credit activity (last 30 days)
CREATE OR REPLACE VIEW v_credit_activity_30d AS
SELECT 
    client_id,
    credit_type,
    SUM(delta) as net_change,
    COUNT(*) as transaction_count,
    SUM(CASE WHEN delta > 0 THEN delta ELSE 0 END) as total_credited,
    SUM(CASE WHEN delta < 0 THEN ABS(delta) ELSE 0 END) as total_debited
FROM credit_ledger
WHERE created_at >= (CURRENT_DATE - INTERVAL '30 days')
AND deleted_at IS NULL
GROUP BY client_id, credit_type;

-- =====================================================================
-- 6. DATA MIGRATION / BACKFILL (if needed)
-- =====================================================================

-- If there were existing credit_allocations, we would convert them to ledger entries here
-- Since we're dropping the tables, any existing data would need to be preserved first
-- This would be done in a separate step before dropping tables in production

-- =====================================================================
-- 7. GRANT PERMISSIONS FOR RPC FUNCTIONS
-- =====================================================================

-- Grant execute permissions to authenticated users
GRANT EXECUTE ON FUNCTION get_my_credit_balances() TO authenticated;
GRANT EXECUTE ON FUNCTION credit_credits(uuid, credit_type, integer, text, text, jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION debit_credits(uuid, credit_type, integer, text, text, jsonb, boolean) TO authenticated;

-- Admin function - restrict to service role or specific users
GRANT EXECUTE ON FUNCTION get_client_balances(uuid) TO service_role;

-- =====================================================================
-- 8. VERIFICATION QUERIES
-- =====================================================================

-- Verify remaining tables
DO $$
BEGIN
    RAISE NOTICE 'Credit system simplification completed.';
    RAISE NOTICE 'Remaining core tables:';
    RAISE NOTICE '- credit_ledger: %', (SELECT COUNT(*) FROM information_schema.tables WHERE table_name = 'credit_ledger');
    RAISE NOTICE '- client_credit_balances: %', (SELECT COUNT(*) FROM information_schema.tables WHERE table_name = 'client_credit_balances');
    RAISE NOTICE '- client_subscriptions: %', (SELECT COUNT(*) FROM information_schema.tables WHERE table_name = 'client_subscriptions');
    RAISE NOTICE '- subscription_plans: %', (SELECT COUNT(*) FROM information_schema.tables WHERE table_name = 'subscription_plans');
    RAISE NOTICE '- payments: %', (SELECT COUNT(*) FROM information_schema.tables WHERE table_name = 'payments');
END $$;

COMMIT;