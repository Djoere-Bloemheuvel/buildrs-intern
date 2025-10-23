import { useCallback } from 'react';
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
    const formatNumber = useCallback((num) => num.toString(), []);
    const refresh = useCallback(async () => ({ email: 0, lead_conversion: 0 }), []);
    const refreshAfterUsage = useCallback(() => { }, []);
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
