import { DatabaseFilters, getFilterInclude, type FilterWithExclude } from '../types';

/**
 * Single RPC helper for available_leads_list
 * This is the ONLY function for fetching leads - uses fixed priority sorting
 * Returns both data and total_count in one call
 */
export function buildAvailableLeadsListParams(
  filters: DatabaseFilters,
  activeClientId: string,
  searchQuery?: string | null,
  page: number = 1,
  pageSize: number = 25
) {
  // Extract include values from filters (handling both array and FilterWithExclude formats)
  const functionGroups = getFilterInclude(filters.functionGroup as string[] | FilterWithExclude | undefined);
  const industries = getFilterInclude(filters.industry as string[] | FilterWithExclude | undefined);
  const subIndustries = getFilterInclude(filters.subIndustry as string[] | FilterWithExclude | undefined);
  const countries = getFilterInclude(filters.country as string[] | FilterWithExclude | undefined);
  const states = getFilterInclude(filters.state as string[] | FilterWithExclude | undefined);
  const cities = getFilterInclude(filters.city as string[] | FilterWithExclude | undefined);
  const marketSegments = getFilterInclude(filters.marketSegment as string[] | FilterWithExclude | undefined);
  const businessModels = getFilterInclude(filters.businessModel as string[] | FilterWithExclude | undefined);
  
  return {
    target_client_id: activeClientId,
    q: searchQuery || null,
    function_groups: functionGroups.length > 0 ? functionGroups : null,
    industries: industries.length > 0 ? industries : null,
    sub_industries: subIndustries.length > 0 ? subIndustries : null,
    locations: countries.length > 0 ? countries : null,
    states: states.length > 0 ? states : null,
    cities: cities.length > 0 ? cities : null,
    market_segments: marketSegments.length > 0 ? marketSegments : null,
    business_models: businessModels.length > 0 ? businessModels : null,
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