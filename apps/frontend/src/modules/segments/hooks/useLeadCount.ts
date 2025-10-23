import { useState, useEffect, useCallback } from 'react';
import { segmentsApi } from '../services/segmentsApi';
import type { UseSegmentLeadCountReturn } from '../types/segments.types';

export const useLeadCount = (
  filters: any, // Using the new SQL-native filter structure
  debounceMs: number = 500
): UseSegmentLeadCountReturn => {
  const [count, setCount] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(false);
  const [isError, setIsError] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  // Create a stable stringified version of filters for deep comparison
  const filtersKey = JSON.stringify(filters);

  // Fetch lead count
  const fetchCount = useCallback(async () => {
    const parsedFilters = JSON.parse(filtersKey);
    
    // Don't skip if filters is empty - we want total count with no filters
    // The new structure should have include/exclude objects even if empty

    try {
      setIsLoading(true);
      setIsError(false);
      setError(null);

      const newCount = await segmentsApi.getLeadCount(parsedFilters);
      setCount(newCount);
    } catch (err) {
      console.error('Error fetching lead count:', err);
      setIsError(true);
      setError(err instanceof Error ? err : new Error('Failed to fetch lead count'));
      setCount(0);
    } finally {
      setIsLoading(false);
    }
  }, [filtersKey]);

  // Debounced effect to fetch count when filters change
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      fetchCount();
    }, debounceMs);

    return () => clearTimeout(timeoutId);
  }, [fetchCount, debounceMs]);

  // Manual refresh function
  const refresh = useCallback(async (): Promise<void> => {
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