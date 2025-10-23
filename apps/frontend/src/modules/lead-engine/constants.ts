/**
 * Lead Engine Constants
 * Central location for all module constants
 */

export const LEAD_ENGINE_TABS = [
  'campaigns',
  'analytics', 
  'smart-assign',
  'settings'
] as const;

export const CAMPAIGN_STATUSES = {
  DRAFT: 'draft',
  RUNNING: 'running',
  PAUSED: 'paused',
  COMPLETED: 'completed'
} as const;

export const CAMPAIGN_CHANNELS = {
  EMAIL: 'email',
  LINKEDIN: 'linkedin',
  ABM: 'abm'
} as const;

export const DEFAULT_PAGE_SIZE = 10;

export const MAX_CAMPAIGN_NAME_LENGTH = 100;

export const COOLING_PERIOD_DAYS = 21;