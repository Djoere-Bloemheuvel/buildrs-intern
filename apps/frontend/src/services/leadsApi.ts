/**
 * @deprecated This API service has been replaced by the module-based database API.
 * Use modules/database/ API endpoints instead.
 * This file is kept for reference but should not be used in new code.
 */
export interface Lead {
  lead_id: string;
  company_id: string;
  full_name: string;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  job_title?: string;
  function_group?: string;
  verified?: boolean;
  created_at: string;
  updated_at: string;
  company_name: string;
  company_industry?: string;
  company_sub_industry?: string;
  company_location?: string;
  company_state?: string;
  company_linkedin_url?: string;
  company_website_url?: string;
  company_summary?: string;
  linkedin_url?: string;
  conversions: number;
  company?: {
    size?: number;
    [key: string]: any;
  };
}

export interface LeadsQuery {
  page?: number;
  pageSize?: number;
  q?: string;
  verified?: boolean;
  functionGroup?: string; // Backward compatibility
  functionGroups?: string[]; // New multi-select support
  industries?: string[];
  locations?: string[];
  companySize?: {
    min?: number;
    max?: number;
  };
  sortBy?: 'created_at' | 'full_name' | 'company_name' | 'conversions' | 'verified';
  direction?: 'asc' | 'desc';
}

export interface LeadsResponse {
  items: Lead[];
  page: number;
  pageSize: number;
  total: number;
}

export const fetchLeads = async (params: LeadsQuery = {}): Promise<LeadsResponse> => {
  const queryParams = new URLSearchParams();
  
  if (params.page) queryParams.set('page', params.page.toString());
  if (params.pageSize) queryParams.set('pageSize', params.pageSize.toString());
  if (params.q) queryParams.set('q', params.q);
  if (params.verified !== undefined) queryParams.set('verified', params.verified.toString());
  
  // Backward compatibility support
  if (params.functionGroup) queryParams.set('functionGroup', params.functionGroup);
  
  // New multi-filter support
  if (params.functionGroups && params.functionGroups.length > 0) {
    queryParams.set('functionGroups', params.functionGroups.join(','));
  }
  if (params.industries && params.industries.length > 0) {
    queryParams.set('industries', params.industries.join(','));
  }
  if (params.locations && params.locations.length > 0) {
    queryParams.set('locations', params.locations.join(','));
  }
  if (params.companySize) {
    if (params.companySize.min !== undefined) {
      queryParams.set('companySizeMin', params.companySize.min.toString());
    }
    if (params.companySize.max !== undefined) {
      queryParams.set('companySizeMax', params.companySize.max.toString());
    }
  }
  
  if (params.sortBy) queryParams.set('sortBy', params.sortBy);
  if (params.direction) queryParams.set('direction', params.direction);

  const response = await fetch(`/api/leads?${queryParams.toString()}`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include',
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ error: 'Onbekende fout' }));
    throw new Error(errorData.error || 'Fout bij ophalen van leads');
  }

  return response.json();
};