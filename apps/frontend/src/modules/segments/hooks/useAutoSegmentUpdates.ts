import { useEffect, useRef, useCallback } from 'react';
import { segmentsApi } from '../services/segmentsApi';

interface UseAutoSegmentUpdatesProps {
  clientId: string;
  enabled?: boolean;
  updateInterval?: number; // milliseconds
  onSegmentUpdate?: (segmentId: string, newCount: number) => void;
  onError?: (error: Error) => void;
}

/**
 * Hook for automatic segment lead count updates
 * Periodically refreshes lead counts for all segments
 */
export const useAutoSegmentUpdates = ({
  clientId,
  enabled = true,
  updateInterval = 5 * 60 * 1000, // 5 minutes default
  onSegmentUpdate,
  onError
}: UseAutoSegmentUpdatesProps) => {
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const isUpdatingRef = useRef(false);

  const performUpdate = useCallback(async () => {
    if (!clientId || isUpdatingRef.current) return;
    
    try {
      isUpdatingRef.current = true;
      console.log('🔄 Auto-refreshing segment lead counts...');
      
      // Get all segments first
      const { segments } = await segmentsApi.getSegments(clientId);
      
      // Update counts in batches to avoid overwhelming the system
      const batchSize = 3;
      for (let i = 0; i < segments.length; i += batchSize) {
        const batch = segments.slice(i, i + batchSize);
        
        await Promise.all(
          batch.map(async (segment) => {
            try {
              const newCount = await segmentsApi.refreshSegmentLeadCount(segment.id, clientId);
              
              if (newCount !== segment.lead_count) {
                console.log(`📊 Segment "${segment.name}" updated: ${segment.lead_count} → ${newCount} leads`);
                onSegmentUpdate?.(segment.id, newCount);
              }
            } catch (error) {
              console.error(`❌ Error updating segment ${segment.id}:`, error);
              onError?.(error instanceof Error ? error : new Error('Failed to update segment'));
            }
          })
        );
        
        // Small delay between batches
        if (i + batchSize < segments.length) {
          await new Promise(resolve => setTimeout(resolve, 1000));
        }
      }
      
      console.log('✅ Auto-refresh completed');
      
    } catch (error) {
      console.error('❌ Error in auto-refresh:', error);
      onError?.(error instanceof Error ? error : new Error('Auto-refresh failed'));
    } finally {
      isUpdatingRef.current = false;
    }
  }, [clientId, onSegmentUpdate, onError]);

  const startAutoUpdate = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }
    
    if (enabled && clientId) {
      console.log(`🕐 Starting auto-refresh every ${updateInterval / 1000 / 60} minutes`);
      intervalRef.current = setInterval(performUpdate, updateInterval);
    }
  }, [enabled, clientId, updateInterval, performUpdate]);

  const stopAutoUpdate = useCallback(() => {
    if (intervalRef.current) {
      console.log('⏹️ Stopping auto-refresh');
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const manualRefresh = useCallback(() => {
    console.log('🔄 Manual refresh triggered');
    performUpdate();
  }, [performUpdate]);

  // Start/stop based on enabled state and clientId
  useEffect(() => {
    if (enabled && clientId) {
      startAutoUpdate();
    } else {
      stopAutoUpdate();
    }

    return () => {
      stopAutoUpdate();
    };
  }, [enabled, clientId, startAutoUpdate, stopAutoUpdate]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopAutoUpdate();
    };
  }, [stopAutoUpdate]);

  return {
    manualRefresh,
    isUpdating: isUpdatingRef.current,
    start: startAutoUpdate,
    stop: stopAutoUpdate
  };
};