import { pgTable, text, timestamp, uuid, jsonb, integer, index } from 'drizzle-orm/pg-core';
import { clients } from './clients';

export const segments = pgTable('segments', {
  id: uuid('id').primaryKey().defaultRandom(),
  clientId: uuid('client_id').references(() => clients.id).notNull(),
  name: text('name').notNull(),
  description: text('description'),
  filters: jsonb('filters').notNull(),
  leadCount: integer('lead_count').default(0).notNull(),
  lastUpdated: timestamp('last_updated', { withTimezone: true }).defaultNow().notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => ({
  // Performance indexes for common queries
  clientIdIndex: index('idx_segments_client_id').on(table.clientId),
  clientNameIndex: index('idx_segments_client_name').on(table.clientId, table.name),
  clientUpdatedIndex: index('idx_segments_client_updated').on(table.clientId, table.lastUpdated),
}));