import { pgTable, uuid, text, timestamp, integer, jsonb, numeric, index, pgEnum, uniqueIndex } from 'drizzle-orm/pg-core';
import { clients } from './clients';
import { subscriptionPlans } from './subscription-plans';
import { clientSubscriptions } from './client-subscriptions';

export const creditType = pgEnum('credit_type', ['lead_conversion', 'email']);

export const creditLedger = pgTable('credit_ledger', {
  id: uuid('id').primaryKey().defaultRandom(),
  clientId: uuid('client_id').references(() => clients.id, { onDelete: 'cascade' }).notNull(),
  creditType: creditType('credit_type').notNull(),
  delta: integer('delta').notNull(),
  reason: text('reason').notNull(),
  referenceTable: text('reference_table'),
  referenceId: uuid('reference_id'),
  correlationId: text('correlation_id'),
  performedBy: text('performed_by'),
  metadata: jsonb('metadata').default({}),
  balanceAfter: integer('balance_after').default(0).notNull(),
  deletedAt: timestamp('deleted_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => ({
  clientTypeIndex: index('idx_ledger_client_type_created').on(table.clientId, table.creditType, table.createdAt),
  performedByIndex: index('idx_ledger_performed_by_created').on(table.performedBy, table.createdAt),
  correlationIndex: uniqueIndex('ux_ledger_corr').on(table.clientId, table.creditType, table.correlationId),
}));

export const clientCreditBalances = pgTable('client_credit_balances', {
  id: uuid('id').primaryKey().defaultRandom(),
  clientId: uuid('client_id').references(() => clients.id, { onDelete: 'cascade' }).notNull().unique(),
  leadConversionBalance: integer('lead_conversion_balance').default(0).notNull(),
  emailBalance: integer('email_balance').default(0).notNull(),
  lastUpdatedAt: timestamp('last_updated_at', { withTimezone: true }).defaultNow().notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const creditAllocations = pgTable('credit_allocations', {
  id: uuid('id').primaryKey().defaultRandom(),
  clientId: uuid('client_id').references(() => clients.id, { onDelete: 'cascade' }).notNull(),
  subscriptionId: uuid('subscription_id').references(() => clientSubscriptions.id, { onDelete: 'cascade' }),
  creditType: creditType('credit_type').notNull(),
  amount: integer('amount').notNull(),
  reason: text('reason').notNull(),
  allocatedBy: text('allocated_by'),
  expiresAt: timestamp('expires_at', { withTimezone: true }),
  usedAmount: integer('used_amount').default(0).notNull(),
  remainingAmount: integer('remaining_amount').notNull(),
  metadata: jsonb('metadata').default({}),
  deletedAt: timestamp('deleted_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => ({
  clientTypeIndex: index('idx_allocations_client_type').on(table.clientId, table.creditType),
  expiryIndex: index('idx_allocations_expiry').on(table.expiresAt),
}));


export const overageCharges = pgTable('overage_charges', {
  id: uuid('id').primaryKey().defaultRandom(),
  clientId: uuid('client_id').references(() => clients.id, { onDelete: 'cascade' }).notNull(),
  subscriptionId: uuid('subscription_id').references(() => clientSubscriptions.id, { onDelete: 'cascade' }),
  creditType: creditType('credit_type').notNull(),
  overageAmount: integer('overage_amount').notNull(),
  unitPrice: numeric('unit_price', { precision: 10, scale: 4 }).notNull(),
  totalCharge: numeric('total_charge', { precision: 10, scale: 2 }).notNull(),
  currency: text('currency').default('USD'),
  billingPeriodStart: timestamp('billing_period_start', { withTimezone: true }).notNull(),
  billingPeriodEnd: timestamp('billing_period_end', { withTimezone: true }).notNull(),
  chargedAt: timestamp('charged_at', { withTimezone: true }),
  status: text('status').default('pending').notNull(),
  externalChargeId: text('external_charge_id'),
  metadata: jsonb('metadata').default({}),
  deletedAt: timestamp('deleted_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => ({
  clientPeriodIndex: index('idx_overage_client_period').on(table.clientId, table.billingPeriodStart),
  statusIndex: index('idx_overage_status').on(table.status),
}));