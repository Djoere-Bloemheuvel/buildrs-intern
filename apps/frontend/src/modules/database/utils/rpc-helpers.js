import { getFilterInclude } from '../types';

// Helper function to normalize arrays (empty arrays become null) - consistent with hooks
const normalizeArray = (arr) => {
  return (Array.isArray(arr) && arr.length > 0) ? arr : null;
};

/**
 * Single RPC helper for available_leads_list
 * This is the ONLY function for fetching leads - uses fixed priority sorting
 * Returns both data and total_count in one call
 */
export function buildAvailableLeadsListParams(filters, activeClientId, searchQuery, page = 1, pageSize = 25) {
    // Extract include values from filters (handling both array and FilterWithExclude formats)
    const functionGroups = getFilterInclude(filters.functionGroup);
    const industries = getFilterInclude(filters.industry);
    const subIndustries = getFilterInclude(filters.subIndustry);
    const countries = getFilterInclude(filters.country);
    const states = getFilterInclude(filters.state);
    const cities = getFilterInclude(filters.city);
    const marketSegments = getFilterInclude(filters.marketSegment);
    const businessModels = getFilterInclude(filters.businessModel);
    return {
        target_client_id: activeClientId,
        q: searchQuery || null,
        function_groups: normalizeArray(functionGroups),
        industries: normalizeArray(industries),
        sub_industries: normalizeArray(subIndustries),
        locations: normalizeArray(countries),
        states: normalizeArray(states),
        cities: normalizeArray(cities),
        market_segments: normalizeArray(marketSegments),
        business_models: normalizeArray(businessModels),
        company_size_min: filters.employeeCount?.min || null,
        company_size_max: filters.employeeCount?.max || null,
        page,
        page_size: pageSize
        // NO sort_by/direction - RPC has fixed priority order:
        // 1. conversions ASC (lowest first)
        // 2. verified DESC (verified first) 
        // 3. created_at DESC (newest first)
    };
}
