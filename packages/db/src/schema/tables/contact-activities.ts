import { pgTable, text, timestamp, uuid, jsonb, index } from 'drizzle-orm/pg-core';
import { contacts } from './contacts';
import { clients } from './clients';
import { users } from './users';

export const contactActivities = pgTable('contact_activities', {
  id: uuid('id').primaryKey().defaultRandom(),
  contactId: uuid('contact_id').references(() => contacts.id, { onDelete: 'cascade' }).notNull(),
  clientId: uuid('client_id').references(() => clients.id).notNull(),
  userId: text('user_id').references(() => users.id).notNull(), // Who performed the activity
  
  // Activity details
  type: text('type').notNull(), // email, call, meeting, note, status_change, tag_added, etc.
  title: text('title').notNull(),
  description: text('description'),
  metadata: jsonb('metadata').$type<Record<string, any>>().default({}), // Flexible data for different activity types
  
  // Timestamps
  activityAt: timestamp('activity_at', { withTimezone: true }).notNull(), // When the activity occurred
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => {
  return {
    // Multi-tenant and performance indexes
    clientContactIndex: index('idx_contact_activities_client_contact').on(table.clientId, table.contactId),
    clientContactActivityIndex: index('idx_contact_activities_client_contact_activity').on(table.clientId, table.contactId, table.activityAt),
    clientTypeIndex: index('idx_contact_activities_client_type').on(table.clientId, table.type),
    contactTimelineIndex: index('idx_contact_activities_timeline').on(table.contactId, table.activityAt),
  };
});