// NEW SIMPLE FILTER MODEL
// Direct mapping to SQL RPC function parameters

/**
 * Simple Filter State Model
 * Maps directly to get_filtered_email_ready_leads RPC function
 */
export const createEmptyFilters = () => ({
  include: {
    functionGroups: [],     // -> include_function_groups
    industries: [],         // -> include_industries  
    subIndustries: [],      // -> include_sub_industries
    marketSegments: [],     // -> include_market_segments
    businessModels: [],     // -> include_business_models
    countries: [],          // -> include_countries
    states: [],             // -> include_states
    cities: [],             // -> include_cities
    seniorities: [],        // -> include_seniorities
    jobTitles: []           // -> include_job_titles
  },
  exclude: {
    functionGroups: [],     // -> exclude_function_groups
    industries: [],         // -> exclude_industries
    subIndustries: [],      // -> exclude_sub_industries  
    marketSegments: [],     // -> exclude_market_segments
    businessModels: [],     // -> exclude_business_models
    countries: [],          // -> exclude_countries
    states: [],             // -> exclude_states
    cities: [],             // -> exclude_cities
    seniorities: [],        // -> exclude_seniorities
    jobTitles: []           // -> exclude_job_titles
  },
  companySize: {
    min: null,              // -> company_size_min
    max: null               // -> company_size_max
  }
});

/**
 * Convert frontend filter state to RPC parameters
 */
export const filtersToRpcParams = (filters) => {
  const params = {};
  
  // Include filters - only add non-empty arrays
  if (filters.include.functionGroups.length > 0) {
    params.include_function_groups = filters.include.functionGroups;
  }
  if (filters.include.industries.length > 0) {
    params.include_industries = filters.include.industries;
  }
  if (filters.include.subIndustries.length > 0) {
    params.include_sub_industries = filters.include.subIndustries;
  }
  if (filters.include.marketSegments.length > 0) {
    params.include_market_segments = filters.include.marketSegments;
  }
  if (filters.include.businessModels.length > 0) {
    params.include_business_models = filters.include.businessModels;
  }
  if (filters.include.countries.length > 0) {
    params.include_countries = filters.include.countries;
  }
  if (filters.include.states.length > 0) {
    params.include_states = filters.include.states;
  }
  if (filters.include.cities.length > 0) {
    params.include_cities = filters.include.cities;
  }
  if (filters.include.seniorities.length > 0) {
    params.include_seniorities = filters.include.seniorities;
  }
  if (filters.include.jobTitles.length > 0) {
    params.include_job_titles = filters.include.jobTitles;
  }
  
  // Exclude filters - only add non-empty arrays
  if (filters.exclude.functionGroups.length > 0) {
    params.exclude_function_groups = filters.exclude.functionGroups;
  }
  if (filters.exclude.industries.length > 0) {
    params.exclude_industries = filters.exclude.industries;
  }
  if (filters.exclude.subIndustries.length > 0) {
    params.exclude_sub_industries = filters.exclude.subIndustries;
  }
  if (filters.exclude.marketSegments.length > 0) {
    params.exclude_market_segments = filters.exclude.marketSegments;
  }
  if (filters.exclude.businessModels.length > 0) {
    params.exclude_business_models = filters.exclude.businessModels;
  }
  if (filters.exclude.countries.length > 0) {
    params.exclude_countries = filters.exclude.countries;
  }
  if (filters.exclude.states.length > 0) {
    params.exclude_states = filters.exclude.states;
  }
  if (filters.exclude.cities.length > 0) {
    params.exclude_cities = filters.exclude.cities;
  }
  if (filters.exclude.seniorities.length > 0) {
    params.exclude_seniorities = filters.exclude.seniorities;
  }
  if (filters.exclude.jobTitles.length > 0) {
    params.exclude_job_titles = filters.exclude.jobTitles;
  }
  
  // Company size
  if (filters.companySize.min !== null) {
    params.company_size_min = filters.companySize.min;
  }
  if (filters.companySize.max !== null) {
    params.company_size_max = filters.companySize.max;
  }
  
  return params;
};

/**
 * Convert old complex filter format to new simple format
 * For migration of existing segments
 */
