-- Add Pilot Package (One-time Payment) to subscription plans
BEGIN;

-- Insert Pilot package as a one-time payment option
INSERT INTO subscription_plans (
  name, display_name, description, price, currency, billing_interval, billing_interval_count,
  email_credits_per_period, lead_credits_per_period, features,
  max_campaigns, max_pipelines, max_team_members, max_integrations,
  is_active, is_visible, sort_order, trial_period_days, metadata
) VALUES 
-- Pilot Package (One-time payment)
(
  'pilot', 'Pilot Package', 
  'Perfect for testing our platform - one-time payment with generous credits', 
  49.00, 'EUR', 'one-time', 1,
  2000, 200, 
  '{"basic_crm": true, "email_templates": true, "ai_tools": false, "advanced_analytics": false, "api_access": false, "custom_fields": true, "automated_workflows": false, "priority_support": false}',
  5, 3, 2, 1,
  true, true, 0, null,
  '{"popular": false, "highlight": true, "one_time_payment": true, "valid_days": 90, "pilot_package": true}'
);

-- Insert plan features for Pilot package
INSERT INTO plan_features (plan_id, feature_key, feature_name, description, is_enabled, value, category) 
SELECT 
  sp.id, 
  feature.key, 
  feature.name, 
  feature.description, 
  feature.enabled,
  feature.value::jsonb,
  feature.category
FROM subscription_plans sp,
LATERAL (VALUES
  -- Pilot Package Features
  ('basic_crm', 'Basic CRM', 'Complete contact and company management', true, '{}', 'core'),
  ('email_campaigns', 'Email Campaigns', 'Send email campaigns to contacts', true, '{"limit": 2000}', 'marketing'),
  ('lead_tracking', 'Lead Tracking', 'Track and manage leads', true, '{"limit": 200}', 'sales'),
  ('email_templates', 'Email Templates', 'Pre-built email templates', true, '{"template_count": 10}', 'marketing'),
  ('custom_fields', 'Custom Fields', 'Create custom fields for contacts', true, '{}', 'core'),
  ('basic_reporting', 'Basic Reporting', 'Simple analytics and reports', true, '{}', 'analytics'),
  ('pilot_support', 'Pilot Support', 'Email support during pilot period', true, '{"response_time": "48h"}', 'support'),
  ('data_export', 'Data Export', 'Export your data anytime', true, '{}', 'data')
) AS feature(key, name, description, enabled, value, category)
WHERE sp.name = 'pilot';

-- Update sort orders to place Pilot first
UPDATE subscription_plans SET sort_order = 1 WHERE name = 'pilot';
UPDATE subscription_plans SET sort_order = 2 WHERE name = 'starter';
UPDATE subscription_plans SET sort_order = 3 WHERE name = 'professional';
UPDATE subscription_plans SET sort_order = 4 WHERE name = 'business';
UPDATE subscription_plans SET sort_order = 5 WHERE name = 'enterprise';

COMMIT;

-- Verify the new pilot package
SELECT 
  name,
  display_name,
  price,
  billing_interval,
  email_credits_per_period,
  lead_credits_per_period,
  sort_order,
  metadata->'one_time_payment' as is_one_time,
  metadata->'valid_days' as valid_days
FROM subscription_plans 
ORDER BY sort_order;