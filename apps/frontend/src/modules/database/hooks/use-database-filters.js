import { useState, useEffect, useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { supabase } from '../../../services/supabase';
import { useTenant } from '../../../contexts/TenantContext';
import { logger } from '@newbuildrs/utils';
import { buildAvailableLeadsListParams } from '../utils/rpc-helpers';
import { getReservedLeadIds } from '../services/reservationService';
export function useDatabaseFilters() {
    const [searchParams, setSearchParams] = useSearchParams();
    const [contacts, setContacts] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [totalPages, setTotalPages] = useState(1);
    const [total, setTotal] = useState(0);
    const [totalContacts, setTotalContacts] = useState(0);
    // Get active client ID from tenant context
    const { activeClientId } = useTenant();
    // Edge Function names
    const leadsFunction = 'leads';
    // Parse filters from URL search params
    const filters = {
        functionGroup: searchParams.getAll('functionGroup').filter(Boolean),
        industry: searchParams.getAll('industry').filter(Boolean),
        subIndustry: searchParams.getAll('subIndustry').filter(Boolean),
        country: searchParams.getAll('country').filter(Boolean),
        marketSegment: searchParams.getAll('marketSegment').filter(Boolean), // NEW
        businessModel: searchParams.getAll('businessModel').filter(Boolean), // NEW
        employeeCount: (() => {
            const size = searchParams.get('employeeCount');
            if (!size)
                return undefined;
            if (size.includes('-')) {
                const [min, max] = size.split('-').map(Number);
                return { min, max };
            }
            else if (size.endsWith('+')) {
                return { min: parseInt(size.slice(0, -1), 10) };
            }
            return undefined;
        })()
    };
    const currentType = searchParams.get('type') || 'leads';
    // Remove empty arrays from filters
    Object.keys(filters).forEach((key) => {
        const value = filters[key];
        if (Array.isArray(value) && value.length === 0) {
            delete filters[key];
        }
    });
    const currentPage = parseInt(searchParams.get('page') || '1', 10);
    const hasActiveFilters = !!(filters.functionGroup?.length || filters.industry?.length || filters.subIndustry?.length || filters.employeeCount || filters.country?.length || filters.marketSegment?.length || filters.businessModel?.length);
    const buildApiQueryString = useCallback((filters, page, type) => {
        const params = new URLSearchParams();
        params.append('type', type);
        if (filters.functionGroup?.length) {
            filters.functionGroup.forEach(fg => params.append('functionGroup', fg));
        }
        if (filters.industry?.length) {
            filters.industry.forEach(ind => params.append('industry', ind));
        }
        if (filters.subIndustry?.length) {
            filters.subIndustry.forEach(sub => params.append('subIndustry', sub));
        }
        if (filters.employeeCount) {
            if (filters.employeeCount.max) {
                params.append('employeeCount', `${filters.employeeCount.min}-${filters.employeeCount.max}`);
            }
            else {
                params.append('employeeCount', `${filters.employeeCount.min}+`);
            }
        }
        if (filters.country?.length) {
            filters.country.forEach(loc => params.append('country', loc));
        }
        if (filters.marketSegment?.length) { // NEW
            filters.marketSegment.forEach(ms => params.append('marketSegment', ms));
        }
        if (filters.businessModel?.length) { // NEW
            filters.businessModel.forEach(bm => params.append('businessModel', bm));
        }
        params.append('page', page.toString());
        params.append('limit', '25');
        return params.toString();
    }, []);
    const updateURLParams = useCallback((newFilters, page = 1, type) => {
        const params = new URLSearchParams();
        if (type && type !== 'leads') {
            params.append('type', type);
        }
        if (newFilters.functionGroup?.length) {
            newFilters.functionGroup.forEach(fg => params.append('functionGroup', fg));
        }
        if (newFilters.industry?.length) {
            newFilters.industry.forEach(ind => params.append('industry', ind));
        }
        if (newFilters.subIndustry?.length) {
            newFilters.subIndustry.forEach(sub => params.append('subIndustry', sub));
        }
        if (newFilters.employeeCount) {
            if (newFilters.employeeCount.max) {
                params.append('employeeCount', `${newFilters.employeeCount.min}-${newFilters.employeeCount.max}`);
            }
            else {
                params.append('employeeCount', `${newFilters.employeeCount.min}+`);
            }
        }
        if (newFilters.country?.length) {
            newFilters.country.forEach(loc => params.append('country', loc));
        }
        if (newFilters.marketSegment?.length) { // NEW
            newFilters.marketSegment.forEach(ms => params.append('marketSegment', ms));
        }
        if (newFilters.businessModel?.length) { // NEW
            newFilters.businessModel.forEach(bm => params.append('businessModel', bm));
        }
        if (page > 1) {
            params.append('page', page.toString());
        }
        setSearchParams(params);
    }, [setSearchParams]);
    const setFilters = useCallback((newFilters) => {
        updateURLParams(newFilters, 1, currentType); // Reset to first page when filters change
    }, [updateURLParams, currentType]);
    const setPage = useCallback((page) => {
        updateURLParams(filters, page, currentType);
    }, [updateURLParams, filters, currentType]);
    const setType = useCallback((type) => {
        updateURLParams(filters, 1, type); // Reset to first page when type changes
    }, [updateURLParams, filters]);
    const removeFilter = useCallback((key, value) => {
        const newFilters = { ...filters };
        if (key === 'employeeCount') {
            delete newFilters.employeeCount;
        }
        else if (Array.isArray(newFilters[key]) && value) {
            const arrayFilter = newFilters[key];
            const newArray = arrayFilter.filter(v => v !== value);
            if (newArray.length === 0) {
                delete newFilters[key];
            }
            else {
                newFilters[key] = newArray;
            }
        }
        updateURLParams(newFilters, 1, currentType);
    }, [filters, updateURLParams, currentType]);
    const clearAllFilters = useCallback(() => {
        updateURLParams({}, 1, currentType);
    }, [updateURLParams, currentType]);
    const refetch = useCallback(() => {
        // Force a re-render by updating a dependency
        setError(null);
    }, []);
    // Create stable key for filters to prevent unnecessary re-renders
    const filtersKey = useMemo(() => {
        const searchQuery = searchParams.get('q') || '';
        return JSON.stringify({
            functionGroup: filters.functionGroup?.sort(),
            industry: filters.industry?.sort(),
            subIndustry: filters.subIndustry?.sort(),
            employeeCount: filters.employeeCount,
            country: filters.country?.sort(),
            marketSegment: filters.marketSegment?.sort(), // NEW
            businessModel: filters.businessModel?.sort(), // NEW
            searchQuery: searchQuery // Include search query in key
        });
    }, [filters, searchParams]);
    // Fetch data when filters or page changes
    useEffect(() => {
        let isCancelled = false;
        async function fetchData() {
            if (isCancelled)
                return;
            // Start loading meteen, ook als activeClientId nog niet beschikbaar is
            setLoading(true);
            // Wacht kort op activeClientId, maar niet te lang
            if (!activeClientId) {
                // Probeer max 2 seconden te wachten op client
                const maxWaitTime = 2000;
                const startTime = Date.now();
                while (!activeClientId && (Date.now() - startTime) < maxWaitTime) {
                    await new Promise(resolve => setTimeout(resolve, 100));
                    if (isCancelled)
                        return;
                }
                // Als nog steeds geen activeClientId, toon error maar stop loading
                if (!activeClientId) {
                    logger.warn('⚠️ No active client ID after waiting');
                    setLoading(false);
                    setContacts([]);
                    setTotal(0);
                    setTotalPages(1);
                    setError('Workspace aan het laden... Probeer over een moment opnieuw.');
                    return;
                }
            }
            setLoading(true);
            setError(null);
            try {
                logger.debug('🔍 Fetching available leads using RPC functions with filters:', filters, 'clientId:', activeClientId);
                // Prepare search query
                const searchQuery = searchParams.get('q') || null;
                // Use single RPC for both data and count
                const rpcParams = buildAvailableLeadsListParams(filters, activeClientId, searchQuery, currentPage, 25);
                logger.debug('📡 Single RPC parameters:', rpcParams);
                // Use single RPC function that returns data + total_count
                const { data: leadsData, error: leadsError } = await supabase.rpc('available_leads_list', rpcParams);
                if (leadsError) {
                    logger.error('❌ available_leads_list RPC failed:', leadsError);
                    // Handle specific RLS/authentication errors
                    if (leadsError.code === 'PGRST116' || leadsError.message?.includes('row-level security')) {
                        setError('Geen toegang tot leads data. Controleer of je bent ingelogd en een actieve client hebt geselecteerd.');
                        setContacts([]);
                        setTotal(0);
                        setTotalPages(1);
                        setLoading(false);
                        return;
                    }
                    if (leadsError.code === '42501' || leadsError.message?.includes('permission denied')) {
                        setError('Onvoldoende rechten om leads data op te halen. Neem contact op met support.');
                        setContacts([]);
                        setTotal(0);
                        setTotalPages(1);
                        setLoading(false);
                        return;
                    }
                    throw leadsError;
                }
                const items = leadsData || [];
                // Get total_count from first row (all rows have same total_count)
                const totalCount = items.length > 0 ? items[0].total_count : 0;
                logger.debug('✅ Fetched leads using RPC:', items.length, 'Total:', totalCount);
                // Map the available_leads RPC response to frontend format
                const mapped = items.map((item) => ({
                    id: item.lead_id || item.contact_id, // Use lead_id from RPC response
                    firstName: item.first_name,
                    lastName: item.last_name,
                    email: item.email,
                    phone: item.phone,
                    jobTitle: item.job_title,
                    functionGroup: item.function_group,
                    status: 'available', // All leads from available_leads are available 
                    verified: item.verified,
                    linkedinUrl: item.linkedin_url,
                    companyId: item.company_id,
                    companyName: item.company_name,
                    companyDomain: item.company_domain,
                    companySize: item.employee_count,
                    industry: item.ai_industry,
                    subIndustry: item.ai_subindustry,
                    location: item.country,
                    city: item.city,
                    state: item.state,
                    companyLinkedinUrl: item.company_linkedin_url,
                    marketSegment: item.market_segment,
                    businessModel: item.business_model,
                }));
                // Filter out reserved leads (optimistic updates)
                const reservedIds = getReservedLeadIds(activeClientId);
                const availableLeads = mapped.filter(lead => !reservedIds.includes(lead.id));
                // Adjust total count for reserved leads
                const adjustedTotal = Math.max(0, totalCount - reservedIds.length);
                if (isCancelled)
                    return;
                logger.debug('🔒 Filtered reserved leads:', {
                    originalCount: mapped.length,
                    reservedCount: reservedIds.length,
                    availableCount: availableLeads.length,
                    adjustedTotal
                });
                setContacts(availableLeads);
                setTotal(adjustedTotal);
                setTotalPages(Math.ceil(adjustedTotal / 25));
                setTotalContacts(adjustedTotal);
            }
            catch (err) {
                if (!isCancelled) {
                    logger.error('❌ RPC fetch error:', err);
                    setError(err instanceof Error ? err.message : 'An error occurred loading leads');
                    setContacts([]);
                    setTotal(0);
                    setTotalPages(1);
                    setTotalContacts(0);
                }
            }
            finally {
                if (!isCancelled) {
                    setLoading(false);
                }
            }
        }
        fetchData();
        return () => {
            isCancelled = true;
        };
    }, [filtersKey, currentPage, currentType, activeClientId]); // Include activeClientId for refetching when client changes
    return {
        contacts,
        loading,
        error,
        filters,
        currentPage,
        totalPages,
        total,
        totalContacts,
        currentType,
        setFilters,
        setPage,
        setType,
        removeFilter,
        clearAllFilters,
        hasActiveFilters,
        refetch,
    };
}
