import { pgTable, text, timestamp, uuid, integer, boolean, unique, index } from 'drizzle-orm/pg-core';
import { companies } from './companies';
import { clients } from './clients';

export const leads = pgTable('leads', {
  id: uuid('id').primaryKey().defaultRandom(),
  clientId: uuid('client_id').references(() => clients.id).notNull(),
  companyId: uuid('company_id').references(() => companies.id).notNull(),
  fullName: text('full_name'),
  firstName: text('first_name').notNull(),
  lastName: text('last_name'),
  email: text('email'),
  phone: text('phone'),
  jobTitle: text('job_title'),
  functionGroup: text('function_group'),
  verified: boolean('verified').default(false),
  conversions: integer('conversions').default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => ({
  // Multi-tenant unique constraints (replaces global unique)
  emailClientUnique: unique('leads_client_email_unique').on(table.clientId, table.email),
  // Performance indexes for common queries
  clientCompanyIndex: index('idx_leads_client_company').on(table.clientId, table.companyId),
  clientVerifiedIndex: index('idx_leads_client_verified').on(table.clientId, table.verified),
  clientFunctionIndex: index('idx_leads_client_function').on(table.clientId, table.functionGroup),
}));