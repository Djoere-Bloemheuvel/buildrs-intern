import { pgTable, text, timestamp, uuid, unique } from 'drizzle-orm/pg-core';
import { campaigns } from './campaigns';
import { contacts } from './contacts';

export const campaignContacts = pgTable('campaign_contacts', {
  id: uuid('id').primaryKey().defaultRandom(),
  campaignId: uuid('campaign_id').references(() => campaigns.id).notNull(),
  contactId: uuid('contact_id').references(() => contacts.id).notNull(),
  status: text('status').notNull(), // enum: planned, active, completed, coolingdown
  linkedinConnectedAt: timestamp('linkedin_connected_at', { withTimezone: true }),
  linkedinRepliedAt: timestamp('linkedin_replied_at', { withTimezone: true }),
  responseType: text('response_type'), // positive, neutral, negative, meeting
  channel: text('channel').notNull(), // email, linkedin, abm
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  unique('unique_campaign_contact').on(table.campaignId, table.contactId)
]);

