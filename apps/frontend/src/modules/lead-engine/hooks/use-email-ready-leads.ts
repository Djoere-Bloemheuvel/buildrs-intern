import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../../../services/supabase';
import type { 
  EmailReadyLead, 
  GetEmailReadyLeadsParams,
  EmailReadyLeadsResponse 
} from '@newbuildrs/db';

interface UseEmailReadyLeadsReturn {
  leads: EmailReadyLead[];
  loading: boolean;
  error: string | null;
  total: number;
  totalPages: number;
  currentPage: number;
  refetch: () => void;
  setFilters: (params: Partial<GetEmailReadyLeadsParams>) => void;
  setPage: (page: number) => void;
}

interface UseEmailReadyLeadsOptions {
  initialParams?: Partial<GetEmailReadyLeadsParams>;
  enabled?: boolean;
}

export function useEmailReadyLeads(
  options: UseEmailReadyLeadsOptions = {}
): UseEmailReadyLeadsReturn {
  const { initialParams = {}, enabled = true } = options;
  
  const [leads, setLeads] = useState<EmailReadyLead[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [currentPage, setCurrentPage] = useState(initialParams.page || 1);
  
  const [filters, setFiltersState] = useState<GetEmailReadyLeadsParams>({
    page: 1,
    page_size: 25,
    sort_by: 'lead_created_at',
    direction: 'desc',
    ...initialParams
  });

  const totalPages = Math.ceil(total / (filters.page_size || 25));

  const fetchLeads = useCallback(async () => {
    if (!enabled) return;
    
    setLoading(true);
    setError(null);
    
    try {
      console.log('🔍 Fetching email ready leads with params:', filters);
      
      // Helper function to normalize arrays (empty arrays become null)
      const normalizeArray = (arr: any[] | null | undefined) => {
        return (Array.isArray(arr) && arr.length > 0) ? arr : null;
      };

      // Call the RPC function
      const { data: leadsData, error: leadsError } = await supabase
        .rpc('get_email_ready_leads', {
          q: filters.q || null,
          function_groups: normalizeArray(filters.function_groups),
          industries: normalizeArray(filters.industries),
          sub_industries: normalizeArray(filters.sub_industries),
          market_segments: normalizeArray(filters.market_segments),
          business_models: normalizeArray(filters.business_models),
          countries: normalizeArray(filters.countries),
          company_size_min: filters.company_size_min || null,
          company_size_max: filters.company_size_max || null,
          sort_by: filters.sort_by || 'lead_created_at',
          direction: filters.direction || 'desc',
          page: filters.page || 1,
          page_size: filters.page_size || 25
        });

      if (leadsError) {
        console.error('❌ Error fetching email ready leads:', leadsError);
        throw leadsError;
      }

      // Get count for pagination
      const { data: countData, error: countError } = await supabase
        .rpc('count_email_ready_leads', {
          q: filters.q || null,
          function_groups: normalizeArray(filters.function_groups),
          industries: normalizeArray(filters.industries),
          sub_industries: normalizeArray(filters.sub_industries),
          market_segments: normalizeArray(filters.market_segments),
          business_models: normalizeArray(filters.business_models),
          countries: normalizeArray(filters.countries),
          company_size_min: filters.company_size_min || null,
          company_size_max: filters.company_size_max || null
        });

      if (countError) {
        console.error('❌ Error counting email ready leads:', countError);
        throw countError;
      }

      const totalCount = countData?.[0]?.total || 0;
      
      console.log('✅ Fetched email ready leads:', {
        count: leadsData?.length || 0,
        total: totalCount,
        page: filters.page
      });

      setLeads(leadsData || []);
      setTotal(Number(totalCount));
      setCurrentPage(filters.page || 1);

    } catch (err) {
      console.error('❌ Email ready leads fetch error:', err);
      setError(err instanceof Error ? err.message : 'An error occurred fetching email ready leads');
      setLeads([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [filters, enabled]);

  const setFilters = useCallback((newParams: Partial<GetEmailReadyLeadsParams>) => {
    setFiltersState(prev => ({
      ...prev,
      ...newParams,
      // Reset to page 1 when filters change (unless page is explicitly provided)
      page: newParams.page ?? 1
    }));
  }, []);

  const setPage = useCallback((page: number) => {
    setFiltersState(prev => ({ ...prev, page }));
  }, []);

  const refetch = useCallback(() => {
    fetchLeads();
  }, [fetchLeads]);

  // Fetch data when filters change
  useEffect(() => {
    fetchLeads();
  }, [fetchLeads]);

  return {
    leads,
    loading,
    error,
    total,
    totalPages,
    currentPage,
    refetch,
    setFilters,
    setPage
  };
}