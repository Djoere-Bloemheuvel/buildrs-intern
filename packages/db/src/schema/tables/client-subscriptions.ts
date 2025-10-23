import { pgTable, text, timestamp, uuid, boolean, decimal, jsonb, integer } from 'drizzle-orm/pg-core';
import { clients } from './clients';
import { subscriptionPlans } from './subscription-plans';

export const clientSubscriptions = pgTable('client_subscriptions', {
  id: uuid('id').primaryKey().defaultRandom(),
  clientId: uuid('client_id').references(() => clients.id, { onDelete: 'cascade' }).notNull(),
  planId: uuid('plan_id').references(() => subscriptionPlans.id).notNull(),
  
  // Subscription status
  status: text('status').notNull(), // 'active', 'canceled', 'past_due', 'unpaid', 'trialing'
  
  // Billing details
  currentPeriodStart: timestamp('current_period_start', { withTimezone: true }).notNull(),
  currentPeriodEnd: timestamp('current_period_end', { withTimezone: true }).notNull(),
  
  // Trial information
  trialStart: timestamp('trial_start', { withTimezone: true }),
  trialEnd: timestamp('trial_end', { withTimezone: true }),
  
  // Cancellation
  cancelAt: timestamp('cancel_at', { withTimezone: true }),
  cancelAtPeriodEnd: boolean('cancel_at_period_end').notNull().default(false),
  canceledAt: timestamp('canceled_at', { withTimezone: true }),
  cancellationReason: text('cancellation_reason'),
  
  // Pricing (can differ from plan due to discounts/grandfathering)
  price: decimal('price', { precision: 10, scale: 2 }).notNull(),
  currency: text('currency').notNull().default('EUR'),
  
  // Polar integration
  polarSubscriptionId: text('polar_subscription_id').unique(),
  polarCustomerId: text('polar_customer_id'),
  
  // Discount/coupon tracking
  discountPercentage: decimal('discount_percentage', { precision: 5, scale: 2 }),
  discountAmount: decimal('discount_amount', { precision: 10, scale: 2 }),
  couponCode: text('coupon_code'),
  discountEndsAt: timestamp('discount_ends_at', { withTimezone: true }),
  
  // Usage overages
  allowOverages: boolean('allow_overages').notNull().default(false),
  overageEmailCreditPrice: decimal('overage_email_credit_price', { precision: 10, scale: 4 }),
  overageLeadCreditPrice: decimal('overage_lead_credit_price', { precision: 10, scale: 4 }),
  
  // Metadata
  metadata: jsonb('metadata').notNull().default('{}'),
  
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const subscriptionHistory = pgTable('subscription_history', {
  id: uuid('id').primaryKey().defaultRandom(),
  clientId: uuid('client_id').references(() => clients.id, { onDelete: 'cascade' }).notNull(),
  subscriptionId: uuid('subscription_id').references(() => clientSubscriptions.id, { onDelete: 'cascade' }),
  
  eventType: text('event_type').notNull(), // 'created', 'updated', 'canceled', 'reactivated', 'plan_changed'
  previousData: jsonb('previous_data'),
  newData: jsonb('new_data'),
  
  // Plan change specific
  previousPlanId: uuid('previous_plan_id').references(() => subscriptionPlans.id),
  newPlanId: uuid('new_plan_id').references(() => subscriptionPlans.id),
  prorationAmount: decimal('proration_amount', { precision: 10, scale: 2 }),
  
  // Who made the change
  changedBy: text('changed_by'), // user_id or 'system' or 'webhook'
  reason: text('reason'),
  
  // Polar integration
  polarEventId: text('polar_event_id'),
  
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const billingEvents = pgTable('billing_events', {
  id: uuid('id').primaryKey().defaultRandom(),
  clientId: uuid('client_id').references(() => clients.id, { onDelete: 'cascade' }).notNull(),
  subscriptionId: uuid('subscription_id').references(() => clientSubscriptions.id, { onDelete: 'cascade' }),
  
  eventType: text('event_type').notNull(), // 'payment_succeeded', 'payment_failed', 'invoice_created', 'refund_created'
  amount: decimal('amount', { precision: 10, scale: 2 }).notNull(),
  currency: text('currency').notNull(),
  
  // Payment details
  paymentMethod: text('payment_method'),
  paymentStatus: text('payment_status'),
  
  // Invoice details
  invoiceId: text('invoice_id'),
  invoiceNumber: text('invoice_number'),
  invoiceUrl: text('invoice_url'),
  
  // Failure details
  failureCode: text('failure_code'),
  failureMessage: text('failure_message'),
  
  // Polar integration
  polarEventId: text('polar_event_id').unique(),
  polarInvoiceId: text('polar_invoice_id'),
  polarPaymentId: text('polar_payment_id'),
  
  // Metadata
  metadata: jsonb('metadata').notNull().default('{}'),
  
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});