export const migrateOldFilters = (oldFilters) => {
  if (!oldFilters) return createEmptyFilters();
  
  const newFilters = createEmptyFilters();
  
  // Handle old format where filters could be arrays or objects with include/exclude
  Object.entries(oldFilters).forEach(([key, value]) => {
    if (!value) return;
    
    let filterKey;
    switch (key) {
      case 'functionGroup': filterKey = 'functionGroups'; break;
      case 'industry': filterKey = 'industries'; break;
      case 'subIndustry': filterKey = 'subIndustries'; break;
      case 'marketSegment': filterKey = 'marketSegments'; break;
      case 'businessModel': filterKey = 'businessModels'; break;
      case 'country': filterKey = 'countries'; break;
      case 'state': filterKey = 'states'; break;
      case 'city': filterKey = 'cities'; break;
      case 'seniority': filterKey = 'seniorities'; break;
      case 'jobTitle': filterKey = 'jobTitles'; break;
      default: return;
    }
    
    if (Array.isArray(value)) {
      // Old simple array format - treat as include
      newFilters.include[filterKey] = value;
    } else if (value && typeof value === 'object') {
      // Old include/exclude object format
      if (value.include && Array.isArray(value.include)) {
        newFilters.include[filterKey] = value.include;
      }
      if (value.exclude && Array.isArray(value.exclude)) {
        newFilters.exclude[filterKey] = value.exclude;
      }
    }
  });
  
  return newFilters;
};

/**
 * Helper functions for filter manipulation
 */
export const addIncludeFilter = (filters, category, value) => {
  const newFilters = { ...filters };
  
  // Ensure include structure exists and initialize category if needed
  newFilters.include = newFilters.include || {};
  newFilters.include[category] = newFilters.include[category] || [];
  
  // Ensure exclude structure exists and initialize category if needed
  newFilters.exclude = newFilters.exclude || {};
  newFilters.exclude[category] = newFilters.exclude[category] || [];
  
  newFilters.include = { 
    ...newFilters.include,
    [category]: [...newFilters.include[category], value]
  };
  // Remove from exclude if it exists there
  newFilters.exclude = {
    ...newFilters.exclude,
    [category]: newFilters.exclude[category].filter(v => v !== value)
  };
  return newFilters;
};

export const addExcludeFilter = (filters, category, value) => {
  const newFilters = { ...filters };
  
  // Ensure include structure exists and initialize category if needed
  newFilters.include = newFilters.include || {};
  newFilters.include[category] = newFilters.include[category] || [];
  
  // Ensure exclude structure exists and initialize category if needed
  newFilters.exclude = newFilters.exclude || {};
  newFilters.exclude[category] = newFilters.exclude[category] || [];
  
  newFilters.exclude = { 
    ...newFilters.exclude,
    [category]: [...newFilters.exclude[category], value]
  };
  // Remove from include if it exists there
  newFilters.include = {
    ...newFilters.include,
    [category]: newFilters.include[category].filter(v => v !== value)
  };
  return newFilters;
};

export const removeFilter = (filters, category, value) => {
  const newFilters = { ...filters };
  
  // Ensure include structure exists and initialize category if needed
  newFilters.include = newFilters.include || {};
  newFilters.include[category] = newFilters.include[category] || [];
  
  // Ensure exclude structure exists and initialize category if needed  
  newFilters.exclude = newFilters.exclude || {};
  newFilters.exclude[category] = newFilters.exclude[category] || [];
  
  newFilters.include = {
    ...newFilters.include,
    [category]: newFilters.include[category].filter(v => v !== value)
  };
  newFilters.exclude = {
    ...newFilters.exclude,
    [category]: newFilters.exclude[category].filter(v => v !== value)
  };
  return newFilters;
};

/**
 * Get readable summary of active filters
 */
export const getFilterSummary = (filters) => {
  const summary = [];
  
  Object.entries(filters.include).forEach(([category, values]) => {
    if (values.length > 0) {
      summary.push(`Include ${values.length} ${category}`);
    }
  });
  
  Object.entries(filters.exclude).forEach(([category, values]) => {
    if (values.length > 0) {
      summary.push(`Exclude ${values.length} ${category}`);
    }
  });
  
  if (filters.companySize.min || filters.companySize.max) {
    const min = filters.companySize.min || 0;
    const max = filters.companySize.max || '∞';
    summary.push(`Company size: ${min}-${max}`);
  }
  
  return summary.length > 0 ? summary.join(', ') : 'No filters';
};