// Campaign status types (frontend display values)
export type CampaignStatus = 'actief' | 'gepauzeerd' | 'concept' | 'gestopt' | 'voltooid' | 'draft' | 'planned' | 'running' | 'paused' | 'completed' | 'stopped';

// Campaign interface
export interface Campaign {
  id: string;
  name: string;
  status: CampaignStatus;
  isActive: boolean;
  emailsSent: number;
  replyRate: number;
  replies: number;
  conversions: number;
  createdAt: Date;
  updatedAt: Date;
  description?: string;
  targetAudience?: string;
  template?: string;
  // Lead count for available leads in campaign's segments
  availableLeads?: number;
  // Additional fields for Accept & Start functionality
  channel?: string;
  subject_a?: string | null;
  subject_b?: string | null;
  subject_c?: string | null;
  email_a?: string | null;
  email_b?: string | null;
  email_c?: string | null;
  audience_filter?: any;
}

// KPI metrics interface
export interface CampaignMetrics {
  totalEmailsSent: number;
  averageReplyRate: number;
  totalReplies: number;
  totalConversions: number;
}

// Filter interfaces
export interface CampaignFilters {
  search?: string;
  status?: CampaignStatus[];
  isActive?: boolean;
  dateRange?: {
    from: Date;
    to: Date;
  };
}

// Pagination interface
export interface PaginationInfo {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

// API response types
export interface CampaignsResponse {
  campaigns: Campaign[];
  metrics: CampaignMetrics;
  pagination: PaginationInfo;
}

// Tab types
export type LeadEngineTab = 'campaigns' | 'analytics' | 'smart-assign' | 'settings';

// URL search params interface
export interface LeadEngineSearchParams {
  tab?: LeadEngineTab;
  search?: string;
  status?: string;
  page?: string;
  pageSize?: string;
  isActive?: string;
}

// Hook return types
export interface UseLeadEngineReturn {
  // Data
  campaigns: Campaign[];
  metrics: CampaignMetrics;
  pagination: PaginationInfo;
  
  // Loading states
  isLoading: boolean;
  isError: boolean;
  error: Error | null;
  
  // Current state
  currentTab: LeadEngineTab;
  filters: CampaignFilters;
  
  // Actions
  setCurrentTab: (tab: LeadEngineTab) => void;
  setFilters: (filters: Partial<CampaignFilters>) => void;
  setPage: (page: number) => void;
  refetch: () => Promise<void>;
  clearFilters: () => void;
}

// Component prop types
export interface LeadEngineHeaderProps {
  onNewCampaign: () => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
}

export interface LeadEngineTabsProps {
  currentTab: LeadEngineTab;
  onTabChange: (tab: LeadEngineTab) => void;
}

export interface KpiCardsProps {
  metrics: CampaignMetrics;
  isLoading?: boolean;
}

export interface CampaignsTableProps {
  campaigns: Campaign[];
  isLoading?: boolean;
  pagination: PaginationInfo;
  onPageChange: (page: number) => void;
  onCampaignAction: (campaignId: string, action: 'edit' | 'pause' | 'resume' | 'delete' | 'refresh') => void;
}

export interface EmptyStateProps {
  onNewCampaign: () => void;
}

// Instantly Integration Types
export interface InstantlyWebhookPayload {
  event: 'create_instantly_campaign';
  idempotency_key: string;
  client_id: string;
  campaign: {
    id: string;
    name: string;
    channel: string;
    status: string;
    audience_filter: any;
    limits?: any;
    variants: {
      A: { subject: string; body: string };
      B?: { subject: string; body: string };
      C?: { subject: string; body: string };
    };
  };
}

export interface CampaignValidationResult {
  isValid: boolean;
  errors: string[];
  warnings?: string[];
}

export interface InstantlyIntegrationResponse {
  success: boolean;
  message?: string;
  campaignId?: string;
  error?: string;
}

export interface AcceptStartResult {
  success: boolean;
  message: string;
  error?: string;
}