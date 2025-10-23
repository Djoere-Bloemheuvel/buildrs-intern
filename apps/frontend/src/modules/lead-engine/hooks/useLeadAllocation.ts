import { useState, useEffect, useCallback } from 'react';
import { leadAllocationService, type LeadAllocationStatus, type LeadAllocationHistory } from '../services/leadAllocationService';

interface UseLeadAllocationReturn {
  // Status data
  status: LeadAllocationStatus | null;
  history: LeadAllocationHistory[];
  
  // Loading states
  isLoading: boolean;
  isError: boolean;
  error: Error | null;
  
  // Actions
  refreshStatus: () => Promise<void>;
  allocateLeads: (
    campaignId: string,
    campaignName: string,
    leadsCount: number,
    segmentIds: string[]
  ) => Promise<{ success: boolean; message: string; remainingLeads?: number }>;
  deallocateLeads: (
    campaignId: string,
    leadsCount: number,
    reason?: 'campaign_stopped' | 'campaign_deleted' | 'manual_adjustment'
  ) => Promise<{ success: boolean; message: string; newRemainingLeads?: number }>;
  canAllocateLeads: (
    requestedLeads: number
  ) => Promise<{ canAllocate: boolean; availableLeads: number; message?: string }>;
  getCampaignAllocatedLeads: (campaignId: string) => Promise<number>;
}

/**
 * Hook to manage daily lead allocation status and operations
 */
export const useLeadAllocation = (
  clientId: string | null
): UseLeadAllocationReturn => {
  const [status, setStatus] = useState<LeadAllocationStatus | null>(null);
  const [history, setHistory] = useState<LeadAllocationHistory[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isError, setIsError] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  // Fetch current allocation status
  const fetchStatus = useCallback(async () => {
    console.log('🔍 useLeadAllocation fetchStatus called with clientId:', clientId);
    
    if (!clientId) {
      console.log('❌ No clientId provided');
      setStatus(null);
      return;
    }

    setIsLoading(true);
    setIsError(false);
    setError(null);

    try {
      console.log('🔄 Fetching allocation status...');
      const allocationStatus = await leadAllocationService.getTodaysAllocationStatus(clientId);
      console.log('✅ Got allocation status:', allocationStatus);
      setStatus(allocationStatus);
    } catch (err) {
      console.error('❌ Error fetching lead allocation status:', err);
      setIsError(true);
      setError(err instanceof Error ? err : new Error('Failed to fetch allocation status'));
    } finally {
      setIsLoading(false);
    }
  }, [clientId]);

  // Fetch allocation history
  const fetchHistory = useCallback(async () => {
    if (!clientId) {
      setHistory([]);
      return;
    }

    try {
      const allocationHistory = await leadAllocationService.getAllocationHistory(clientId, 30);
      setHistory(allocationHistory);
    } catch (err) {
      console.error('Error fetching allocation history:', err);
      // Don't set error state for history failures, it's not critical
    }
  }, [clientId]);

  // Refresh status and history
  const refreshStatus = useCallback(async (): Promise<void> => {
    await Promise.all([fetchStatus(), fetchHistory()]);
  }, [fetchStatus, fetchHistory]);

  // Allocate leads to a campaign
  const allocateLeads = useCallback(async (
    campaignId: string,
    campaignName: string,
    leadsCount: number,
    segmentIds: string[]
  ): Promise<{ success: boolean; message: string; remainingLeads?: number }> => {
    if (!clientId) {
      return {
        success: false,
        message: 'Client ID is required'
      };
    }

    try {
      const result = await leadAllocationService.allocateLeads(
        clientId,
        campaignId,
        campaignName,
        leadsCount,
        segmentIds
      );

      // Refresh status after allocation
      if (result.success) {
        await refreshStatus();
      }

      return result;
    } catch (err) {
      console.error('Error allocating leads:', err);
      return {
        success: false,
        message: err instanceof Error ? err.message : 'Failed to allocate leads'
      };
    }
  }, [clientId, refreshStatus]);

  // Deallocate leads from a campaign
  const deallocateLeads = useCallback(async (
    campaignId: string,
    leadsCount: number,
    reason: 'campaign_stopped' | 'campaign_deleted' | 'manual_adjustment' = 'manual_adjustment'
  ): Promise<{ success: boolean; message: string; newRemainingLeads?: number }> => {
    if (!clientId) {
      return {
        success: false,
        message: 'Client ID is required'
      };
    }

    try {
      const result = await leadAllocationService.deallocateLeads(
        clientId,
        campaignId,
        leadsCount,
        reason
      );

      // Refresh status after deallocation
      if (result.success) {
        await refreshStatus();
      }

      return result;
    } catch (err) {
      console.error('Error deallocating leads:', err);
      return {
        success: false,
        message: err instanceof Error ? err.message : 'Failed to deallocate leads'
      };
    }
  }, [clientId, refreshStatus]);

  // Check if client can allocate specific number of leads
  const canAllocateLeads = useCallback(async (
    requestedLeads: number
  ): Promise<{ canAllocate: boolean; availableLeads: number; message?: string }> => {
    if (!clientId) {
      return {
        canAllocate: false,
        availableLeads: 0,
        message: 'Client ID is required'
      };
    }

    try {
      return await leadAllocationService.canAllocateLeads(clientId, requestedLeads);
    } catch (err) {
      console.error('Error checking allocation availability:', err);
      return {
        canAllocate: false,
        availableLeads: 0,
        message: err instanceof Error ? err.message : 'Failed to check allocation availability'
      };
    }
  }, [clientId]);

  // Get allocated leads for a specific campaign
  const getCampaignAllocatedLeads = useCallback(async (
    campaignId: string
  ): Promise<number> => {
    if (!clientId) {
      return 0;
    }

    try {
      return await leadAllocationService.getCampaignAllocatedLeads(clientId, campaignId);
    } catch (err) {
      console.error('Error getting campaign allocated leads:', err);
      return 0;
    }
  }, [clientId]);

  // Initial fetch when clientId changes
  useEffect(() => {
    console.log('🔍 useLeadAllocation useEffect triggered with clientId:', clientId);
    if (clientId) {
      console.log('🔄 Calling fetchStatus directly...');
      fetchStatus();
      fetchHistory();
    }
  }, [clientId, fetchStatus, fetchHistory]);

  return {
    status,
    history,
    isLoading,
    isError,
    error,
    refreshStatus,
    allocateLeads,
    deallocateLeads,
    canAllocateLeads,
    getCampaignAllocatedLeads
  };
};