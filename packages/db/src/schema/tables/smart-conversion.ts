import { pgTable, text, timestamp, uuid, integer, boolean, jsonb, unique, index, date } from 'drizzle-orm/pg-core';
import { clients } from './clients';
import { leads } from './leads';

// Smart conversion configuration table (one per tenant)
export const smartConversion = pgTable('smart_conversion', {
  id: uuid('id').primaryKey().defaultRandom(),
  clientId: uuid('client_id').references(() => clients.id, { onDelete: 'cascade' }).notNull(),
  isEnabled: boolean('is_enabled').notNull().default(false),
  dailyLeadQuota: integer('daily_lead_quota').notNull(),
  // Filters JSON structure:
  // {
  //   "functionGroup": ["IT", "Sales", "Executive"],
  //   "industry": ["Technology", "Healthcare"],
  //   "subIndustry": ["Software", "Medical"],
  //   "location": ["Nederland", "Verenigde Staten"],
  //   "companySize": {"min": 10, "max": 500}
  // }
  filters: jsonb('filters').notNull().default('{}'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => ({
  // One configuration per client
  clientUnique: unique('smart_conversion_client_unique').on(table.clientId),
  // Performance indexes
  clientEnabledIndex: index('idx_smart_conversion_client_enabled').on(table.clientId, table.isEnabled),
}));

// Daily claims tracking to prevent duplicate picks on same day
export const smartConversionDailyClaims = pgTable('smart_conversion_daily_claims', {
  clientId: uuid('client_id').references(() => clients.id, { onDelete: 'cascade' }).notNull(),
  leadId: uuid('lead_id').references(() => leads.id, { onDelete: 'cascade' }).notNull(),
  claimedOn: date('claimed_on').notNull().defaultNow(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => ({
  // Unique claim per lead per day per client
  uniqueClaim: unique('smart_conversion_daily_claims_unique').on(table.clientId, table.leadId, table.claimedOn),
  // Performance indexes for queries
  clientDateIndex: index('idx_smart_conversion_claims_client_date').on(table.clientId, table.claimedOn),
  dateIndex: index('idx_smart_conversion_claims_date').on(table.claimedOn),
}));

// TypeScript types for the filters JSON structure
export interface SmartConversionFilters {
  functionGroup?: string[];
  industry?: string[];
  subIndustry?: string[];
  location?: string[];
  companySize?: {
    min?: number;
    max?: number;
  };
}

// Type for the available_leads view result
export interface AvailableLead {
  lead_id: string;
  company_id: string;
  first_name: string;
  last_name: string | null;
  email: string | null;
  job_title: string | null;
  function_group: string | null;
  verified: boolean;
  conversions: number;
  created_at: Date;
  updated_at: Date;
  company_name: string;
  company_domain: string | null;
  company_size: number | null;
  industry: string | null;
  sub_industry: string | null;
  location: string | null;
}

// Type for the smart_conversion_pick_and_claim RPC result
export interface SmartConversionPickResult {
  lead_id: string;
  company_id: string;
  first_name: string;
  last_name: string | null;
  email: string | null;
  job_title: string | null;
  company_name: string;
  company_domain: string | null;
  verified: boolean;
  conversions: number;
  created_at: Date;
}

// Type for the smart_conversion_stats_today RPC result
export interface SmartConversionStats {
  claimed_count: number;
  daily_quota: number;
  remaining: number;
  is_enabled: boolean;
}