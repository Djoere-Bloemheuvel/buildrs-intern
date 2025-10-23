import { pgTable, text, uuid, timestamp } from 'drizzle-orm/pg-core';
import { clients } from './clients';

export const users: ReturnType<typeof pgTable> = pgTable('users', {
  id: uuid('id').primaryKey(), // Supabase Auth user id
  email: text('email').notNull().unique(),
  fullName: text('full_name'),
  activeClientId: uuid('active_client_id').references(() => clients.id),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

