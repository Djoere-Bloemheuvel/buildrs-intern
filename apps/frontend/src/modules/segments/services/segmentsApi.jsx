/**
 * Segments API Service
 * AI: All segment-related API operations
 */
import { supabase } from '../../../services/supabase';
import { getFilterInclude, getFilterExclude } from '../../database/types';
// Helper function to normalize arrays (empty arrays become null) - consistent with hooks
const normalizeArray = (arr) => {
    return (Array.isArray(arr) && arr.length > 0) ? arr : null;
};
/**
 * Apply client-side exclude filtering to leads data
 * This handles exclude logic that the RPC functions don't support
 */
function applyExcludeFilters(leads, filters) {
    return leads.filter(rawLead => {
        // Normalize field names across available_leads and email_ready_leads
        const lead = {
            function_group: rawLead.function_group ?? rawLead.functionGroup,
            industry: rawLead.ai_industry ?? rawLead.industry,
            sub_industry: rawLead.ai_subindustry ?? rawLead.sub_industry,
            market_segment: rawLead.market_segment ?? rawLead.marketSegment,
            business_model: rawLead.business_model ?? rawLead.businessModel,
            country: rawLead.country ?? rawLead.location,
            state: rawLead.state,
            city: rawLead.city,
            seniority: rawLead.seniority,
            job_title: rawLead.job_title ?? rawLead.jobTitle,
        };
        // Get exclude values for each filter type
        const excludedFunctionGroups = getFilterExclude(filters.functionGroup);
        const excludedIndustries = getFilterExclude(filters.industry);
        const excludedSubIndustries = getFilterExclude(filters.subIndustry);
        const excludedMarketSegments = getFilterExclude(filters.marketSegment);
        const excludedBusinessModels = getFilterExclude(filters.businessModel);
        const excludedCountries = getFilterExclude(filters.country);
        const excludedStates = getFilterExclude(filters.state);
        const excludedCities = getFilterExclude(filters.city);
        const excludedSeniorities = getFilterExclude(filters.seniority);
        const excludedJobTitles = getFilterExclude(filters.jobTitle);
        // Normalize to trimmed lower-case for robust matching
        const lc = (v) => (typeof v === 'string' ? v.trim().toLowerCase() : undefined);
        const inList = (list, value) => list.map(lc).includes(lc(value));
        // Filter out leads that match any exclude criteria (case-insensitive)
        if (excludedFunctionGroups.length > 0 && lead.function_group && inList(excludedFunctionGroups, lead.function_group))
            return false;
        if (excludedIndustries.length > 0 && lead.industry && inList(excludedIndustries, lead.industry))
            return false;
        if (excludedSubIndustries.length > 0 && lead.sub_industry && inList(excludedSubIndustries, lead.sub_industry))
            return false;
        if (excludedMarketSegments.length > 0 && lead.market_segment && inList(excludedMarketSegments, lead.market_segment))
            return false;
        if (excludedBusinessModels.length > 0 && lead.business_model && inList(excludedBusinessModels, lead.business_model))
            return false;
        if (excludedCountries.length > 0 && lead.country && inList(excludedCountries, lead.country))
            return false;
        if (excludedStates.length > 0 && lead.state && inList(excludedStates, lead.state))
            return false;
        if (excludedCities.length > 0 && lead.city && inList(excludedCities, lead.city))
            return false;
        if (excludedSeniorities.length > 0 && lead.seniority && inList(excludedSeniorities, lead.seniority))
            return false;
        if (excludedJobTitles.length > 0 && lead.job_title && inList(excludedJobTitles, lead.job_title))
            return false;
        return true;
    });
}
/**
 * Segments API - All database operations for segments
 */
