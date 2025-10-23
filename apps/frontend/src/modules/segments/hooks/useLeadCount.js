import { useState, useEffect, useCallback } from 'react';
import { segmentsApi } from '../services/segmentsApi';
export const useLeadCount = (filters, debounceMs = 500) => {
    const [count, setCount] = useState(0);
    const [isLoading, setIsLoading] = useState(false);
    const [isError, setIsError] = useState(false);
    const [error, setError] = useState(null);
    // Fetch lead count
    const fetchCount = useCallback(async () => {
        if (Object.keys(filters).length === 0) {
            setCount(0);
            setIsLoading(false);
            setIsError(false);
            setError(null);
            return;
        }
        try {
            setIsLoading(true);
            setIsError(false);
            setError(null);
            const newCount = await segmentsApi.getLeadCount(filters);
            setCount(newCount);
        }
        catch (err) {
            console.error('Error fetching lead count:', err);
            setIsError(true);
            setError(err instanceof Error ? err : new Error('Failed to fetch lead count'));
            setCount(0);
        }
        finally {
            setIsLoading(false);
        }
    }, [filters]);
    // Debounced effect to fetch count when filters change
    useEffect(() => {
        const timeoutId = setTimeout(() => {
            fetchCount();
        }, debounceMs);
        return () => clearTimeout(timeoutId);
    }, [fetchCount, debounceMs]);
    // Manual refresh function
    const refresh = useCallback(async () => {
        await fetchCount();
    }, [fetchCount]);
    return {
        count,
        isLoading,
        isError,
        error,
        refresh
    };
};
