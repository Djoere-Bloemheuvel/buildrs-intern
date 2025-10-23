/**
 * Campaign Types
 * AI: Core types for the Lead Engine module
 * These types define the shape of campaign data throughout the module
 */

// Database shape (what comes from Supabase)
export interface DatabaseCampaign {
  id: string;
  client_id: string;
  name: string;
  status: 'draft' | 'running' | 'paused' | 'completed';
  channel: 'email' | 'linkedin' | 'abm';
  priority: number;
  subject_a?: string | null;
  subject_b?: string | null;
  subject_c?: string | null;
  email_a?: string | null;
  email_b?: string | null;
  email_c?: string | null;
  audience_filter?: Record<string, any> | null;
  auto_assign_enabled: boolean;
  created_at: string;
}

// Frontend shape (what the UI uses)
export interface Campaign {
  id: string;
  name: string;
  status: 'draft' | 'running' | 'paused' | 'completed' | 'actief' | 'gepauzeerd' | 'voltooid' | 'concept' | 'gestopt';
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
  // Additional fields for compatibility
  channel?: string;
  subject_a?: string | null;
  subject_b?: string | null;
  subject_c?: string | null;
  email_a?: string | null;
  email_b?: string | null;
  email_c?: string | null;
  audience_filter?: Record<string, any> | null;
}

// DTO for creating campaigns
export interface CreateCampaignDTO {
  client_id: string;
  name: string;
  channel: 'email' | 'linkedin' | 'abm';
  status?: 'draft' | 'running' | 'paused' | 'completed';
  priority?: number;
  subject_a?: string;
  subject_b?: string;
  subject_c?: string;
  email_a?: string;
  email_b?: string;
  email_c?: string;
  audience_filter?: Record<string, any>;
  auto_assign_enabled?: boolean;
}

// DTO for updating campaigns
export interface UpdateCampaignDTO {
  name?: string;
  status?: 'draft' | 'running' | 'paused' | 'completed';
  priority?: number;
  subject_a?: string;
  subject_b?: string;
  subject_c?: string;
  email_a?: string;
  email_b?: string;
  email_c?: string;
  audience_filter?: Record<string, any>;
  auto_assign_enabled?: boolean;
}

// Filters for querying campaigns
export interface CampaignFilters {
  search?: string;
  status?: string[];
  channel?: 'email' | 'linkedin' | 'abm';
  dateFrom?: Date;
  dateTo?: Date;
}

// Campaign metrics
export interface CampaignMetrics {
  totalEmailsSent: number;
  averageReplyRate: number;
  totalReplies: number;
  totalConversions: number;
}

// Campaign statistics
export interface CampaignStats {
  total: number;
  planned: number;
  active: number;
  completed: number;
  coolingdown: number;
}

// Response shape for campaign lists
export interface CampaignsResponse {
  campaigns: Campaign[];
  metrics: CampaignMetrics;
  pagination: PaginationInfo;
}

// Pagination info
export interface PaginationInfo {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}