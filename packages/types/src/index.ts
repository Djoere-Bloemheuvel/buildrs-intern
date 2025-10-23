/**
 * CENTRALIZED TYPES
 * 
 * This file contains the canonical type definitions used across the entire application.
 * These types ensure consistency between frontend, backend, and database layers.
 */

// ========================================
// SHARED PRIMITIVES
// ========================================
export type ID = string;

// ========================================
// USER & AUTHENTICATION
// ========================================
export interface UserProfile {
  id: ID; // Supabase Auth ID
  email: string;
  name?: string;
  avatarUrl?: string;
}

export interface Client {
  id: ID;
  userId: ID;
  name: string;
  domain?: string;
  createdAt: Date;
}

// ========================================
// CORE BUSINESS ENTITIES
// ========================================
export interface Company {
  id: ID;
  clientId: ID;
  name: string;
  domain?: string;
  size?: number;
  industry?: string;
  subIndustry?: string;
  // LOCATION ARCHITECTURE: location = country only, city/state separate
  location?: string; // Normalized country name (e.g. "Nederland", "Verenigde Staten")
  city?: string; // City name
  state?: string; // Province/state name
  linkedinUrl?: string;
  websiteUrl?: string;
  companySummary?: string;
  shortSummary?: string;
  keywords?: string[];
  createdAt: Date;
}

export interface Contact {
  id: ID;
  companyId: ID;
  clientId: ID;
  leadId?: ID; // Optional reference to leads table
  firstName: string;
  lastName?: string;
  email?: string;
  phone?: string;
  linkedinUrl?: string;
  functionGroup?: string; // Job function category (e.g. "IT", "Sales", "Marketing")
  jobTitle?: string; // Specific job title
  status: 'cold' | 'warm' | 'hot' | 'active' | 'closed';
  verified: boolean;
  tags?: string[];
  customFields?: Record<string, any>;
  // AUTOMATION TIMING:
  lastContactAt?: Date; // Last outreach attempt (21-day cooling period)
  nextCampaignDue?: Date; // When available for next campaign
  createdAt: Date;
  updatedAt: Date;
}

// ========================================
// CAMPAIGN & LEAD ENGINE
// ========================================
export type CampaignStatus = 'actief' | 'gepauzeerd' | 'concept' | 'gestopt' | 'voltooid';

export interface Campaign {
  id: ID;
  clientId: ID;
  name: string;
  status: CampaignStatus;
  isActive: boolean;
  emailsSent: number;
  replyRate: number;
  replies: number;
  conversions: number;
  createdAt: Date;
  updatedAt: Date;
  description?: string;
  targetAudience?: string;
  template?: string;
}

// ========================================
// DATABASE & FILTERING
// ========================================
export interface DatabaseContact {
  id: string;
  firstName: string;
  lastName?: string;
  email?: string;
  phone?: string;
  jobTitle?: string;
  functionGroup?: string;
  status: string;
  verified?: boolean;
  linkedinUrl?: string;
  companyId: string;
  companyName: string;
  companyDomain?: string;
  companySize?: number;
  industry?: string;
  subIndustry?: string;
  location?: string; // Country name
  city?: string;
  state?: string;
  companyLinkedinUrl?: string;
  marketSegment?: string;
  businessModel?: string;
}

export interface DatabaseFilters {
  functionGroup?: string[];
  industry?: string[];
  subIndustry?: string[];
  marketSegment?: string[];
  businessModel?: string[];
  companySize?: { min?: number; max?: number };
  location?: string[]; // Countries
  province?: string[]; // Provinces/States
}

// ========================================
// PAGINATION & API RESPONSES
// ========================================
export interface PaginationInfo {
  page: number;
  limit: number;
  offset: number;
  total: number;
  totalPages: number;
}

export interface DatabaseResponse {
  data: DatabaseContact[];
  total: number;
  pagination: PaginationInfo;
}

// ========================================
// FILTER OPTIONS & METADATA
// ========================================
export interface FilterOption {
  value: string;
  count?: number;
}

export interface LocationFilterOption extends FilterOption {
  // Locations are normalized Dutch country names
  value: string; // e.g. 'Nederland', 'Verenigde Staten'
}

// ========================================
// RPC FUNCTION TYPES (Re-export for convenience)
// ========================================
export interface ReadyContact {
  contact_id: string;
  first_name: string;
  last_name: string | null;
  email: string | null;
  phone: string | null;
  job_title: string | null;
  function_group: string | null;
  company_id: string;
  company_name: string;
  company_domain: string | null;
  company_location: string | null; // Normalized country name
  next_campaign_due: string | null; // ISO timestamp
  last_contact_at: string | null; // ISO timestamp
  days_since_last_contact: number | null;
}

export interface GetReadyContactsParams {
  target_client_id: string;
  limit_count?: number;
}

export interface CountReadyContactsParams {
  target_client_id: string;
}

export interface GetAvailableLeadsParams {
  q?: string | null;
  verified?: boolean | null;
  function_groups?: string[] | null;
  industries?: string[] | null;
  sub_industries?: string[] | null;
  locations?: string[] | null; // Countries
  market_segments?: string[] | null;
  business_models?: string[] | null;
  company_size_min?: number | null;
  company_size_max?: number | null;
  sort_by?: string;
  direction?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface CountAvailableLeadsParams {
  q?: string | null;
  verified?: boolean | null;
  function_groups?: string[] | null;
  industries?: string[] | null;
  sub_industries?: string[] | null;
  locations?: string[] | null; // Countries
  market_segments?: string[] | null;
  business_models?: string[] | null;
  company_size_min?: number | null;
  company_size_max?: number | null;
}

// ========================================
// PAYMENTS (Legacy - keep for compatibility)
// ========================================
export interface Payment {
  id: ID;
  userId?: ID | null;
  status?: string | null;
  amount?: number;
  currency?: string;
}

