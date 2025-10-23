import { pgTable, text, integer, timestamp, uuid, jsonb, boolean } from 'drizzle-orm/pg-core';
import { clients } from './clients';

export const campaigns = pgTable('campaigns', {
  id: uuid('id').primaryKey().defaultRandom(),
  clientId: uuid('client_id').references(() => clients.id).notNull(),
  name: text('name').notNull(),
  status: text('status').notNull(), // enum: planned, running, paused, completed
  priority: integer('priority').default(0).notNull(),
  channel: text('channel').notNull(), // e.g. email, linkedin, abm
  audienceFilter: jsonb('audience_filter'),
  autoAssignEnabled: boolean('auto_assign_enabled').default(false).notNull(),
  // A/B/C content fields
  subjectA: text('subject_a'),
  subjectB: text('subject_b'),
  subjectC: text('subject_c'),
  emailA: text('email_a'),
  emailB: text('email_b'),
  emailC: text('email_c'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

