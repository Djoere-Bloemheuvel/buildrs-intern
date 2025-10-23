import { useState, useEffect, useCallback } from 'react';
import { segmentsApi } from '../services/segmentsApi';
import { useAutoSegmentUpdates } from './useAutoSegmentUpdates';
import type { 
  UseSegmentsReturn, 
  SegmentWithUsage, 
  SegmentStatsResponse, 
  CreateSegmentDTO, 
  UpdateSegmentDTO,
  Segment 
} from '../types/segments.types';

export const useSegments = (clientId: string): UseSegmentsReturn => {
  const [segments, setSegments] = useState<SegmentWithUsage[]>([]);
  const [stats, setStats] = useState<SegmentStatsResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isError, setIsError] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  // Fetch segments and stats
  const fetchData = useCallback(async () => {
    try {
      setIsLoading(true);
      setIsError(false);
      setError(null);

      const [segmentsResponse, statsResponse] = await Promise.all([
        segmentsApi.getSegments(clientId),
        segmentsApi.getSegmentStats(clientId)
      ]);

      setSegments(segmentsResponse.segments);
      setStats(statsResponse);
    } catch (err) {
      console.error('Error fetching segments:', err);
      setIsError(true);
      setError(err instanceof Error ? err : new Error('Unknown error'));
    } finally {
      setIsLoading(false);
    }
  }, [clientId]);

  // Initial load - only when clientId is available
  useEffect(() => {
    if (clientId) {
      fetchData();
    }
  }, [clientId, fetchData]);

  // Create segment
  const createSegment = useCallback(async (data: CreateSegmentDTO): Promise<Segment> => {
    const segmentData = { ...data, client_id: clientId };
    const newSegment = await segmentsApi.createSegment(segmentData);
    
    // Optimistically add to list
    const segmentWithUsage: SegmentWithUsage = {
      ...newSegment,
      campaign_count: 0,
      usage_stats: {
        total_campaigns: 0,
        active_campaigns: 0
      }
    };
    
    setSegments(prev => [segmentWithUsage, ...prev]);
    
    // Refresh stats
    try {
      const newStats = await segmentsApi.getSegmentStats(clientId);
      setStats(newStats);
    } catch (error) {
      console.error('Error refreshing stats:', error);
    }
    
    return newSegment;
  }, [clientId]);

  // Update segment
  const updateSegment = useCallback(async (id: string, data: UpdateSegmentDTO): Promise<Segment> => {
    const updatedSegment = await segmentsApi.updateSegment(id, data, clientId);
    
    // Optimistically update in list
    setSegments(prev => prev.map(segment => 
      segment.id === id 
        ? { ...segment, ...updatedSegment }
        : segment
    ));
    
    return updatedSegment;
  }, [clientId]);

  // Delete segment
  const deleteSegment = useCallback(async (id: string): Promise<void> => {
    await segmentsApi.deleteSegment(id, clientId);
    
    // Optimistically remove from list
    setSegments(prev => prev.filter(segment => segment.id !== id));
    
    // Refresh stats
    try {
      const newStats = await segmentsApi.getSegmentStats(clientId);
      setStats(newStats);
    } catch (error) {
      console.error('Error refreshing stats:', error);
    }
  }, [clientId]);

  // Refresh lead count for specific segment
  const refreshLeadCount = useCallback(async (id: string): Promise<number> => {
    const newCount = await segmentsApi.refreshSegmentLeadCount(id, clientId);
    
    // Update in list
    setSegments(prev => prev.map(segment => 
      segment.id === id 
        ? { ...segment, lead_count: newCount, last_updated: new Date().toISOString() }
        : segment
    ));
    
    return newCount;
  }, [clientId]);

  // Refresh all data
  const refreshSegments = useCallback(async (): Promise<void> => {
    await fetchData();
  }, [fetchData]);

  // Auto-update lead counts when segments are updated in the background
  const handleSegmentUpdate = useCallback((segmentId: string, newCount: number) => {
    setSegments(prev => prev.map(segment => 
      segment.id === segmentId 
        ? { ...segment, lead_count: newCount, last_updated: new Date().toISOString() }
        : segment
    ));
    
    // Also refresh stats to keep dashboard accurate
    segmentsApi.getSegmentStats(clientId).then(newStats => {
      setStats(newStats);
    }).catch(error => {
      console.error('Error refreshing stats after auto-update:', error);
    });
  }, [clientId]);

  // Auto-update system (runs every 5 minutes by default)
  const autoUpdates = useAutoSegmentUpdates({
    clientId,
    enabled: segments.length > 0, // Only enable when we have segments
    updateInterval: 5 * 60 * 1000, // 5 minutes
    onSegmentUpdate: handleSegmentUpdate,
    onError: (error) => {
      console.error('Auto-update error:', error);
      // Don't set global error state for auto-update failures
    }
  });

  return {
    segments,
    stats,
    isLoading,
    isError,
    error,
    createSegment,
    updateSegment,
    deleteSegment,
    refreshSegments,
    refreshLeadCount,
    // Auto-update controls
    manualRefreshAll: autoUpdates.manualRefresh,
    isAutoUpdating: autoUpdates.isUpdating
  };
};