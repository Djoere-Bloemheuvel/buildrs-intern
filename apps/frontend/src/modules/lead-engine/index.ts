/**
 * Lead Engine Module - Public API
 * 
 * AI IMPORTANT: This is the ONLY way to import from the Lead Engine module
 * Everything exported here is public API. Everything else is internal.
 * 
 * @example
 * // ✅ CORRECT - Import from module root
 * import { LeadEnginePage, useCampaigns } from '@/modules/lead-engine';
 * 
 * // ❌ WRONG - Never import internals directly
 * import { campaignsAPI } from '@/modules/lead-engine/api/campaigns.api';
 */

// ============================================================================
// PAGES - Route components
// ============================================================================
export { LeadEnginePage } from './pages/lead-engine';
export { default as CampaignEditor } from './pages/campaign-editor';

// ============================================================================
// HOOKS - Public hooks for external use
// ============================================================================
export { useLeadEngine } from './hooks/use-lead-engine';
export { useEmailReadyLeads } from './hooks/use-email-ready-leads';
// Future: export { useCampaigns } from './hooks/use-campaigns';

// ============================================================================
// TYPES - Public types for external type checking
// ============================================================================
export type {
  // Core types
  Campaign,
  CampaignStatus,
  CampaignMetrics,
  CampaignFilters,
  CampaignsResponse,
  PaginationInfo,
  
  // Component props (for external components that integrate)
  CampaignsTableProps,
  KpiCardsProps,
  LeadEngineHeaderProps,
  LeadEngineTabsProps,
  EmptyStateProps,
  
  // Hook types
  UseLeadEngineReturn,
  
  // Integration types
  InstantlyWebhookPayload,
  CampaignValidationResult,
  AcceptStartResult
} from './types';

// ============================================================================
// CONSTANTS - Public constants
// ============================================================================
export { LEAD_ENGINE_TABS } from './constants';

// ============================================================================
// NOT EXPORTED - Internal implementation details
// ============================================================================
// - api/* (database queries)
// - services/* (business logic)
// - components/* (internal components)
// - utils/* (internal helpers)
// 
// These are module internals and should never be imported from outside