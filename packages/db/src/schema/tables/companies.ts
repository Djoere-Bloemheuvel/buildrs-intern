import { pgTable, text, integer, timestamp, uuid, jsonb, unique, index } from 'drizzle-orm/pg-core';
import { clients } from './clients';

export const companies = pgTable('companies', {
  id: uuid('id').primaryKey().defaultRandom(),
  clientId: uuid('client_id').references(() => clients.id).notNull(),
  name: text('name').notNull(),
  domain: text('domain'),
  size: integer('size'),
  employeeCount: integer('employee_count'),
  industry: text('industry'),
  subIndustry: text('sub_industry'),
  // LOCATION DATA ARCHITECTURE (CRITICAL):
  // location = Normalized Dutch country name ONLY (e.g., "Nederland", "Verenigde Staten")
  // Use packages/db/src/utils/country-normalization.ts for consistency
  // city/state = Separate granular location data (not used for filtering)
  location: text('location'), // Normalized country name - see country-normalization.ts
  city: text('city'), // City name (granular location data)
  state: text('state'), // State/province name (granular location data)
  linkedinUrl: text('linkedin_url'),
  websiteUrl: text('website_url'),
  companySummary: text('company_summary'),
  shortSummary: text('short_summary'),
  keywords: jsonb('keywords'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => {
  return {
    // Multi-tenant unique constraints (replaces global unique)
    domainClientUnique: unique('companies_client_domain_unique').on(table.clientId, table.domain),
    // Performance indexes for common queries
    clientIndustryIndex: index('idx_companies_client_industry').on(table.clientId, table.industry),
    clientLocationIndex: index('idx_companies_client_location').on(table.clientId, table.location),
    clientSizeIndex: index('idx_companies_client_size').on(table.clientId, table.size),
    // Blazing-fast search indexes for typeahead
    clientNameSearchIndex: index('idx_companies_client_name_search').on(table.clientId, table.name),
    clientDomainSearchIndex: index('idx_companies_client_domain_search').on(table.clientId, table.domain),
    // Additional performance index for name-based queries
    clientNamePerformanceIndex: index('idx_companies_client_name_performance').on(table.clientId, table.name, table.domain),
  };
});


