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
  location?: string;
  city?: string;
  state?: string;
  companyLinkedinUrl?: string;
  marketSegment?: string; // NEW: Market Segment column
  businessModel?: string; // NEW: Business Model column
}

// Filter with include/exclude support
export interface FilterWithExclude {
  include?: string[];
  exclude?: string[];
}

export interface DatabaseFilters {
  // Contact/Lead filters
  functionGroup?: string[] | FilterWithExclude; // leads.function_group
  seniority?: string[] | FilterWithExclude; // leads.seniority  
  jobTitle?: string[] | FilterWithExclude; // leads.job_title
  
  // Company industry/business filters
  industry?: string[] | FilterWithExclude; // companies.ai_industry  
  subIndustry?: string[] | FilterWithExclude; // companies.ai_subindustry
  marketSegment?: string[] | FilterWithExclude; // companies.market_segment
  businessModel?: string[] | FilterWithExclude; // companies.business_model
  linkedinIndustry?: string[] | FilterWithExclude; // companies.linkedin_industry
  
  // Company size/financial filters
  employeeCount?: { min?: number; max?: number }; // companies.employee_count (TEXT field with numeric ranges)
  revenueRange?: string[] | FilterWithExclude; // companies.revenue_range
  foundedYear?: { min?: number; max?: number }; // companies.founded_year
  
  // Location filters
  country?: string[] | FilterWithExclude; // companies.country
  state?: string[] | FilterWithExclude; // companies.state (provincie)
  city?: string[] | FilterWithExclude; // companies.city
  
  // Technology filters
  technologies?: string[] | FilterWithExclude; // companies.company_technologies (array field)
  keywords?: string[] | FilterWithExclude; // companies.company_keywords (array field)
}

// Helper functions for include/exclude filter management
export function getFilterInclude(filter: string[] | FilterWithExclude | undefined): string[] {
  if (!filter) return []; // Keep current behavior for now
  if (Array.isArray(filter)) return filter;
  return filter.include || [];
}

export function getFilterExclude(filter: string[] | FilterWithExclude | undefined): string[] {
  if (!filter) return [];
  if (Array.isArray(filter)) return [];
  return filter.exclude || [];
}

export function createFilterWithExclude(include: string[], exclude: string[]): string[] | FilterWithExclude | undefined {
  if (include.length === 0 && exclude.length === 0) return undefined;
  if (exclude.length === 0) return include;
  return { include, exclude };
}

export interface DatabaseResponse {
  data: DatabaseContact[];
  total: number;
  pagination: {
    page: number;
    limit: number;
    offset: number;
    totalPages: number;
  };
}

// Helper functions for filter handling
export const isFilterWithExclude = (filter: string[] | FilterWithExclude | undefined): filter is FilterWithExclude => {
  return filter !== undefined && !Array.isArray(filter) && typeof filter === 'object';
};

export const getFilterInclude = (filter: string[] | FilterWithExclude | undefined): string[] => {
  if (Array.isArray(filter)) return filter;
  if (isFilterWithExclude(filter)) return filter.include || [];
  return [];
};

export const getFilterExclude = (filter: string[] | FilterWithExclude | undefined): string[] => {
  if (isFilterWithExclude(filter)) return filter.exclude || [];
  return [];
};

export const createFilterWithExclude = (include: string[], exclude: string[]): FilterWithExclude | string[] | undefined => {
  // If no exclude values and include values exist, use simple array format for backward compatibility
  if (exclude.length === 0 && include.length > 0) {
    return include;
  }
  
  // If we have exclude values or both are empty, use FilterWithExclude format
  if (exclude.length > 0 || include.length > 0) {
    return { include: include.length > 0 ? include : undefined, exclude: exclude.length > 0 ? exclude : undefined };
  }
  
  // If both are empty, return undefined
  return undefined;
};