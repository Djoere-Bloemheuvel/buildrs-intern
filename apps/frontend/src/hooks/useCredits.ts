import { useCallback } from 'react';

export interface CreditBalance {
  credit_type: 'email' | 'lead_conversion';
  balance: number;
  last_updated: string;
  last_activity: string | null;
}

export interface CreditBalanceState {
  email: number;
  lead_conversion: number;
  loading: boolean;
  error: string | null;
  lastUpdated: Date | null;
}

export function useCredits() {
  // Credits system has been removed - return disabled state
  const credits = {
    email: 0,
    lead_conversion: 0,
    loading: false,
    error: null,
    lastUpdated: new Date()
  };

  const isLowBalance = useCallback(() => false, []);
  const formatNumber = useCallback((num: number) => num.toString(), []);
  const refresh = useCallback(async () => ({ email: 0, lead_conversion: 0 }), []);
  const refreshAfterUsage = useCallback(() => {}, []);

  return {
    credits,
    refresh,
    refreshAfterUsage,
    isLowBalance,
    formatNumber,
    isLoading: false,
    hasError: false
  };
}