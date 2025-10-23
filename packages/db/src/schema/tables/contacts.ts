import { pgTable, text, timestamp, uuid, unique, index, boolean, jsonb } from 'drizzle-orm/pg-core';
import { companies } from './companies';
import { clients } from './clients';
import { leads } from './leads';

export const contacts = pgTable('contacts', {
  id: uuid('id').primaryKey().defaultRandom(),
  companyId: uuid('company_id').references(() => companies.id).notNull(),
  clientId: uuid('client_id').references(() => clients.id).notNull(),
  leadId: uuid('lead_id').references(() => leads.id), // Optional reference to leads table
  firstName: text('first_name').notNull(),
  lastName: text('last_name'),
  email: text('email'),
  phone: text('phone'),
  linkedinUrl: text('linkedin_url'),
  functionGroup: text('function_group'), // Job function category (e.g. "IT", "Sales", "Marketing")
  jobTitle: text('job_title'), // Specific job title (e.g. "Senior Developer", "Sales Manager")
  status: text('status').default('cold').notNull(), // Contact temperature: cold, warm, hot, active, closed
  verified: boolean('verified').default(false).notNull(),
  tags: jsonb('tags').$type<string[]>().default([]),
  customFields: jsonb('custom_fields').$type<Record<string, any>>().default({}),
  // AUTOMATION TIMING FIELDS:
  // lastContactAt = Last outreach attempt (used for 21-day cooling period)
  // nextCampaignDue = When this contact becomes available for next campaign
  lastContactAt: timestamp('last_contact_at', { withTimezone: true }),
  nextCampaignDue: timestamp('next_campaign_due', { withTimezone: true }).defaultNow(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => {
  return {
    // Multi-tenant unique constraints (replaces global unique)
    emailClientUnique: unique('contacts_client_email_unique').on(table.clientId, table.email),
    // Performance indexes
    clientLeadIndex: index('idx_contacts_client_lead').on(table.clientId, table.leadId),
    clientCompanyIndex: index('idx_contacts_client_company').on(table.clientId, table.companyId),
    // Blazing-fast search indexes for typeahead
    clientCompanyNameSearchIndex: index('idx_contacts_client_company_name_search').on(table.clientId, table.companyId, table.firstName),
    clientNameSearchIndex: index('idx_contacts_client_name_search').on(table.clientId, table.firstName, table.lastName),
    clientEmailSearchIndex: index('idx_contacts_client_email_search').on(table.clientId, table.email),
    // Composite index for company-filtered contact searches
    companyContactsIndex: index('idx_contacts_company_filtered').on(table.companyId, table.clientId, table.firstName),
    // CRM-specific indexes
    clientStatusIndex: index('idx_contacts_client_status').on(table.clientId, table.status),
    clientVerifiedIndex: index('idx_contacts_client_verified').on(table.clientId, table.verified),
    clientLastContactIndex: index('idx_contacts_client_last_contact').on(table.clientId, table.lastContactAt),
    clientNextCampaignDueIndex: index('idx_contacts_client_next_campaign_due').on(table.clientId, table.nextCampaignDue),
    clientReadyCampaignsIndex: index('idx_contacts_ready_campaigns').on(table.clientId, table.nextCampaignDue, table.lastContactAt, table.createdAt),
    clientFunctionGroupIndex: index('idx_contacts_client_function_group').on(table.clientId, table.functionGroup),
  };
});