export const segmentsApi = {
    /**
     * Get segments for a client with usage statistics
     */
    async getSegments(clientId, params = {}) {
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
        const segments = (data || []).map((segment) => ({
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
    async getSegmentById(id, clientId) {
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
    async createSegment(data) {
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
    async updateSegment(id, updates, clientId) {
        const updateData = {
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
    async deleteSegment(id, clientId) {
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
     * Get filtered email ready leads data with unified include/exclude logic
     * This function is used by both getLeadCount and preview data loading
     * to ensure consistent results between count and preview
     */
    async getFilteredEmailReadyLeads(filters, options = {}) {
        try {
            console.log('🔍 getFilteredEmailReadyLeads called with:', { filters, options });
            // Check if we have any exclude filters that need client-side processing
            const hasExcludeFilters = Object.keys(filters).some(key => {
                const filter = filters[key];
                return getFilterExclude(filter).length > 0;
            });
            // Extract include filters for server-side processing
            const functionGroups = getFilterInclude(filters.functionGroup);
            const industries = getFilterInclude(filters.industry);
            const subIndustries = getFilterInclude(filters.subIndustry);
            const marketSegments = getFilterInclude(filters.marketSegment);
            const businessModels = getFilterInclude(filters.businessModel);
            const countries = getFilterInclude(filters.country);
            if (!hasExcludeFilters && options.countOnly) {
                // Fast path: no exclude filters, use count RPC directly
                const { data, error } = await supabase.rpc('count_email_ready_leads', {
                    q: null,
                    function_groups: normalizeArray(functionGroups),
                    industries: normalizeArray(industries),
                    sub_industries: normalizeArray(subIndustries),
                    market_segments: normalizeArray(marketSegments),
                    business_models: normalizeArray(businessModels),
                    countries: normalizeArray(countries),
                    company_size_min: filters.employeeCount?.min || null,
                    company_size_max: filters.employeeCount?.max || null
                });
                if (error) {
                    console.error('❌ Error getting email ready leads count:', error);
                    return { leads: [], total: 0 };
                }
                const count = data?.[0]?.total || 0;
                console.log('✅ Email ready leads count (fast path):', count);
                return { leads: [], total: Number(count) };
            }
            // Full path: get actual data for exclude filtering or preview
            const pageSize = options.pageSize || (hasExcludeFilters ? 10000 : 25); // Large page for exclude filtering
            const page = options.page || 1;
            const emailReadyParams = {
                q: null,
                function_groups: functionGroups.length > 0 ? functionGroups : null,
                industries: industries.length > 0 ? industries : null,
                sub_industries: subIndustries.length > 0 ? subIndustries : null,
                market_segments: marketSegments.length > 0 ? marketSegments : null,
                business_models: businessModels.length > 0 ? businessModels : null,
                countries: countries.length > 0 ? countries : null,
                company_size_min: filters.employeeCount?.min || null,
                company_size_max: filters.employeeCount?.max || null,
                page,
                page_size: pageSize
            };
            const { data: leadsData, error: leadsError } = await supabase.rpc('get_email_ready_leads', emailReadyParams);
            if (leadsError) {
                console.error('❌ Error getting leads for filtering:', leadsError);
                return { leads: [], total: 0 };
            }
            const allLeads = leadsData || [];
            if (!hasExcludeFilters) {
                // No exclude filters needed, return as-is
                if (options.countOnly) {
                    // Get accurate count
                    const { data: countData, error: countError } = await supabase.rpc('count_email_ready_leads', {
                        q: emailReadyParams.q,
                        function_groups: emailReadyParams.function_groups,
                        industries: emailReadyParams.industries,
                        sub_industries: emailReadyParams.sub_industries,
                        market_segments: emailReadyParams.market_segments,
                        business_models: emailReadyParams.business_models,
                        countries: emailReadyParams.countries,
                        company_size_min: emailReadyParams.company_size_min,
                        company_size_max: emailReadyParams.company_size_max
                    });
                    const total = countError ? allLeads.length : (countData?.[0]?.total || 0);
                    return { leads: [], total: Number(total) };
                }
                return { leads: allLeads, total: allLeads.length };
            }
            // Apply client-side exclude filtering
            console.log('📋 Applying exclude filters to', allLeads.length, 'leads');
            const filteredLeads = applyExcludeFilters(allLeads, filters);
            const total = filteredLeads.length;
            // Handle pagination for filtered results
            const startIndex = (page - 1) * (options.pageSize || 25);
            const endIndex = startIndex + (options.pageSize || 25);
            const paginatedLeads = options.countOnly ? [] : filteredLeads.slice(startIndex, endIndex);
            console.log('✅ Filtered email ready leads:', {
                originalCount: allLeads.length,
                filteredCount: total,
                returnedCount: paginatedLeads.length,
                hasExcludeFilters
            });
            return { leads: paginatedLeads, total };
        }
        catch (error) {
            console.error('❌ Error in getFilteredEmailReadyLeads:', error);
            return { leads: [], total: 0 };
        }
    },
    /**
     * Get lead count for specific filters with client-side exclude logic
     * Now uses the unified getFilteredEmailReadyLeads function
     */
    async getLeadCount(filters, clientId) {
        try {
            console.log('🔍 Getting lead count with include/exclude filters:', filters);
            const result = await this.getFilteredEmailReadyLeads(filters, { countOnly: true });
            console.log('✅ Lead count loaded:', result.total);
            return result.total;
        }
        catch (error) {
            console.error('❌ Error getting lead count:', error);
            return 0;
        }
    },
    /**
     * Refresh lead count for a segment
     */
    async refreshSegmentLeadCount(id, clientId) {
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
    async getSegmentStats(clientId) {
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
    async linkSegmentToCampaign(segmentId, campaignId) {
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
    async getSegmentCampaigns(segmentId) {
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
            }
            catch {
                return false;
            }
        });
        return matchingCampaigns;
    },
    /**
     * Bulk refresh all segment lead counts for a client
     */
    async bulkRefreshLeadCounts(clientId) {
        const { data: segments } = await supabase
            .from('segments')
            .select('id, filters')
            .eq('client_id', clientId);
        if (!segments)
            return;
        // Refresh counts in batches to avoid overwhelming the system
        const batchSize = 5;
        for (let i = 0; i < segments.length; i += batchSize) {
            const batch = segments.slice(i, i + batchSize);
            await Promise.all(batch.map(async (segment) => {
                try {
                    const newCount = await this.getLeadCount(segment.filters);
                    await supabase
                        .from('segments')
                        .update({
                        lead_count: newCount,
                        last_updated: new Date().toISOString()
                    })
                        .eq('id', segment.id);
                }
                catch (error) {
                    console.error(`Error refreshing count for segment ${segment.id}:`, error);
                }
            }));
        }
    }
};
