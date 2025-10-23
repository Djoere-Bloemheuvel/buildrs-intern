import { pgTable, text, timestamp, uuid, jsonb } from 'drizzle-orm/pg-core';
import { clients } from './clients';

export const propositions = pgTable('propositions', {
  id: uuid('id').primaryKey().defaultRandom(),
  clientId: uuid('client_id').references(() => clients.id).notNull(),
  name: text('name').notNull(),
  description: text('description').notNull(),
  targetAudience: text('target_audience'),
  valueProposition: text('value_proposition'),
  useCases: jsonb('use_cases'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

