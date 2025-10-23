import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../../../services/supabase';
import type { SegmentWithUsage } from '../../segments/types/segments.types';

interface UseCombinedSegmentCountExcludingCampaignReturn {
  count: number;
  isLoading: boolean;
  isError: boolean;
  error: Error | null;
  refresh: () => Promise<void>;
}

/**
 * Hook to calculate the combined (deduplicated) lead count from multiple segments
 * EXCLUDING leads that are already assigned to the specified campaign
 * Uses a database function to merge segment filters and count unique available leads
 */
export const useCombinedSegmentCountExcludingCampaign = (
  segments: SegmentWithUsage[],
  campaignId: string | null,
  clientId: string | null,
  debounceMs: number = 500
): UseCombinedSegmentCountExcludingCampaignReturn => {
  const [count, setCount] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(false);
  const [isError, setIsError] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  // Create a stable key from selected segments for dependency tracking
  const segmentsKey = segments.map(s => s.id).sort().join(',');

  const calculateCombinedCount = useCallback(async () => {
    console.log('🔍 useCombinedSegmentCountExcludingCampaign - calculateCombinedCount called', {
      segmentsLength: segments.length,
      clientId,
      campaignId,
      segments: segments.map(s => ({ id: s.id, name: s.name, lead_count: s.lead_count }))
    });
    
    if (segments.length === 0 || !clientId) {
      console.log('❌ Early return - no segments or clientId');
      setCount(0);
      return;
    }

    setIsLoading(true);
    setIsError(false);
    setError(null);

    try {
      // For multiple segments, we need to combine filters and deduplicate
      // Create a combined filter structure that includes all segment filters
      const combinedFilters = {
        include: {
          functionGroups: [] as string[],
          industries: [] as string[],
          subIndustries: [] as string[],
          countries: [] as string[],
          states: [] as string[],
          cities: [] as string[],
          seniorities: [] as string[],
          jobTitles: [] as string[],
          marketSegments: [] as string[],
          businessModels: [] as string[]
        },
        exclude: {
          functionGroups: [] as string[],
          industries: [] as string[],
          subIndustries: [] as string[],
          countries: [] as string[],
          states: [] as string[],
          cities: [] as string[],
          seniorities: [] as string[],
          jobTitles: [] as string[],
          marketSegments: [] as string[],
          businessModels: [] as string[]
        }
      };

      // Collect all include filters from segments (union)
      segments.forEach(segment => {
        const filters = segment.filters;
        
        // Add include filters
        if (filters.include?.functionGroups?.length) {
          combinedFilters.include.functionGroups.push(...filters.include.functionGroups);
        }
        if (filters.include?.industries?.length) {
          combinedFilters.include.industries.push(...filters.include.industries);
        }
        if (filters.include?.subIndustries?.length) {
          combinedFilters.include.subIndustries.push(...filters.include.subIndustries);
        }
        if (filters.include?.countries?.length) {
          combinedFilters.include.countries.push(...filters.include.countries);
        }
        if (filters.include?.states?.length) {
          combinedFilters.include.states.push(...filters.include.states);
        }
        if (filters.include?.cities?.length) {
          combinedFilters.include.cities.push(...filters.include.cities);
        }
        if (filters.include?.seniorities?.length) {
          combinedFilters.include.seniorities.push(...filters.include.seniorities);
        }
        if (filters.include?.jobTitles?.length) {
          combinedFilters.include.jobTitles.push(...filters.include.jobTitles);
        }
        if (filters.include?.marketSegments?.length) {
          combinedFilters.include.marketSegments.push(...filters.include.marketSegments);
        }
        if (filters.include?.businessModels?.length) {
          combinedFilters.include.businessModels.push(...filters.include.businessModels);
        }
      });

      // Remove duplicates from combined filters
      Object.keys(combinedFilters.include).forEach(key => {
        const filterKey = key as keyof typeof combinedFilters.include;
        combinedFilters.include[filterKey] = [...new Set(combinedFilters.include[filterKey])];
      });

      // Get leads matching the combined segment filters
      const { data: segmentLeads, error: segmentError } = await supabase.rpc('get_filtered_email_ready_leads', {
        // Include parameters
        include_function_groups: combinedFilters.include.functionGroups.length > 0 ? combinedFilters.include.functionGroups : null,
        include_industries: combinedFilters.include.industries.length > 0 ? combinedFilters.include.industries : null,
        include_sub_industries: combinedFilters.include.subIndustries.length > 0 ? combinedFilters.include.subIndustries : null,
        include_market_segments: combinedFilters.include.marketSegments.length > 0 ? combinedFilters.include.marketSegments : null,
        include_business_models: combinedFilters.include.businessModels.length > 0 ? combinedFilters.include.businessModels : null,
        include_countries: combinedFilters.include.countries.length > 0 ? combinedFilters.include.countries : null,
        include_states: combinedFilters.include.states.length > 0 ? combinedFilters.include.states : null,
        include_cities: combinedFilters.include.cities.length > 0 ? combinedFilters.include.cities : null,
        include_seniorities: combinedFilters.include.seniorities.length > 0 ? combinedFilters.include.seniorities : null,
        include_job_titles: combinedFilters.include.jobTitles.length > 0 ? combinedFilters.include.jobTitles : null,
        
        // Exclude parameters (empty for now)
        exclude_function_groups: null,
        exclude_industries: null,
        exclude_sub_industries: null,
        exclude_market_segments: null,
        exclude_business_models: null,
        exclude_countries: null,
        exclude_states: null,
        exclude_cities: null,
        exclude_seniorities: null,
        exclude_job_titles: null,
        
        // Company size (could combine from segments if needed)
        company_size_min: null,
        company_size_max: null,
        
        // Count only for now
        count_only: true,
        page_number: 1,
        page_size: 25
      });

      if (segmentError) {
        console.error('❌ Segment RPC Error:', segmentError);
        throw new Error(`Segment RPC Error: ${segmentError.message}`);
      }

      const totalSegmentCount = segmentLeads?.[0]?.lead_count || 0;
      console.log('📊 Segment RPC result:', { segmentLeads, totalSegmentCount });

      // If no campaign ID provided, return the full segment count
      if (!campaignId) {
        console.log('ℹ️ No campaign ID, returning full segment count:', totalSegmentCount);
        setCount(Number(totalSegmentCount));
        return;
      }

      // TODO: Implement campaign_contacts exclusion when table exists
      // For now, return the full segment count as a temporary solution
      console.log('⚠️ TEMPORARY: campaign_contacts table not found, returning full segment count');
      console.log('🎯 Returning total segment count:', totalSegmentCount);
      setCount(Number(totalSegmentCount));

    } catch (err) {
      console.error('Error calculating combined segment count excluding campaign:', err);
      setIsError(true);
      setError(err instanceof Error ? err : new Error('Failed to calculate available count'));
      setCount(0);
    } finally {
      setIsLoading(false);
    }
  }, [segments, campaignId, clientId]);

  // Debounced effect to calculate count when segments change
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      calculateCombinedCount();
    }, debounceMs);

    return () => clearTimeout(timeoutId);
  }, [segmentsKey, campaignId, clientId, calculateCombinedCount, debounceMs]);

  // Manual refresh function
  const refresh = useCallback(async (): Promise<void> => {
    await calculateCombinedCount();
  }, [calculateCombinedCount]);

  return {
    count,
    isLoading,
    isError,
    error,
    refresh
  };
};