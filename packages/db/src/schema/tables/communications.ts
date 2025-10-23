import { pgTable, text, timestamp, uuid, jsonb } from 'drizzle-orm/pg-core';
import { clients } from './clients';
import { contacts } from './contacts';
import { campaigns } from './campaigns';

export const communications = pgTable('communications', {
  id: uuid('id').primaryKey().defaultRandom(),
  clientId: uuid('client_id').references(() => clients.id).notNull(),
  contactId: uuid('contact_id').references(() => contacts.id),
  campaignId: uuid('campaign_id').references(() => campaigns.id),
  channel: text('channel').notNull(), // e.g. email, linkedin, call
  direction: text('direction').notNull(), // enum: inbound, outbound
  type: text('type').notNull(), // e.g. message, note, call, meeting
  content: text('content'),
  sentiment: text('sentiment'), // positive, neutral, negative
  metadata: jsonb('metadata'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

