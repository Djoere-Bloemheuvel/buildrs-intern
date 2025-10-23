/**
 * Lead Engine Module Configuration
 * AI: This file contains all module-specific configuration and metadata
 */

export const MODULE_CONFIG = {
  name: 'Lead Engine',
  version: '1.0.0',
  description: 'Email campaign management and lead generation',
  
  // Feature flags
  features: {
    emailCampaigns: true,
    linkedinCampaigns: false, // Coming soon
    abmCampaigns: false,      // Coming soon
    aiOptimization: false,    // Coming soon
  },
  
  // External dependencies
  dependencies: {
    supabase: '@/modules/_shared/supabase',
    ui: '@newbuildrs/ui',
    auth: '@/contexts/AuthContext',
    tenant: '@/contexts/TenantContext'
  },
  
  // API endpoints
  api: {
    n8nWebhook: import.meta.env.VITE_N8N_WEBHOOK_URL,
    corsProxy: import.meta.env.VITE_SUPABASE_URL + '/functions/v1/webhook-proxy'
  },
  
  // Database tables used
  tables: [
    'campaigns',
    'campaign_contacts',
    'contacts',
    'companies'
  ],
  
  // Routes
  routes: {
    main: '/lead-engine',
    editor: '/lead-engine/campaign/:id',
    analytics: '/lead-engine/analytics'
  },
  
  // Permissions required
  permissions: [
    'campaigns.read',
    'campaigns.write',
    'contacts.read'
  ]
};