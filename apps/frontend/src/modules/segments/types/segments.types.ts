/**
 * Segments Types and Interfaces
 * AI: Core type definitions for segments module
 * 
 * Note: Segments now filter on email_ready_leads view, which contains only leads
 * that are ready for email campaigns (verified emails, AI-enriched companies, etc.)
 */

// Import database filter types to reuse
import type { DatabaseFilters } from '../../database/types';

// Core Segment interface
export interface Segment {
  id: string;
  client_id: string;
  name: string;
  description?: string;
  filters: DatabaseFilters; // Filters applied to email_ready_leads view
  lead_count: number; // Count of email-ready leads matching filters
  last_updated: string;
  created_at: string;
  updated_at: string;
}

// Segment creation/update DTOs
export interface CreateSegmentDTO {
  name: string;
  description?: string;
  filters: DatabaseFilters;
  client_id: string;
}

export interface UpdateSegmentDTO {
  name?: string;
  description?: string;
  filters?: DatabaseFilters;
}

// Segment with additional metadata
export interface SegmentWithUsage extends Segment {
  campaign_count: number;
  last_used?: string;
  usage_stats?: {
    total_campaigns: number;
    active_campaigns: number;
    conversion_rate?: number;
  };
}

// Lead count response
export interface LeadCountResponse {
  total: number;
  timestamp: string;
}

// Segment-Campaign relationship (simplified - using campaign.audience_filter)
export interface SegmentCampaignLink {
  campaign_id: string;
  campaign_name: string;
  campaign_status: string;
  linked_at: string;
}

// API Response types
export interface SegmentsResponse {
  segments: SegmentWithUsage[];
  total: number;
  page: number;
  pageSize: number;
}

export interface SegmentStatsResponse {
  total_segments: number;
  total_leads_in_segments: number;
  most_used_segment?: string;
  avg_leads_per_segment: number;
}

// Filter and search parameters
export interface SegmentFilters {
  search?: string;
  sortBy?: 'name' | 'lead_count' | 'created_at' | 'last_updated';
  sortDirection?: 'asc' | 'desc';
  hasActiveCampaigns?: boolean;
}

export interface SegmentSearchParams {
  page?: number;
  pageSize?: number;
  filters?: SegmentFilters;
}

// Hook return types
export interface UseSegmentsReturn {
  // Data
  segments: SegmentWithUsage[];
  stats: SegmentStatsResponse | null;
  
  // Loading states
  isLoading: boolean;
  isError: boolean;
  error: Error | null;
  
  // Actions
  createSegment: (data: CreateSegmentDTO) => Promise<Segment>;
  updateSegment: (id: string, data: UpdateSegmentDTO) => Promise<Segment>;
  deleteSegment: (id: string) => Promise<void>;
  refreshSegments: () => Promise<void>;
  refreshLeadCount: (id: string) => Promise<number>;
  
  // Auto-update controls
  manualRefreshAll: () => void;
  isAutoUpdating: boolean;
}

export interface UseSegmentLeadCountReturn {
  count: number;
  isLoading: boolean;
  isError: boolean;
  error: Error | null;
  refresh: () => Promise<void>;
}

// Component prop types
export interface SegmentCardProps {
  segment: SegmentWithUsage;
  onEdit: (segment: Segment) => void;
  onDelete: (id: string) => void;
  onCreateCampaign: (segment: Segment) => void;
  onRefreshCount: (id: string) => void;
}

export interface SegmentListProps {
  segments: SegmentWithUsage[];
  isLoading?: boolean;
  onEdit: (segment: Segment) => void;
  onDelete: (id: string) => void;
  onCreateCampaign: (segment: Segment) => void;
}

export interface CreateSegmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: CreateSegmentDTO) => Promise<void>;
  clientId: string;
  initialFilters?: DatabaseFilters;
  editingSegment?: Segment; // For edit mode
  isEditMode?: boolean; // Whether we're editing an existing segment
}

export interface FilterPanelProps {
  filters: DatabaseFilters;
  onFiltersChange: (filters: DatabaseFilters) => void;
  onResetFilters: () => void;
  showLeadCount?: boolean;
  leadCount?: number;
  isCountLoading?: boolean;
}

export interface LeadCountBadgeProps {
  count: number;
  isLoading?: boolean;
  showRefresh?: boolean;
  onRefresh?: () => void;
  className?: string;
}

export interface CampaignLinkDialogProps {
  isOpen: boolean;
  onClose: () => void;
  segment: Segment;
  onCreateCampaign: (segment: Segment) => void;
}

// Form validation
export interface SegmentFormErrors {
  name?: string;
  description?: string;
  filters?: string;
  general?: string;
}

export interface SegmentFormValidation {
  isValid: boolean;
  errors: SegmentFormErrors;
}

// Segment export/import types
export interface SegmentExport {
  segments: Segment[];
  exported_at: string;
  version: string;
}

export interface SegmentImport {
  segments: CreateSegmentDTO[];
  overwrite_existing?: boolean;
}