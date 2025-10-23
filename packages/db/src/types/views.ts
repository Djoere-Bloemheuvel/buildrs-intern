/**
 * Database View Types
 * 
 * TypeScript definitions for database views.
 * These types ensure type safety when working with view data from the database.
 */

export interface EmailReadyLead {
  // Lead fields
  lead_id: string;
  first_name: string;
  last_name: string | null;
  full_name: string;
  email: string;
  phone: string | null;
  job_title: string | null;
  function_group: string | null;
  seniority: string | null;
  linkedin_url: string | null;
  email_status: string;
  contact_conversions: number;
  reply_count: number;
  positive_reply_count: number;
  aggressive_reply_count: number;
  do_not_contact: boolean;
  lead_created_at: string; // ISO timestamp
  lead_updated_at: string; // ISO timestamp
  linkedin_id: string | null;
  ai_functions_enriched: boolean;
  enrichment_attempt_count: string; // numeric as string from DB
  
  // Company fields
  company_id: string;
  company_name: string | null;
  company_domain: string;
  website: string | null;
  employee_count: string | null; // TEXT field with ranges like "1-10", "11-50"
  revenue_range: string | null;
  ai_industry: string | null;
  ai_subindustry: string | null;
  market_segment: string | null;
  business_model: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  company_linkedin_url: string | null;
  linkedin_description: string | null;
  founded_year: string | null;
  linkedin_industry: string | null;
  ai_enriched: boolean;
  ai_summary: string | null;
  ai_description: string | null;
  company_phone: string | null;
  company_keywords: string[] | null;
  company_technologies: string[] | null;
  industry_id: string | null;
  company_country_code: string | null;
  enrichment_errors: string; // numeric as string from DB
  company_linkedin_id: string | null;
  linkedin_location: string | null;
  company_created_at: string; // ISO timestamp
  company_updated_at: string; // ISO timestamp
}

// Parameters for querying email ready leads
export interface GetEmailReadyLeadsParams {
  // Pagination
  page?: number;
  page_size?: number;
  
  // Filters
  q?: string | null; // Search query
  function_groups?: string[] | null;
  industries?: string[] | null;
  sub_industries?: string[] | null;
  market_segments?: string[] | null;
  business_models?: string[] | null;
  countries?: string[] | null;
  company_size_min?: number | null;
  company_size_max?: number | null;
  
  // Sorting
  sort_by?: 'created_at' | 'full_name' | 'company_name' | 'contact_conversions';
  direction?: 'asc' | 'desc';
}

// Response type for paginated email ready leads
export interface EmailReadyLeadsResponse {
  data: EmailReadyLead[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

// Count parameters (subset of query params, no pagination/sorting)
export interface CountEmailReadyLeadsParams {
  q?: string | null;
  function_groups?: string[] | null;
  industries?: string[] | null;
  sub_industries?: string[] | null;
  market_segments?: string[] | null;
  business_models?: string[] | null;
  countries?: string[] | null;
  company_size_min?: number | null;
  company_size_max?: number | null;
}