import { pgTable, text, timestamp, uuid, integer, boolean, decimal, jsonb } from 'drizzle-orm/pg-core';

export const subscriptionPlans = pgTable('subscription_plans', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull().unique(),
  displayName: text('display_name').notNull(),
  description: text('description'),
  price: decimal('price', { precision: 10, scale: 2 }).notNull(),
  currency: text('currency').notNull().default('EUR'),
  billingInterval: text('billing_interval').notNull(), // 'month', 'year'
  billingIntervalCount: integer('billing_interval_count').notNull().default(1),
  
  // Credit allocations per billing period
  emailCreditsPerPeriod: integer('email_credits_per_period').notNull().default(0),
  leadCreditsPerPeriod: integer('lead_credits_per_period').notNull().default(0),
  
  // Daily lead allocation limits (only on weekdays)
  dailyLeadLimit: integer('daily_lead_limit').notNull().default(200), // 200, 300, or 400
  
  // Feature flags
  features: jsonb('features').notNull().default('{}'),
  
  // Usage limits
  maxCampaigns: integer('max_campaigns').default(null), // null = unlimited
  maxPipelines: integer('max_pipelines').default(null),
  maxTeamMembers: integer('max_team_members').default(1),
  maxIntegrations: integer('max_integrations').default(0),
  
  // Plan settings
  isActive: boolean('is_active').notNull().default(true),
  isVisible: boolean('is_visible').notNull().default(true), // Show in pricing page
  sortOrder: integer('sort_order').notNull().default(0),
  
  // Trial settings
  trialPeriodDays: integer('trial_period_days').default(null),
  
  // Polar integration
  polarProductId: text('polar_product_id').unique(),
  polarPriceId: text('polar_price_id').unique(),
  
  // Metadata
  metadata: jsonb('metadata').notNull().default('{}'),
  
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const planFeatures = pgTable('plan_features', {
  id: uuid('id').primaryKey().defaultRandom(),
  planId: uuid('plan_id').references(() => subscriptionPlans.id, { onDelete: 'cascade' }).notNull(),
  featureKey: text('feature_key').notNull(),
  featureName: text('feature_name').notNull(),
  description: text('description'),
  isEnabled: boolean('is_enabled').notNull().default(true),
  value: jsonb('value'), // For features that have values (e.g., API rate limits)
  category: text('category').notNull().default('general'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

// Index for fast feature lookups
// CREATE UNIQUE INDEX plan_features_unique ON plan_features (plan_id, feature_key);