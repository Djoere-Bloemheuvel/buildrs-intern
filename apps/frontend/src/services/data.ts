import { supabase } from './supabase';

// Lead Types
export interface Lead {
  id: string;
  client_id: string;
  company_id: string;
  full_name?: string;
  first_name: string;
  last_name?: string;
  email?: string;
  phone?: string;
  job_title?: string;
  function_group?: string;
  verified: boolean;
  conversions: number;
  created_at: string;
  updated_at: string;
}

// Company Types (minimal for lead database)
export interface Company {
  id: string;
  name: string;
  domain?: string;
  size?: number;
  industry?: string;
  sub_industry?: string;
  location?: string;
  linkedin_url?: string;
  website_url?: string;
  company_summary?: string;
  short_summary?: string;
  keywords?: any;
  created_at: string;
}

// Data Service - Focus on leads and database functionality only
export const dataService = {
  // Leads
  async getLeads(): Promise<Lead[]> {
    const { data, error } = await supabase
      .from('leads')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching leads:', error);
      throw error;
    }

    return data || [];
  },

  // Available leads (using Edge Function for complex filtering)
  async getAvailableLeads(filters?: {
    q?: string;
    verified?: boolean;
    functionGroups?: string[];
    industries?: string[];
    subIndustries?: string[];
    locations?: string[];
    companySize?: { min?: number; max?: number };
    sortBy?: string;
    direction?: 'asc' | 'desc';
    page?: number;
    pageSize?: number;
  }): Promise<{ items: Lead[]; total: number; page: number; pageSize: number }> {
    const { data, error } = await supabase.functions.invoke('leads', {
      body: filters || {}
    });

    if (error) {
      console.error('Error fetching available leads:', error);
      throw error;
    }

    return data;
  },

  // Company data for leads database
  async getCompaniesForLeads(): Promise<Company[]> {
    const { data, error } = await supabase
      .from('companies')
      .select('id, name, domain, industry, location, size, created_at')
      .order('name', { ascending: true });

    if (error) {
      console.error('Error fetching companies:', error);
      throw error;
    }

    return data || [];
  },

  // Search companies for lead database
  async searchCompanies(query?: string, limit = 25): Promise<Company[]> {
    if (!query || query.trim().length < 1) {
      return [];
    }
    
    const searchTerm = query.trim().toLowerCase();
    
    const { data, error } = await supabase
      .from('companies')
      .select('id, name, domain, industry, location, size, created_at')
      .or(`name.ilike.${searchTerm}%,domain.ilike.${searchTerm}%`)
      .order('name', { ascending: true })
      .limit(limit);

    if (error) {
      console.error('Error searching companies:', error);
      throw error;
    }

    return data || [];
  },
};