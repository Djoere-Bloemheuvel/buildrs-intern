/**
 * RPC Function Types
 * 
 * TypeScript definitions for Supabase RPC functions.
 * These types ensure type safety when calling RPC functions from the frontend.
 */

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

// Existing RPC function types (for reference)
export interface GetAvailableLeadsParams {
  q?: string | null;
  verified?: boolean | null;
  function_groups?: string[] | null;
  industries?: string[] | null;
  sub_industries?: string[] | null;
  locations?: string[] | null; // Now represents countries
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
  locations?: string[] | null; // Now represents countries
  market_segments?: string[] | null;
  business_models?: string[] | null;
  company_size_min?: number | null;
  company_size_max?: number | null;
}

// Filter option types
export interface FilterOption {
  value: string;
  count?: number;
}

export interface LocationFilterOption extends FilterOption {
  // Locations are now countries (normalized Dutch names)
  value: string; // e.g. 'Nederland', 'Verenigde Staten'
}

// RPC function return types for filter options
export type GetAvailableFunctionGroupsResponse = Array<{ function_group: string }>;
export type GetAvailableIndustriesResponse = Array<{ industry: string }>;
export type GetAvailableLocationsResponse = Array<{ location: string }>; // Countries
export type GetAvailableMarketSegmentsResponse = Array<{ market_segment: string }>;
export type GetAvailableBusinessModelsResponse = Array<{ business_model: string }>;