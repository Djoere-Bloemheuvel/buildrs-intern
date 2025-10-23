export const fetchLeads = async (params = {}) => {
    const queryParams = new URLSearchParams();
    if (params.page)
        queryParams.set('page', params.page.toString());
    if (params.pageSize)
        queryParams.set('pageSize', params.pageSize.toString());
    if (params.q)
        queryParams.set('q', params.q);
    if (params.verified !== undefined)
        queryParams.set('verified', params.verified.toString());
    // Backward compatibility support
    if (params.functionGroup)
        queryParams.set('functionGroup', params.functionGroup);
    // New multi-filter support
    if (params.functionGroups && params.functionGroups.length > 0) {
        queryParams.set('functionGroups', params.functionGroups.join(','));
    }
    if (params.industries && params.industries.length > 0) {
        queryParams.set('industries', params.industries.join(','));
    }
    if (params.locations && params.locations.length > 0) {
        queryParams.set('locations', params.locations.join(','));
    }
    if (params.companySize) {
        if (params.companySize.min !== undefined) {
            queryParams.set('companySizeMin', params.companySize.min.toString());
        }
        if (params.companySize.max !== undefined) {
            queryParams.set('companySizeMax', params.companySize.max.toString());
        }
    }
    if (params.sortBy)
        queryParams.set('sortBy', params.sortBy);
    if (params.direction)
        queryParams.set('direction', params.direction);
    const response = await fetch(`/api/leads?${queryParams.toString()}`, {
        method: 'GET',
        headers: {
            'Content-Type': 'application/json',
        },
        credentials: 'include',
    });
    if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Onbekende fout' }));
        throw new Error(errorData.error || 'Fout bij ophalen van leads');
    }
    return response.json();
};
