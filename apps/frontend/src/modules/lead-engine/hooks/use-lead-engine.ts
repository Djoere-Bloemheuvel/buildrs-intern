import { useState, useEffect, useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CampaignService } from '../services/campaignService';
import { useTenant } from '../../../contexts/TenantContext';
import { 
  UseLeadEngineReturn, 
  LeadEngineTab, 
  CampaignFilters, 
  Campaign, 
  CampaignMetrics, 
  PaginationInfo,
  CampaignStatus
} from '../types';

const DEFAULT_PAGE_SIZE = 10;

export function useLeadEngine(): UseLeadEngineReturn {
  const [searchParams, setSearchParams] = useSearchParams();
  const { activeClientId } = useTenant();
  
  // State
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [metrics, setMetrics] = useState<CampaignMetrics>({
    totalEmailsSent: 0,
    averageReplyRate: 0,
    totalReplies: 0,
    totalConversions: 0
  });
  const [pagination, setPagination] = useState<PaginationInfo>({
    page: 1,
    pageSize: DEFAULT_PAGE_SIZE,
    total: 0,
    totalPages: 0
  });
  const [isLoading, setIsLoading] = useState(false);
  const [isError, setIsError] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  // Get current state from URL
  const currentTab = (searchParams.get('tab') as LeadEngineTab) || 'campaigns';
  const currentPage = parseInt(searchParams.get('page') || '1', 10);
  const pageSize = parseInt(searchParams.get('pageSize') || DEFAULT_PAGE_SIZE.toString(), 10);
  
  // Build filters from URL params - memoized to prevent infinite loops
  const filters = useMemo((): CampaignFilters => {
    const search = searchParams.get('search') || '';
    const statusParam = searchParams.get('status');
    const isActiveParam = searchParams.get('isActive');
    
    return {
      search: search || undefined,
      status: statusParam ? (statusParam.split(',') as CampaignStatus[]) : undefined,
      isActive: isActiveParam ? isActiveParam === 'true' : undefined,
      dateRange: undefined // Could be implemented later
    };
  }, [searchParams]);

  // Fetch campaigns
  const fetchCampaigns = useCallback(async () => {
    console.log('🔍 fetchCampaigns called:', { currentTab, activeClientId, filters });
    
    if (currentTab !== 'campaigns') {
      console.log('❌ Not campaigns tab, skipping fetch');
      return;
    }
    
    if (!activeClientId) {
      console.log('❌ No activeClientId, skipping fetch');
      return;
    }
    
    console.log('✅ Fetching campaigns for client:', activeClientId);
    setIsLoading(true);
    setIsError(false);
    setError(null);

    try {
      const response = await CampaignService.getCampaigns(activeClientId, filters, currentPage, pageSize);
      console.log('📊 Campaign service response:', response);
      setCampaigns(response.campaigns);
      setMetrics(response.metrics);
      setPagination(response.pagination);
    } catch (err) {
      console.error('❌ Error fetching campaigns:', err);
      setIsError(true);
      setError(err instanceof Error ? err : new Error('Failed to fetch campaigns'));
      setCampaigns([]);
      setMetrics({
        totalEmailsSent: 0,
        averageReplyRate: 0,
        totalReplies: 0,
        totalConversions: 0
      });
    } finally {
      setIsLoading(false);
    }
  }, [currentTab, activeClientId, filters, currentPage, pageSize]);

  // Actions
  const setCurrentTab = useCallback((tab: LeadEngineTab) => {
    const newParams = new URLSearchParams(searchParams);
    newParams.set('tab', tab);
    newParams.delete('page'); // Reset page when changing tabs
    setSearchParams(newParams);
  }, [searchParams, setSearchParams]);

  const setFilters = useCallback((newFilters: Partial<CampaignFilters>) => {
    const newParams = new URLSearchParams(searchParams);
    
    // Update search
    if (newFilters.search !== undefined) {
      if (newFilters.search) {
        newParams.set('search', newFilters.search);
      } else {
        newParams.delete('search');
      }
    }
    
    // Update status
    if (newFilters.status !== undefined) {
      if (newFilters.status && newFilters.status.length > 0) {
        newParams.set('status', newFilters.status.join(','));
      } else {
        newParams.delete('status');
      }
    }
    
    // Update isActive
    if (newFilters.isActive !== undefined) {
      newParams.set('isActive', newFilters.isActive.toString());
    }
    
    // Reset page when filters change
    newParams.delete('page');
    
    setSearchParams(newParams);
  }, [searchParams, setSearchParams]);

  const setPage = useCallback((page: number) => {
    const newParams = new URLSearchParams(searchParams);
    if (page > 1) {
      newParams.set('page', page.toString());
    } else {
      newParams.delete('page');
    }
    setSearchParams(newParams);
  }, [searchParams, setSearchParams]);

  const clearFilters = useCallback(() => {
    const newParams = new URLSearchParams(searchParams);
    newParams.delete('search');
    newParams.delete('status');
    newParams.delete('isActive');
    newParams.delete('page');
    setSearchParams(newParams);
  }, [searchParams, setSearchParams]);

  const refetch = useCallback(async () => {
    await fetchCampaigns();
  }, [fetchCampaigns]);

  // Effect to fetch data when dependencies change
  useEffect(() => {
    fetchCampaigns();
  }, [fetchCampaigns]);

  return {
    // Data
    campaigns,
    metrics,
    pagination,
    
    // Loading states
    isLoading,
    isError,
    error,
    
    // Current state
    currentTab,
    filters,
    
    // Actions
    setCurrentTab,
    setFilters,
    setPage,
    refetch,
    clearFilters
  };
}