/**
 * Campaign API Layer
 * AI: Use this file for ALL campaign database operations
 * This is the ONLY place where campaigns table is accessed
 */

import { supabase } from '../../_shared/supabase';
import type { 
  Campaign, 
  CampaignFilters, 
  CreateCampaignDTO, 
  UpdateCampaignDTO,
  DatabaseCampaign 
} from '../types';

/**
 * Campaign API - All database operations for campaigns
 * @example
 * import { campaignsAPI } from '../api/campaigns.api';
 * const campaigns = await campaignsAPI.list(clientId);
 */
export const campaignsAPI = {
  /**
   * List all campaigns for a client with optional filters
   * @param clientId - The client ID to filter campaigns
   * @param filters - Optional filters (status, search, etc.)
   * @returns Array of campaigns from database
   * 
   * @example
   * const activeCampaigns = await campaignsAPI.list(clientId, { 
   *   status: ['running', 'paused'] 
   * });
   */
  async list(clientId: string, filters?: CampaignFilters) {
    let query = supabase
      .from('campaigns')
      .select(`
        id, 
        name, 
        status, 
        channel, 
        priority,
        subject_a, 
        subject_b, 
        subject_c, 
        email_a, 
        email_b, 
        email_c, 
        audience_filter,
        auto_assign_enabled,
        created_at
      `)
      .eq('client_id', clientId)
      .order('created_at', { ascending: false });
    
    // Apply optional filters
    if (filters?.search) {
      query = query.or(`name.ilike.%${filters.search}%`);
    }
    
    if (filters?.status && filters.status.length > 0) {
      query = query.in('status', filters.status);
    }
    
    if (filters?.channel) {
      query = query.eq('channel', filters.channel);
    }
    
    return query;
  },

  /**
   * Get a single campaign by ID
   * @param id - Campaign ID
   * @param clientId - Client ID for security
   * @returns Single campaign or null
   * 
   * @example
   * const campaign = await campaignsAPI.getById(campaignId, clientId);
   */
  async getById(id: string, clientId: string) {
    return supabase
      .from('campaigns')
      .select('*')
      .eq('id', id)
      .eq('client_id', clientId)
      .single();
  },

  /**
   * Create a new campaign
   * @param data - Campaign data including client_id
   * @returns Created campaign
   * 
   * @example
   * const newCampaign = await campaignsAPI.create({
   *   client_id: clientId,
   *   name: 'Q1 Outreach',
   *   channel: 'email',
   *   status: 'draft'
   * });
   */
  async create(data: CreateCampaignDTO) {
    return supabase
      .from('campaigns')
      .insert({
        ...data,
        status: data.status || 'draft',
        priority: data.priority || 0,
        auto_assign_enabled: data.auto_assign_enabled || false
      })
      .select()
      .single();
  },

  /**
   * Update an existing campaign
   * @param id - Campaign ID
   * @param updates - Partial campaign updates
   * @param clientId - Client ID for security
   * @returns Updated campaign
   * 
   * @example
   * await campaignsAPI.update(campaignId, {
   *   name: 'Updated Name',
   *   status: 'paused'
   * }, clientId);
   */
  async update(id: string, updates: UpdateCampaignDTO, clientId: string) {
    return supabase
      .from('campaigns')
      .update(updates)
      .eq('id', id)
      .eq('client_id', clientId)
      .select()
      .single();
  },

  /**
   * Activate a campaign (set status to 'running')
   * @param id - Campaign ID
   * @param clientId - Client ID for security
   * @returns Success boolean
   * 
   * @example
   * const activated = await campaignsAPI.activate(campaignId, clientId);
   */
  async activate(id: string, clientId: string) {
    const { error } = await supabase
      .from('campaigns')
      .update({ 
        status: 'running',
        auto_assign_enabled: true 
      })
      .eq('id', id)
      .eq('client_id', clientId)
      .in('status', ['draft', 'paused']); // Only activate if not already running
    
    return !error;
  },

  /**
   * Pause a campaign
   * @param id - Campaign ID
   * @param clientId - Client ID for security
   * @returns Success boolean
   * 
   * @example
   * await campaignsAPI.pause(campaignId, clientId);
   */
  async pause(id: string, clientId: string) {
    const { error } = await supabase
      .from('campaigns')
      .update({ status: 'paused' })
      .eq('id', id)
      .eq('client_id', clientId)
      .eq('status', 'running');
    
    return !error;
  },

  /**
   * Delete a campaign (only if in draft status)
   * @param id - Campaign ID  
   * @param clientId - Client ID for security
   * @returns Success boolean
   * 
   * @example
   * const deleted = await campaignsAPI.delete(campaignId, clientId);
   */
  async delete(id: string, clientId: string) {
    const { error } = await supabase
      .from('campaigns')
      .delete()
      .eq('id', id)
      .eq('client_id', clientId)
      .eq('status', 'draft'); // Only delete drafts
    
    return !error;
  },

  /**
   * Get campaign statistics
   * @param id - Campaign ID
   * @param clientId - Client ID for security
   * @returns Campaign stats including contact counts
   * 
   * @example
   * const stats = await campaignsAPI.getStats(campaignId, clientId);
   */
  async getStats(id: string, clientId: string) {
    // Get campaign contacts count by status
    const { data: contacts, error } = await supabase
      .from('campaign_contacts')
      .select('status')
      .eq('campaign_id', id);
    
    if (error) return null;
    
    const stats = {
      total: contacts?.length || 0,
      planned: contacts?.filter(c => c.status === 'planned').length || 0,
      active: contacts?.filter(c => c.status === 'active').length || 0,
      completed: contacts?.filter(c => c.status === 'completed').length || 0,
      coolingdown: contacts?.filter(c => c.status === 'coolingdown').length || 0
    };
    
    return stats;
  }
};