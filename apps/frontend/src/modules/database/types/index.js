// Helper functions for filter handling
export const isFilterWithExclude = (filter) => {
    return filter !== undefined && !Array.isArray(filter) && typeof filter === 'object';
};
export const getFilterInclude = (filter) => {
    if (Array.isArray(filter))
        return filter;
    if (isFilterWithExclude(filter))
        return filter.include || [];
    return [];
};
export const getFilterExclude = (filter) => {
    if (isFilterWithExclude(filter))
        return filter.exclude || [];
    return [];
};
export const createFilterWithExclude = (include, exclude) => {
    // If no exclude values and include values exist, use simple array format for backward compatibility
    if (exclude.length === 0 && include.length > 0) {
        return include;
    }
    // If we have exclude values or both are empty, use FilterWithExclude format
    if (exclude.length > 0 || include.length > 0) {
        return { include: include.length > 0 ? include : undefined, exclude: exclude.length > 0 ? exclude : undefined };
    }
    // If both are empty, return undefined
    return undefined;
};
