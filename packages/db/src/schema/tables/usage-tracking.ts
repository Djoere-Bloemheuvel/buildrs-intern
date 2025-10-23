import { pgTable, text, timestamp, uuid, integer, date, decimal, jsonb, boolean } from 'drizzle-orm/pg-core';
import { clients } from './clients';
import { clientSubscriptions } from './client-subscriptions';


// Daily usage aggregation for analytics and billing
export const usageMetrics = pgTable('usage_metrics', {
  id: uuid('id').primaryKey().defaultRandom(),
  clientId: uuid('client_id').references(() => clients.id, { onDelete: 'cascade' }).notNull(),
  date: date('date').notNull(),
  
  // Credit usage
  emailCreditsUsed: integer('email_credits_used').notNull().default(0),
  leadCreditsUsed: integer('lead_credits_used').notNull().default(0),
  
  // Feature usage
  campaignsActive: integer('campaigns_active').notNull().default(0),
  pipelinesActive: integer('pipelines_active').notNull().default(0),
  teamMembersActive: integer('team_members_active').notNull().default(0),
  
  // API usage
  apiCallsCount: integer('api_calls_count').notNull().default(0),
  webhookCallsCount: integer('webhook_calls_count').notNull().default(0),
  
  // Export/integration usage
  exportsCount: integer('exports_count').notNull().default(0),
  integrationsUsed: integer('integrations_used').notNull().default(0),
  
  // Email/communication metrics
  emailsSent: integer('emails_sent').notNull().default(0),
  emailsDelivered: integer('emails_delivered').notNull().default(0),
  emailsBounced: integer('emails_bounced').notNull().default(0),
  emailsOpened: integer('emails_opened').notNull().default(0),
  emailsClicked: integer('emails_clicked').notNull().default(0),
  
  // Lead metrics
  leadsImported: integer('leads_imported').notNull().default(0),
  leadsConverted: integer('leads_converted').notNull().default(0),
  leadsQualified: integer('leads_qualified').notNull().default(0),
  
  // Deal metrics
  dealsCreated: integer('deals_created').notNull().default(0),
  dealsClosed: integer('deals_closed').notNull().default(0),
  dealsValue: decimal('deals_value', { precision: 15, scale: 2 }).notNull().default('0'),
  
  // Storage usage (in MB)
  storageUsed: integer('storage_used').notNull().default(0),
  
  // Metadata for custom metrics
  metadata: jsonb('metadata').notNull().default('{}'),
  
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

// Real-time usage limits enforcement
export const usageLimits = pgTable('usage_limits', {
  id: uuid('id').primaryKey().defaultRandom(),
  clientId: uuid('client_id').references(() => clients.id, { onDelete: 'cascade' }).notNull(),
  subscriptionId: uuid('subscription_id').references(() => clientSubscriptions.id, { onDelete: 'cascade' }).notNull(),
  
  // Hard limits from subscription plan
  maxCampaigns: integer('max_campaigns'),
  maxPipelines: integer('max_pipelines'),
  maxTeamMembers: integer('max_team_members').notNull().default(1),
  maxIntegrations: integer('max_integrations').notNull().default(0),
  maxApiCallsPerDay: integer('max_api_calls_per_day'),
  maxStorageMB: integer('max_storage_mb'),
  
  // Soft limits for warnings
  warningThresholdPercentage: integer('warning_threshold_percentage').notNull().default(80), // 80% warning
  
  // Current usage (updated in real-time)
  currentCampaigns: integer('current_campaigns').notNull().default(0),
  currentPipelines: integer('current_pipelines').notNull().default(0),
  currentTeamMembers: integer('current_team_members').notNull().default(1),
  currentIntegrations: integer('current_integrations').notNull().default(0),
  currentApiCallsToday: integer('current_api_calls_today').notNull().default(0),
  currentStorageMB: integer('current_storage_mb').notNull().default(0),
  
  // Enforcement settings
  enforceHardLimits: boolean('enforce_hard_limits').notNull().default(true),
  allowOverages: boolean('allow_overages').notNull().default(false),
  
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});


// Indexes for performance
// CREATE UNIQUE INDEX credit_allocations_client_period ON credit_allocations (client_id, period_start, period_end);
// CREATE UNIQUE INDEX usage_metrics_client_date ON usage_metrics (client_id, date);
// CREATE UNIQUE INDEX usage_limits_client_subscription ON usage_limits (client_id, subscription_id);