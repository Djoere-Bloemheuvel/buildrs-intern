import { pgTable, text, timestamp, uuid, unique, index } from 'drizzle-orm/pg-core';
import { clients } from './clients';

export const pipelines = pgTable('pipelines', {
  id: uuid('id').primaryKey().defaultRandom(),
  clientId: uuid('client_id').references(() => clients.id, { onDelete: 'cascade' }).notNull(),
  name: text('name').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => ({
  // Unique constraint - één pipeline name per client
  uniqueClientPipelineName: unique('unique_client_pipeline_name').on(table.clientId, table.name),
  // Index voor performance op client queries
  clientIdIndex: index('pipelines_client_id_idx').on(table.clientId),
  // Index voor name searches binnen client
  clientNameIndex: index('pipelines_client_name_idx').on(table.clientId, table.name),
}));