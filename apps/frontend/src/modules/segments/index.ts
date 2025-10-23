// Public API exports for segments module
export { SegmentsPage } from './pages/segments';
export { useSegments, useLeadCount } from './hooks';
export { segmentsApi } from './services/segmentsApi';

// Type exports
export type {
  Segment,
  SegmentWithUsage,
  CreateSegmentDTO,
  UpdateSegmentDTO,
  SegmentsResponse,
  SegmentStatsResponse,
  UseSegmentsReturn,
  UseSegmentLeadCountReturn
} from './types/segments.types';