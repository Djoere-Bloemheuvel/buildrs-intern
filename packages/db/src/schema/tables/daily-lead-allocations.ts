import { pgTable, text, timestamp, uuid, integer, date, primaryKey, index } from 'drizzle-orm/pg-core';
import { clients } from './clients';

export const dailyLeadAllocations = pgTable('daily_lead_allocations', {
  id: uuid('id').primaryKey().defaultRandom(),
  clientId: uuid('client_id').references(() => clients.id, { onDelete: 'cascade' }).notNull(),
  date: date('date').notNull(), // YYYY-MM-DD format
  
  // Daily limits based on subscription plan
  dailyLimit: integer('daily_limit').notNull(), // 200, 300, or 400
  
  // Usage tracking
  leadsAllocated: integer('leads_allocated').notNull().default(0),
  leadsRemaining: integer('leads_remaining').notNull(),
  
  // Metadata
  isWeekday: text('is_weekday').notNull(), // 'true' or 'false' - only weekdays count towards limit
  
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => ({
  // Compound unique key to ensure one record per client per day
  clientDateUnique: primaryKey({ columns: [table.clientId, table.date] }),
  // Index for fast date-based queries
  dateIdx: index('daily_lead_allocations_date_idx').on(table.date),
  // Index for client-based queries
  clientIdx: index('daily_lead_allocations_client_idx').on(table.clientId),
}));

export const leadAllocationHistory = pgTable('lead_allocation_history', {
  id: uuid('id').primaryKey().defaultRandom(),
  clientId: uuid('client_id').references(() => clients.id, { onDelete: 'cascade' }).notNull(),
  campaignId: uuid('campaign_id').notNull(), // References campaigns table
  
  // Allocation details
  leadsAllocated: integer('leads_allocated').notNull(),
  allocationDate: date('allocation_date').notNull(),
  
  // Campaign context
  campaignName: text('campaign_name').notNull(),
  segmentIds: text('segment_ids').array(), // Array of segment IDs used
  
  // Timestamps
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => ({
  // Index for fast client-based queries
  clientIdx: index('lead_allocation_history_client_idx').on(table.clientId),
  // Index for date-based queries
  dateIdx: index('lead_allocation_history_date_idx').on(table.allocationDate),
  // Index for campaign-based queries
  campaignIdx: index('lead_allocation_history_campaign_idx').on(table.campaignId),
}));