-- Seed subscription plans for production-ready SaaS billing
BEGIN;

-- Insert subscription plans
INSERT INTO subscription_plans (
  name, display_name, description, price, currency, billing_interval, billing_interval_count,
  email_credits_per_period, lead_credits_per_period, features,
  max_campaigns, max_pipelines, max_team_members, max_integrations,
  is_active, is_visible, sort_order, trial_period_days, metadata
) VALUES 
-- Free/Starter Plan
(
  'starter', 'Starter (Free)', 
  'Perfect for getting started with basic CRM features', 
  0.00, 'EUR', 'month', 1,
  50, 10, 
  '{"basic_crm": true, "email_templates": false, "ai_tools": false, "advanced_analytics": false, "api_access": false}',
  1, 1, 1, 0,
  true, true, 1, 14,
  '{"popular": false, "highlight": false}'
),
-- Professional Plan  
(
  'professional', 'Professional', 
  'Advanced features for growing teams and businesses', 
  29.00, 'EUR', 'month', 1,
  1000, 100,
  '{"basic_crm": true, "email_templates": true, "ai_tools": true, "advanced_analytics": true, "api_access": false, "custom_fields": true, "automated_workflows": true}',
  10, 5, 3, 2,
  true, true, 2, 14,
  '{"popular": true, "highlight": false}'
),
-- Business Plan
(
  'business', 'Business', 
  'Complete solution for scaling businesses with advanced integrations', 
  99.00, 'EUR', 'month', 1,
  5000, 500,
  '{"basic_crm": true, "email_templates": true, "ai_tools": true, "advanced_analytics": true, "api_access": true, "custom_fields": true, "automated_workflows": true, "white_labeling": false, "priority_support": true}',
  NULL, NULL, 10, 10, -- unlimited campaigns/pipelines
  true, true, 3, 14,
  '{"popular": false, "highlight": true}'
),
-- Enterprise Plan
(
  'enterprise', 'Enterprise', 
  'Custom solution for large organizations with dedicated support', 
  299.00, 'EUR', 'month', 1,
  15000, 1500,
  '{"basic_crm": true, "email_templates": true, "ai_tools": true, "advanced_analytics": true, "api_access": true, "custom_fields": true, "automated_workflows": true, "white_labeling": true, "priority_support": true, "sso": true, "dedicated_account_manager": true}',
  NULL, NULL, 25, 25, -- unlimited campaigns/pipelines
  true, true, 4, 14,
  '{"popular": false, "highlight": false, "contact_sales": true}'
);

-- Insert plan features for detailed feature management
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
  -- Starter Plan Features
  ('basic_crm', 'Basic CRM', 'Contact and company management', true, '{}', 'core'),
  ('email_campaigns', 'Email Campaigns', 'Send email campaigns to contacts', true, '{"limit": 50}', 'marketing'),
  ('lead_tracking', 'Lead Tracking', 'Track and manage leads', true, '{"limit": 10}', 'sales'),
  ('basic_reporting', 'Basic Reporting', 'Simple analytics and reports', true, '{}', 'analytics'),
  
  -- Professional Plan Features  
  ('email_templates', 'Email Templates', 'Pre-built and custom email templates', true, '{}', 'marketing'),
  ('ai_tools', 'AI Tools', 'AI-powered email writing and lead scoring', true, '{}', 'ai'),
  ('advanced_analytics', 'Advanced Analytics', 'Detailed performance insights', true, '{}', 'analytics'),
  ('custom_fields', 'Custom Fields', 'Create custom fields for contacts and companies', true, '{}', 'core'),
  ('automated_workflows', 'Automated Workflows', 'Set up automated follow-ups and tasks', true, '{}', 'automation'),
  ('team_collaboration', 'Team Collaboration', 'Multi-user access and collaboration', true, '{"max_users": 3}', 'team'),
  
  -- Business Plan Features
  ('api_access', 'API Access', 'RESTful API for integrations', true, '{"rate_limit": 1000}', 'integration'),
  ('webhook_integrations', 'Webhook Integrations', 'Real-time data sync with external tools', true, '{}', 'integration'),
  ('priority_support', 'Priority Support', 'Priority email and chat support', true, '{}', 'support'),
  ('advanced_permissions', 'Advanced Permissions', 'Role-based access control', true, '{}', 'security'),
  ('data_export', 'Data Export', 'Export data in multiple formats', true, '{}', 'data'),
  
  -- Enterprise Plan Features
  ('white_labeling', 'White Labeling', 'Custom branding and domain', true, '{}', 'branding'),
  ('sso', 'Single Sign-On', 'SAML/SSO authentication', true, '{}', 'security'),
  ('dedicated_account_manager', 'Dedicated Account Manager', 'Personal account manager', true, '{}', 'support'),
  ('custom_integrations', 'Custom Integrations', 'Bespoke integrations and development', true, '{}', 'integration'),
  ('audit_logging', 'Audit Logging', 'Complete audit trail for compliance', true, '{}', 'security'),
  ('sla_guarantee', 'SLA Guarantee', '99.9% uptime guarantee', true, '{}', 'support')
) AS feature(key, name, description, enabled, value, category)
WHERE 
  (sp.name = 'starter' AND feature.key IN ('basic_crm', 'email_campaigns', 'lead_tracking', 'basic_reporting')) OR
  (sp.name = 'professional' AND feature.key IN ('basic_crm', 'email_campaigns', 'lead_tracking', 'basic_reporting', 'email_templates', 'ai_tools', 'advanced_analytics', 'custom_fields', 'automated_workflows', 'team_collaboration')) OR
  (sp.name = 'business' AND feature.key IN ('basic_crm', 'email_campaigns', 'lead_tracking', 'basic_reporting', 'email_templates', 'ai_tools', 'advanced_analytics', 'custom_fields', 'automated_workflows', 'team_collaboration', 'api_access', 'webhook_integrations', 'priority_support', 'advanced_permissions', 'data_export')) OR
  (sp.name = 'enterprise' AND feature.key IN ('basic_crm', 'email_campaigns', 'lead_tracking', 'basic_reporting', 'email_templates', 'ai_tools', 'advanced_analytics', 'custom_fields', 'automated_workflows', 'team_collaboration', 'api_access', 'webhook_integrations', 'priority_support', 'advanced_permissions', 'data_export', 'white_labeling', 'sso', 'dedicated_account_manager', 'custom_integrations', 'audit_logging', 'sla_guarantee'));

COMMIT;

-- Verify the data was inserted
SELECT 
  sp.name,
  sp.display_name,
  sp.price,
  sp.email_credits_per_period,
  sp.lead_credits_per_period,
  COUNT(pf.id) as feature_count
FROM subscription_plans sp
LEFT JOIN plan_features pf ON sp.id = pf.plan_id
GROUP BY sp.id, sp.name, sp.display_name, sp.price, sp.email_credits_per_period, sp.lead_credits_per_period
ORDER BY sp.sort_order;