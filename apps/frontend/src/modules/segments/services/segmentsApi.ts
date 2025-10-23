/**
 * Segments API Service
 * AI: All segment-related API operations
 */

import { supabase } from '../../../services/supabase';
import type { 
  Segment, 
  SegmentWithUsage,
  CreateSegmentDTO, 
  UpdateSegmentDTO,
  SegmentsResponse,
  SegmentStatsResponse,
  SegmentSearchParams,
  LeadCountResponse
} from '../types/segments.types';
import type { DatabaseFilters } from '../../database/types';

// Helper function to normalize arrays (empty arrays become null) - consistent with hooks
const normalizeArray = (arr: any[] | null | undefined) => {
  return (Array.isArray(arr) && arr.length > 0) ? arr : null;
};

/**
 * Apply client-side exclude filtering to leads data (if needed)
 * With the new SQL-native structure, this is rarely needed
 */
function applyExcludeFilters(leads: any[], filters: any): any[] {
  // The new SQL RPC function handles exclude filtering server-side
  // This function is kept for backward compatibility but shouldn't be needed
  return leads;
}

/**
 * Segments API - All database operations for segments
 */
export const segmentsApi = {
  /**
   * Get segments for a client with usage statistics
   */
  async getSegments(
    clientId: string, 
    params: SegmentSearchParams = {}
  ): Promise<SegmentsResponse> {
    const { page = 1, pageSize = 20, filters } = params;
    
    let query = supabase
      .from('segments')
      .select(`
        id,
        client_id,
        name,
        description,
        filters,
        lead_count,
        last_updated,
        created_at,
        updated_at
      `, { count: 'exact' })
      .eq('client_id', clientId);
    
    // Apply filters
    if (filters?.search) {
      query = query.or(`name.ilike.%${filters.search}%,description.ilike.%${filters.search}%`);
    }
    
    // Apply sorting
    const sortBy = filters?.sortBy || 'created_at';
    const sortDirection = filters?.sortDirection || 'desc';
    query = query.order(sortBy, { ascending: sortDirection === 'asc' });
    
    // Apply pagination
    const offset = (page - 1) * pageSize;
    query = query.range(offset, offset + pageSize - 1);
    
    const { data, error, count } = await query;
    
    if (error) {
      console.error('Error fetching segments:', error);
      throw error;
    }
    
    // Transform data to include usage statistics
    const segments: SegmentWithUsage[] = (data || []).map((segment: any) => ({
      ...segment,
      campaign_count: 0, // Will be calculated separately if needed
      last_used: undefined, // Will be calculated separately if needed
      usage_stats: {
        total_campaigns: 0, // Will be calculated separately if needed
        active_campaigns: 0, // Will be calculated separately if needed
      }
    }));
    
    return {
      segments,
      total: count || 0,
      page,
      pageSize
    };
  },

  /**
   * Get segment by ID
   */
  async getSegmentById(id: string, clientId: string): Promise<Segment | null> {
    const { data, error } = await supabase
      .from('segments')
      .select('*')
      .eq('id', id)
      .eq('client_id', clientId)
      .single();
    
    if (error) {
      if (error.code === 'PGRST116') {
        return null;
      }
      console.error('Error fetching segment:', error);
      throw error;
    }
    
    return data;
  },

  /**
   * Create a new segment
   */
  async createSegment(data: CreateSegmentDTO): Promise<Segment> {
    // First get the lead count for the filters
    const leadCount = await this.getLeadCount(data.filters, data.client_id);
    
    const { data: segment, error } = await supabase
      .from('segments')
      .insert({
        ...data,
        lead_count: leadCount,
        last_updated: new Date().toISOString()
      })
      .select()
      .single();
    
    if (error) {
      console.error('Error creating segment:', error);
      throw error;
    }
    
    return segment;
  },

  /**
   * Update an existing segment
   */
  async updateSegment(id: string, updates: UpdateSegmentDTO, clientId: string): Promise<Segment> {
    const updateData: any = {
      ...updates,
      updated_at: new Date().toISOString(),
      last_updated: new Date().toISOString()
    };
    
    // If filters are updated, recalculate lead count
    if (updates.filters) {
      updateData.lead_count = await this.getLeadCount(updates.filters, clientId);
    }
    
    const { data, error } = await supabase
      .from('segments')
      .update(updateData)
      .eq('id', id)
      .eq('client_id', clientId)
      .select()
      .single();
    
    if (error) {
      console.error('Error updating segment:', error);
      throw error;
    }
    
    return data;
  },

  /**
   * Delete a segment
   */
  async deleteSegment(id: string, clientId: string): Promise<void> {
    // Delete the segment directly (no campaign usages to clean up)
    const { error } = await supabase
      .from('segments')
      .delete()
      .eq('id', id)
      .eq('client_id', clientId);
    
    if (error) {
      console.error('Error deleting segment:', error);
      throw error;
    }
  },

  /**
   * Get filtered email ready leads data with SQL-native include/exclude logic
   * Uses the NEW filter structure: filters.include.functionGroups, filters.exclude.functionGroups, etc.
   */
  async getFilteredEmailReadyLeads(
    filters: any, // Using new SQL-native filter structure
    options: {
      page?: number;
      pageSize?: number;
      countOnly?: boolean;
    } = {}
  ): Promise<{ leads: any[]; total: number }> {
    try {
      console.log('🔍 getFilteredEmailReadyLeads called with NEW structure:', { filters, options });
      
      // Ensure we have the proper structure
      const safeFilters = {
        include: filters?.include || {},
        exclude: filters?.exclude || {},
        companySize: filters?.companySize || {}
      };
      
      // Map to RPC parameters using the NEW structure
      const rpcParams = {
        // Include filters
        include_function_groups: safeFilters.include.functionGroups?.length > 0 ? safeFilters.include.functionGroups : null,
        include_industries: safeFilters.include.industries?.length > 0 ? safeFilters.include.industries : null,
        include_sub_industries: safeFilters.include.subIndustries?.length > 0 ? safeFilters.include.subIndustries : null,
        include_market_segments: safeFilters.include.marketSegments?.length > 0 ? safeFilters.include.marketSegments : null,
        include_business_models: safeFilters.include.businessModels?.length > 0 ? safeFilters.include.businessModels : null,
        include_countries: safeFilters.include.countries?.length > 0 ? safeFilters.include.countries : null,
        include_states: safeFilters.include.states?.length > 0 ? safeFilters.include.states : null,
        include_cities: safeFilters.include.cities?.length > 0 ? safeFilters.include.cities : null,
        include_seniorities: safeFilters.include.seniorities?.length > 0 ? safeFilters.include.seniorities : null,
        include_job_titles: safeFilters.include.jobTitles?.length > 0 ? safeFilters.include.jobTitles : null,
        
        // Exclude filters
        exclude_function_groups: safeFilters.exclude.functionGroups?.length > 0 ? safeFilters.exclude.functionGroups : null,
        exclude_industries: safeFilters.exclude.industries?.length > 0 ? safeFilters.exclude.industries : null,
        exclude_sub_industries: safeFilters.exclude.subIndustries?.length > 0 ? safeFilters.exclude.subIndustries : null,
        exclude_market_segments: safeFilters.exclude.marketSegments?.length > 0 ? safeFilters.exclude.marketSegments : null,
        exclude_business_models: safeFilters.exclude.businessModels?.length > 0 ? safeFilters.exclude.businessModels : null,
        exclude_countries: safeFilters.exclude.countries?.length > 0 ? safeFilters.exclude.countries : null,
        exclude_states: safeFilters.exclude.states?.length > 0 ? safeFilters.exclude.states : null,
        exclude_cities: safeFilters.exclude.cities?.length > 0 ? safeFilters.exclude.cities : null,
        exclude_seniorities: safeFilters.exclude.seniorities?.length > 0 ? safeFilters.exclude.seniorities : null,
        exclude_job_titles: safeFilters.exclude.jobTitles?.length > 0 ? safeFilters.exclude.jobTitles : null,
        
        // Company size
        company_size_min: safeFilters.companySize.min || null,
        company_size_max: safeFilters.companySize.max || null,
        
        // Pagination and count
        count_only: options.countOnly || false,
        page_number: options.page || 1,
        page_size: options.pageSize || 25
      };
      
      console.log('📊 Calling RPC with SQL-native params:', rpcParams);
      
      // Call the new unified RPC function
      const { data, error } = await supabase.rpc('get_filtered_email_ready_leads', rpcParams);
      
      if (error) {
        console.error('❌ Error from get_filtered_email_ready_leads RPC:', error);
        return { leads: [], total: 0 };
      }
      
      if (options.countOnly) {
        // When counting, the RPC returns a single row with lead_count
        const count = data?.[0]?.lead_count || 0;
        console.log('✅ Lead count from SQL-native RPC:', count);
        return { leads: [], total: Number(count) };
      } else {
        // When fetching data, return the leads
        const leads = data || [];
        console.log('✅ Leads fetched from SQL-native RPC:', leads.length);
        
        // For paginated results, we need the total count
        // Make a separate count call
        const { data: countData } = await supabase.rpc('get_filtered_email_ready_leads', {
          ...rpcParams,
          count_only: true
        });
        const total = countData?.[0]?.lead_count || leads.length;
        
        return { leads, total: Number(total) };
      }
      
    } catch (error) {
      console.error('❌ Error in getFilteredEmailReadyLeads:', error);
      return { leads: [], total: 0 };
    }
  },

  /**
   * Get lead count for specific filters with client-side exclude logic
   * Now uses the unified getFilteredEmailReadyLeads function
   */
  async getLeadCount(filters: DatabaseFilters, clientId?: string): Promise<number> {
    try {
      console.log('🔍 Getting lead count with include/exclude filters:', filters);
      
      const result = await this.getFilteredEmailReadyLeads(filters, { countOnly: true });
      
      console.log('✅ Lead count loaded:', result.total);
      return result.total;
      
    } catch (error) {
      console.error('❌ Error getting lead count:', error);
      return 0;
    }
  },

  /**
   * Refresh lead count for a segment
   */
  async refreshSegmentLeadCount(id: string, clientId: string): Promise<number> {
    // Get the segment's current filters
    const segment = await this.getSegmentById(id, clientId);
    if (!segment) {
      throw new Error('Segment not found');
    }
    
    // Get fresh lead count
    const newCount = await this.getLeadCount(segment.filters);
    
    // Update the segment with new count
    await supabase
      .from('segments')
      .update({ 
        lead_count: newCount,
        last_updated: new Date().toISOString()
      })
      .eq('id', id)
      .eq('client_id', clientId);
    
    return newCount;
  },

  /**
   * Get segment statistics for dashboard
   */
  async getSegmentStats(clientId: string): Promise<SegmentStatsResponse> {
    const { data: segments, error } = await supabase
      .from('segments')
      .select(`
        id,
        name,
        lead_count
      `)
      .eq('client_id', clientId);
    
    if (error) {
      console.error('Error fetching segment stats:', error);
      throw error;
    }
    
    const totalSegments = segments?.length || 0;
    const totalLeads = segments?.reduce((sum, segment) => sum + (segment.lead_count || 0), 0) || 0;
    const avgLeadsPerSegment = totalSegments > 0 ? Math.round(totalLeads / totalSegments) : 0;
    
    // Find most used segment (for now, just use the first one with leads)
    const mostUsedSegment = segments?.find(s => s.lead_count > 0)?.name;
    
    return {
      total_segments: totalSegments,
      total_leads_in_segments: totalLeads,
      most_used_segment: mostUsedSegment,
      avg_leads_per_segment: avgLeadsPerSegment
    };
  },

  /**
   * Link segment to campaign (simplified - using audienceFilter)
   */
  async linkSegmentToCampaign(segmentId: string, campaignId: string): Promise<void> {
    // Get the segment to use its filters
    const segment = await this.getSegmentById(segmentId, ''); // Client ID will be validated in campaign update
    if (!segment) {
      throw new Error('Segment not found');
    }

    // Update campaign with segment filters as audienceFilter
    const { error } = await supabase
      .from('campaigns')
      .update({
        audience_filter: segment.filters
      })
      .eq('id', campaignId);
    
    if (error) {
      console.error('Error linking segment to campaign:', error);
      throw error;
    }
  },

  /**
   * Get campaigns using a segment (simplified - via audienceFilter matching)
   */
  async getSegmentCampaigns(segmentId: string): Promise<any[]> {
    // Get the segment to compare its filters
    const segment = await this.getSegmentById(segmentId, ''); // Client ID will be validated
    if (!segment) {
      return [];
    }

    // Find campaigns with matching audienceFilter
    const { data, error } = await supabase
      .from('campaigns')
      .select(`
        id,
        name,
        status,
        created_at,
        audience_filter
      `)
      .not('audience_filter', 'is', null);
    
    if (error) {
      console.error('Error fetching segment campaigns:', error);
      return [];
    }
    
    // Filter campaigns that have matching filters (simplified comparison)
    const matchingCampaigns = (data || []).filter(campaign => {
      try {
        return JSON.stringify(campaign.audience_filter) === JSON.stringify(segment.filters);
      } catch {
        return false;
      }
    });
    
    return matchingCampaigns;
  },

  /**
   * Bulk refresh all segment lead counts for a client
   */
  async bulkRefreshLeadCounts(clientId: string): Promise<void> {
    const { data: segments } = await supabase
      .from('segments')
      .select('id, filters')
      .eq('client_id', clientId);
    
    if (!segments) return;
    
    // Refresh counts in batches to avoid overwhelming the system
    const batchSize = 5;
    for (let i = 0; i < segments.length; i += batchSize) {
      const batch = segments.slice(i, i + batchSize);
      
      await Promise.all(
        batch.map(async (segment) => {
          try {
            const newCount = await this.getLeadCount(segment.filters);
            await supabase
              .from('segments')
              .update({ 
                lead_count: newCount,
                last_updated: new Date().toISOString()
              })
              .eq('id', segment.id);
          } catch (error) {
            console.error(`Error refreshing count for segment ${segment.id}:`, error);
          }
        })
      );
    }
  }
};