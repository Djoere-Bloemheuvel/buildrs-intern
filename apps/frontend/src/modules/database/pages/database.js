import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { DatabaseTable } from '../components/database-table';
import { useDatabaseFilters } from '../hooks/use-database-filters';
import { Button } from '@newbuildrs/ui';
import { Search, Zap, X, ChevronDown, ChevronUp } from 'lucide-react';
import { useState, useEffect, useRef, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { supabase } from '../../../services/supabase';
import { DirectConversionModal } from '../components/DirectConversionModal';
import { SmartConversionModal } from '../components/SmartConversionModal';
import { BulkActionsBar } from '../../../components/database/BulkActionsBar';
// import { TaxonomyIndustryFilter } from '../components/TaxonomyIndustryFilter'; // Niet meer nodig
import { logger } from '@newbuildrs/utils';
import { CreditConfirmationDialog } from '../../../components/credits/CreditConfirmationDialog';
import { convertLeads, showConversionToast } from '../services/conversionApi';
import { useCredits } from '../../../hooks/useCredits';
import { useTenant } from '../../../contexts/TenantContext';
import { reserveLeads } from '../services/reservationService';
export function DatabasePage() {
    // URL params for search functionality
    const [searchParams, setSearchParams] = useSearchParams();
    // Initialize search query from URL params
    const [searchQuery, setSearchQuery] = useState(() => searchParams.get('q') || '');
    const [searchDebounceTimer, setSearchDebounceTimer] = useState(null);
    const [loadingTimer, setLoadingTimer] = useState(null);
    const [isSearching, setIsSearching] = useState(false);
    // Typing pattern tracking for intelligent debouncing
    const [lastInputTime, setLastInputTime] = useState(0);
    const [typingSpeed, setTypingSpeed] = useState(0);
    const [previousSearchValue, setPreviousSearchValue] = useState('');
    const [verifiedFilter, setVerifiedFilter] = useState(undefined);
    const [functionGroupFilter, setFunctionGroupFilter] = useState([]);
    const [industryFilter, setIndustryFilter] = useState([]);
    const [subIndustryFilter, setSubIndustryFilter] = useState([]);
    const [companySizeRange, setCompanySizeRange] = useState([0, 10000]);
    const [directConversionOpen, setDirectConversionOpen] = useState(false);
    const [automationModalOpen, setAutomationModalOpen] = useState(false);
    const [headerCreditDialogOpen, setHeaderCreditDialogOpen] = useState(false);
    const [selectedContactIds, setSelectedContactIds] = useState([]);
    const [isConverting, setIsConverting] = useState(false);
    // Selection handlers for controlled table
    const handleToggleContact = (id, checked) => {
        if (checked) {
            setSelectedContactIds(prev => [...prev, id]);
        }
        else {
            setSelectedContactIds(prev => prev.filter(contactId => contactId !== id));
        }
    };
    const handleToggleAll = (idsOnPage, checked) => {
        if (checked) {
            // Add all page IDs that aren't already selected
            setSelectedContactIds(prev => {
                const newIds = idsOnPage.filter(id => !prev.includes(id));
                return [...prev, ...newIds];
            });
        }
        else {
            // Remove all page IDs from selection
            setSelectedContactIds(prev => prev.filter(id => !idsOnPage.includes(id)));
        }
    };
    const handleClearSelection = () => {
        setSelectedContactIds([]);
    };
    const { refreshAfterUsage } = useCredits();
    const { activeClientId } = useTenant();
    const handleHeaderConversion = async () => {
        if (selectedContactIds.length === 0 || isConverting)
            return;
        if (!activeClientId) {
            showConversionToast('Geen actieve client gevonden', 'error');
            return;
        }
        setIsConverting(true);
        // Optimistic update: reserve leads immediately
        reserveLeads(selectedContactIds, activeClientId);
        // Clear selection and refresh UI immediately (optimistic)
        handleClearSelection();
        refetch();
        try {
            const result = await convertLeads(selectedContactIds, activeClientId);
            if (result.success) {
                await refreshAfterUsage(result.count);
                showConversionToast(`${result.count} contacten succesvol geconverteerd`, 'success');
                // Leads blijven gereserveerd - na 10 min worden ze vrijgegeven als conversie faalde
                // Als conversie succesvol was, staan ze in contacts en worden uitgefilterd
            }
            else {
                showConversionToast(result.error || 'Conversie mislukt', 'error');
                // Leads blijven gereserveerd voor retry protection
            }
        }
        catch (error) {
            showConversionToast('Er is een fout opgetreden tijdens de conversie', 'error');
            // Leads blijven gereserveerd voor retry protection
        }
        finally {
            setIsConverting(false);
        }
    };
    // Page size constant matching backend default
    const pageSize = 25;
    // Dynamic filter options from API
    const [availableFunctionGroups, setAvailableFunctionGroups] = useState([]);
    const [functionGroupsLoading, setFunctionGroupsLoading] = useState(true);
    const [industriesLoading, setIndustriesLoading] = useState(true);
    const [locationsLoading, setLocationsLoading] = useState(true);
    const [availableIndustries, setAvailableIndustries] = useState([]);
    const [availableSubIndustries, setAvailableSubIndustries] = useState([]);
    const [availableLocations, setAvailableLocations] = useState([]);
    const [availableMarketSegments, setAvailableMarketSegments] = useState([]); // NEW
    const [availableBusinessModels, setAvailableBusinessModels] = useState([]); // NEW
    const [marketSegmentsLoading, setMarketSegmentsLoading] = useState(true); // NEW
    const [businessModelsLoading, setBusinessModelsLoading] = useState(true); // NEW
    const [filterError, setFilterError] = useState(null);
    // Dropdown state with search
    const [isFunctionGroupDropdownOpen, setIsFunctionGroupDropdownOpen] = useState(false);
    const [functionGroupSearchTerm, setFunctionGroupSearchTerm] = useState('');
    const [isLocationDropdownOpen, setIsLocationDropdownOpen] = useState(false);
    const [locationSearchTerm, setLocationSearchTerm] = useState('');
    const [isMarketSegmentDropdownOpen, setIsMarketSegmentDropdownOpen] = useState(false); // NEW
    const [marketSegmentSearchTerm, setMarketSegmentSearchTerm] = useState(''); // NEW
    const [isBusinessModelDropdownOpen, setIsBusinessModelDropdownOpen] = useState(false); // NEW
    const [businessModelSearchTerm, setBusinessModelSearchTerm] = useState(''); // NEW
    const dropdownRef = useRef(null);
    const searchInputRef = useRef(null);
    const locationDropdownRef = useRef(null);
    const locationSearchInputRef = useRef(null);
    const marketSegmentDropdownRef = useRef(null); // NEW
    const marketSegmentSearchInputRef = useRef(null); // NEW
    const businessModelDropdownRef = useRef(null); // NEW
    const businessModelSearchInputRef = useRef(null); // NEW
    // Collapsible states for filter blocks
    const [isFunctionGroupOpen, setIsFunctionGroupOpen] = useState(true);
    const [isIndustryOpen, setIsIndustryOpen] = useState(true);
    const [isMarketSegmentOpen, setIsMarketSegmentOpen] = useState(true); // NEW
    const [isBusinessModelOpen, setIsBusinessModelOpen] = useState(true); // NEW
    const [isLocationOpen, setIsLocationOpen] = useState(true);
    const [isCompanySizeOpen, setIsCompanySizeOpen] = useState(true);
    // Dropdown states for industry filters
    const [isIndustryDropdownOpen, setIsIndustryDropdownOpen] = useState(false);
    const [industrySearchTerm, setIndustrySearchTerm] = useState('');
    const [isSubIndustryDropdownOpen, setIsSubIndustryDropdownOpen] = useState(false);
    const [subIndustrySearchTerm, setSubIndustrySearchTerm] = useState('');
    // 🔍 Use the new robust database filters hook
    const { contacts: leads, // Rename contacts to leads for compatibility
    loading, error, filters, currentPage: page, totalPages, total, totalContacts, currentType, setFilters, setPage, setType, removeFilter, clearAllFilters: clearError, hasActiveFilters: hasFiltersFromHook, refetch, } = useDatabaseFilters();
    // Function to update available sub-industries based on selected industries
    const updateAvailableSubIndustries = useCallback(async () => {
        if (!filters.industry?.length) {
            setAvailableSubIndustries([]);
            return;
        }
        try {
            // Use available_leads_list RPC instead of dropped view
            const { data, error } = await supabase.rpc('available_leads_list', {
                target_client_id: activeClientId || '00000000-0000-0000-0000-000000000000',
                industries: filters.industry,
                page: 1,
                page_size: 1000 // Get enough data to extract all sub-industries
            });
            if (!error && data) {
                // Get unique sub-industries
                const uniqueSubIndustries = [...new Set(data.map(item => item.sub_industry).filter(Boolean))];
                setAvailableSubIndustries(uniqueSubIndustries);
            }
            else {
                setAvailableSubIndustries([]);
            }
        }
        catch (err) {
            logger.error('Error fetching sub-industries:', err);
            setAvailableSubIndustries([]);
        }
    }, [filters.industry]);
    // Update sub-industries when industries change
    useEffect(() => {
        updateAvailableSubIndustries();
    }, [updateAvailableSubIndustries]);
    const hasActiveFilters = !!(searchQuery ||
        verifiedFilter !== undefined ||
        filters.functionGroup?.length ||
        filters.industry?.length ||
        filters.subIndustry?.length ||
        filters.location?.length ||
        companySizeRange[0] !== 0 ||
        companySizeRange[1] !== 10000);
    const handleClearFilters = () => {
        setSearchQuery('');
        setVerifiedFilter(undefined);
        setFunctionGroupFilter([]);
        setIndustryFilter([]);
        setSubIndustryFilter([]);
        setCompanySizeRange([0, 10000]);
        setFilters({});
        clearError();
        // Clear timers and search state
        if (searchDebounceTimer) {
            clearTimeout(searchDebounceTimer);
            setSearchDebounceTimer(null);
        }
        if (loadingTimer) {
            clearTimeout(loadingTimer);
            setLoadingTimer(null);
        }
        setIsSearching(false);
        // Clear search from URL params as well
        const newParams = new URLSearchParams();
        setSearchParams(newParams);
    };
    // Intelligent delay calculation based on typing patterns
    const getOptimalDelay = useCallback((inputValue, previousValue, currentTypingSpeed) => {
        // Backspace/correction detection - give more time for corrections
        if (inputValue.length < previousValue.length) {
            return 500;
        }
        // Short queries need more time - user might still be typing
        if (inputValue.trim().length <= 2) {
            return 700;
        }
        // Rapid typing detection (>3 chars per second) - user still typing
        if (currentTypingSpeed > 3) {
            return 600;
        }
        // Normal typing - balanced timing
        return 450;
    }, []);
    const handleSearchChange = useCallback((value) => {
        const currentTime = Date.now();
        // Calculate typing speed (characters per second)
        if (lastInputTime > 0) {
            const timeDiff = currentTime - lastInputTime;
            const charDiff = Math.abs(value.length - previousSearchValue.length);
            const newTypingSpeed = timeDiff > 0 ? (charDiff / (timeDiff / 1000)) : 0;
            setTypingSpeed(newTypingSpeed);
        }
        setSearchQuery(value);
        setLastInputTime(currentTime);
        setPreviousSearchValue(searchQuery);
        // Clear existing timers
        if (searchDebounceTimer) {
            clearTimeout(searchDebounceTimer);
        }
        if (loadingTimer) {
            clearTimeout(loadingTimer);
            setIsSearching(false);
        }
        // Calculate optimal delay based on typing pattern
        const delay = getOptimalDelay(value, searchQuery, typingSpeed);
        // Set smart loading timer - only show loading after user pauses typing
        const newLoadingTimer = window.setTimeout(() => {
            setIsSearching(true);
        }, 200);
        setLoadingTimer(newLoadingTimer);
        // Set debounced search timer with intelligent delay
        const timer = window.setTimeout(() => {
            const newParams = new URLSearchParams(searchParams.toString());
            if (value.trim()) {
                newParams.set('q', value.trim());
            }
            else {
                newParams.delete('q');
            }
            // Reset to page 1 when searching
            newParams.delete('page');
            setSearchParams(newParams);
            setIsSearching(false);
            // Clear loading timer since search is executing
            if (loadingTimer) {
                clearTimeout(loadingTimer);
                setLoadingTimer(null);
            }
        }, delay);
        setSearchDebounceTimer(timer);
    }, [searchParams, setSearchParams, searchDebounceTimer, loadingTimer, lastInputTime, previousSearchValue, searchQuery, typingSpeed, getOptimalDelay]);
    // Sync search query with URL params (for browser back/forward)
    useEffect(() => {
        const urlSearchQuery = searchParams.get('q') || '';
        if (urlSearchQuery !== searchQuery) {
            setSearchQuery(urlSearchQuery);
        }
    }, [searchParams, searchQuery]);
    // Cleanup timers on unmount
    useEffect(() => {
        return () => {
            if (searchDebounceTimer) {
                clearTimeout(searchDebounceTimer);
            }
            if (loadingTimer) {
                clearTimeout(loadingTimer);
            }
        };
    }, [searchDebounceTimer, loadingTimer]);
    // Fetch all filter options from database using RPC functions - optimized
    useEffect(() => {
        const fetchFilterOptions = async () => {
            try {
                setFilterError(null);
                // Start alle RPC calls parallel - gebruik Promise.allSettled voor betere error handling
                const results = await Promise.allSettled([
                    supabase.rpc('get_available_function_groups'),
                    supabase.rpc('get_available_industries'),
                    supabase.rpc('get_available_sub_industries'),
                    supabase.rpc('get_available_locations'),
                    supabase.rpc('get_available_market_segments'),
                    supabase.rpc('get_available_business_models'),
                ]);
                // Process results individually - een gefaalde call blokkeert de rest niet
                const [fgRes, indRes, subIndRes, locRes, msRes, bmRes] = results;
                // Function Groups
                if (fgRes.status === 'fulfilled' && !fgRes.value.error) {
                    const functionGroups = fgRes.value.data?.map(item => item.function_group) || [];
                    setAvailableFunctionGroups(functionGroups);
                }
                setFunctionGroupsLoading(false);
                // Industries 
                if (indRes.status === 'fulfilled' && !indRes.value.error) {
                    const industries = indRes.value.data?.map(item => item.industry) || [];
                    setAvailableIndustries(industries);
                }
                setIndustriesLoading(false);
                // Sub-Industries
                if (subIndRes.status === 'fulfilled' && !subIndRes.value.error) {
                    const subIndustries = subIndRes.value.data?.map(item => item.sub_industry) || [];
                    setAvailableSubIndustries(subIndustries);
                }
                // Note: Sub-industries will be filtered dynamically when industries are selected
                // Locations
                if (locRes.status === 'fulfilled' && !locRes.value.error) {
                    const locations = locRes.value.data?.map(item => item.location) || [];
                    setAvailableLocations(locations);
                }
                setLocationsLoading(false);
                // Market Segments
                if (msRes.status === 'fulfilled' && !msRes.value.error) {
                    const marketSegments = msRes.value.data?.map(item => item.market_segment) || [];
                    setAvailableMarketSegments(marketSegments);
                }
                setMarketSegmentsLoading(false);
                // Business Models
                if (bmRes.status === 'fulfilled' && !bmRes.value.error) {
                    const businessModels = bmRes.value.data?.map(item => item.business_model) || [];
                    setAvailableBusinessModels(businessModels);
                }
                setBusinessModelsLoading(false);
                // Check voor failures
                const failed = results.filter(r => r.status === 'rejected' || (r.status === 'fulfilled' && r.value.error));
                if (failed.length > 0) {
                    logger.warn('Sommige filter opties konden niet geladen worden:', failed);
                }
            }
            catch (error) {
                logger.error('Error fetching filter options:', error);
                setFilterError('Fout bij laden van filteropties. Probeer opnieuw.');
                // Stop alle loading states
                setFunctionGroupsLoading(false);
                setIndustriesLoading(false);
                setLocationsLoading(false);
                setMarketSegmentsLoading(false);
                setBusinessModelsLoading(false);
            }
        };
        // Start loading meteen, wacht niet op activeClientId
        fetchFilterOptions();
    }, []); // Lege dependency array - filters hoeven alleen 1x geladen
    // Handle function group selection using new hook
    const handleFunctionGroupToggle = (functionGroup) => {
        const currentFunctionGroups = filters.functionGroup || [];
        const newSelected = currentFunctionGroups.includes(functionGroup)
            ? currentFunctionGroups.filter(f => f !== functionGroup)
            : [...currentFunctionGroups, functionGroup];
        setFilters({
            ...filters,
            functionGroup: newSelected.length > 0 ? newSelected : undefined
        });
        // Clear search term after selection
        setFunctionGroupSearchTerm('');
    };
    // Handle industry selection using new hook
    const handleIndustryToggle = (industry) => {
        const currentIndustries = filters.industry || [];
        const newSelected = currentIndustries.includes(industry)
            ? currentIndustries.filter(i => i !== industry)
            : [...currentIndustries, industry];
        // Clear sub-industries when industries change - they will be reloaded by useEffect
        setFilters({
            ...filters,
            industry: newSelected.length > 0 ? newSelected : undefined,
            subIndustry: undefined // Clear sub-industries, they will be filtered by new selection
        });
        setIndustrySearchTerm('');
    };
    // Handle sub-industry selection using new hook
    const handleSubIndustryToggle = (subIndustry) => {
        const currentSubIndustries = filters.subIndustry || [];
        const newSelected = currentSubIndustries.includes(subIndustry)
            ? currentSubIndustries.filter(s => s !== subIndustry)
            : [...currentSubIndustries, subIndustry];
        setFilters({
            ...filters,
            subIndustry: newSelected.length > 0 ? newSelected : undefined
        });
    };
    // Filter function groups based on search term
    const filteredFunctionGroups = availableFunctionGroups.filter(group => group.toLowerCase().includes(functionGroupSearchTerm.toLowerCase()));
    // Filter locations based on search term
    const filteredLocations = availableLocations.filter(location => location.toLowerCase().includes(locationSearchTerm.toLowerCase()));
    // Handle dropdown opening and focus search input
    const handleDropdownToggle = () => {
        setIsFunctionGroupDropdownOpen(!isFunctionGroupDropdownOpen);
        if (!isFunctionGroupDropdownOpen) {
            // Focus search input after dropdown opens
            setTimeout(() => {
                searchInputRef.current?.focus();
            }, 10);
        }
    };
    // Handle location selection using new hook
    const handleLocationToggle = (location) => {
        const currentLocations = filters.location || [];
        const newSelected = currentLocations.includes(location)
            ? currentLocations.filter(l => l !== location)
            : [...currentLocations, location];
        setFilters({
            ...filters,
            location: newSelected.length > 0 ? newSelected : undefined
        });
        setLocationSearchTerm('');
    };
    const handleLocationDropdownToggle = () => {
        setIsLocationDropdownOpen(!isLocationDropdownOpen);
        if (!isLocationDropdownOpen) {
            setTimeout(() => {
                locationSearchInputRef.current?.focus();
            }, 10);
        }
    };
    // Handle company size range changes
    const handleCompanySizeRangeChange = (newRange) => {
        setCompanySizeRange(newRange);
        // Update the filter hook immediately
        const [min, max] = newRange;
        const newFilter = {};
        if (min > 0)
            newFilter.min = min;
        if (max < 10000)
            newFilter.max = max;
        setFilters({
            ...filters,
            companySize: Object.keys(newFilter).length > 0 ? newFilter : undefined
        });
    };
    const handleCompanySizeInputChange = (type, value) => {
        const newRange = [...companySizeRange];
        if (type === 'min') {
            newRange[0] = Math.max(0, Math.min(value, 10000));
        }
        else {
            newRange[1] = Math.min(10000, Math.max(0, value));
        }
        handleCompanySizeRangeChange(newRange);
    };
    // Handle dropdown outside clicks and cleanup
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsFunctionGroupDropdownOpen(false);
                setFunctionGroupSearchTerm('');
            }
            // Industry dropdowns
            if (!event.target || !(event.target.closest('.industry-dropdown'))) {
                setIsIndustryDropdownOpen(false);
                setIndustrySearchTerm('');
                setIsSubIndustryDropdownOpen(false);
                setSubIndustrySearchTerm('');
            }
            if (locationDropdownRef.current && !locationDropdownRef.current.contains(event.target)) {
                setIsLocationDropdownOpen(false);
                setLocationSearchTerm('');
            }
            if (marketSegmentDropdownRef.current && !marketSegmentDropdownRef.current.contains(event.target)) {
                setIsMarketSegmentDropdownOpen(false);
                setMarketSegmentSearchTerm('');
            }
            if (businessModelDropdownRef.current && !businessModelDropdownRef.current.contains(event.target)) {
                setIsBusinessModelDropdownOpen(false);
                setBusinessModelSearchTerm('');
            }
        };
        const handleEscape = (event) => {
            if (event.key === 'Escape') {
                setIsFunctionGroupDropdownOpen(false);
                setFunctionGroupSearchTerm('');
                setIsIndustryDropdownOpen(false);
                setIndustrySearchTerm('');
                setIsSubIndustryDropdownOpen(false);
                setSubIndustrySearchTerm('');
                setIsLocationDropdownOpen(false);
                setLocationSearchTerm('');
                setIsMarketSegmentDropdownOpen(false);
                setMarketSegmentSearchTerm('');
                setIsBusinessModelDropdownOpen(false);
                setBusinessModelSearchTerm('');
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        document.addEventListener('keydown', handleEscape);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('keydown', handleEscape);
        };
    }, []);
    return (_jsxs("div", { className: "fixed inset-0 top-16 left-16 flex bg-background", children: [_jsxs("div", { className: "flex-shrink-0 w-80 bg-background border-r border-border p-6 overflow-y-auto", children: [_jsx("h2", { className: "text-lg font-semibold text-foreground mb-6", children: "Filters" }), _jsxs("div", { className: "mb-0 pb-6 pt-6 border-t border-border", children: [_jsxs("button", { onClick: () => setIsFunctionGroupOpen(!isFunctionGroupOpen), className: "w-full flex items-center justify-between text-left pb-2", children: [_jsx("h3", { className: "text-sm font-medium text-foreground", children: "Functiegroep" }), _jsxs("div", { className: "flex items-center space-x-2", children: [_jsx("span", { className: "text-xs text-muted-foreground", children: filters.functionGroup?.length || 0 }), isFunctionGroupOpen ? (_jsx(ChevronUp, { className: "h-4 w-4 text-muted-foreground" })) : (_jsx(ChevronDown, { className: "h-4 w-4 text-muted-foreground" }))] })] }), isFunctionGroupOpen && (_jsx("div", { className: "mt-3", ref: dropdownRef, children: _jsxs("div", { className: "relative", children: [_jsxs("button", { type: "button", onClick: handleDropdownToggle, className: "w-full flex items-center justify-between px-4 py-3 bg-card border border-border rounded-lg text-sm text-foreground hover:bg-muted/50 focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all duration-200 shadow-sm hover:shadow-md", children: [_jsx("div", { className: "flex items-center space-x-2 flex-1 min-w-0", children: functionGroupsLoading ? (_jsx("span", { className: "text-muted-foreground", children: "Laden..." })) : functionGroupFilter.length === 0 ? (_jsx("span", { className: "text-muted-foreground", children: "Selecteer functiegroepen" })) : functionGroupFilter.length === 1 ? (_jsx("span", { className: "truncate", children: functionGroupFilter[0] })) : (_jsxs("span", { className: "truncate", children: [functionGroupFilter[0], " +", functionGroupFilter.length - 1, " meer"] })) }), _jsx(ChevronDown, { className: `h-4 w-4 text-muted-foreground transition-transform duration-200 ${isFunctionGroupDropdownOpen ? 'rotate-180' : ''}` })] }), isFunctionGroupDropdownOpen && (_jsxs("div", { className: "absolute z-50 w-full mt-2 bg-card border border-border rounded-lg shadow-lg max-h-72 overflow-hidden", children: [_jsx("div", { className: "p-3 border-b border-border", children: _jsx("input", { ref: searchInputRef, type: "text", placeholder: "Type om te zoeken...", value: functionGroupSearchTerm, onChange: (e) => setFunctionGroupSearchTerm(e.target.value), className: "w-full px-3 py-2 text-sm border border-border rounded-md bg-background text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary", onClick: (e) => e.stopPropagation() }) }), _jsx("div", { className: "max-h-48 overflow-y-auto p-2", children: functionGroupsLoading ? (_jsx("div", { className: "px-3 py-2 text-sm text-muted-foreground", children: "Laden van functiegroepen..." })) : filteredFunctionGroups.length === 0 ? (_jsx("div", { className: "px-3 py-2 text-sm text-muted-foreground", children: functionGroupSearchTerm
                                                            ? `Geen functiegroepen gevonden voor "${functionGroupSearchTerm}"`
                                                            : 'Geen functiegroepen beschikbaar' })) : (filteredFunctionGroups.map((group) => (_jsxs("div", { className: "flex items-start space-x-3 px-3 py-2 rounded-md hover:bg-muted/50 cursor-pointer group transition-colors duration-150", onClick: () => handleFunctionGroupToggle(group), children: [_jsx("input", { type: "checkbox", checked: filters.functionGroup?.includes(group) || false, onChange: () => handleFunctionGroupToggle(group), className: "sr-only peer", id: `filter-function-group-${group}` }), _jsx("div", { className: `w-5 h-5 min-w-[20px] min-h-[20px] mt-0.5 rounded-full border-2 transition-all duration-300 ease-out hover:scale-110 hover:shadow-lg cursor-pointer flex items-center justify-center flex-shrink-0 ${filters.functionGroup?.includes(group)
                                                                    ? 'bg-gradient-to-r from-blue-500 to-indigo-600 border-transparent'
                                                                    : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800'}`, children: _jsx("svg", { className: `w-3 h-3 text-white transition-all duration-200 ${filters.functionGroup?.includes(group) ? 'opacity-100 scale-100' : 'opacity-0 scale-75'}`, viewBox: "0 0 12 12", fill: "currentColor", children: _jsx("path", { d: "M10.28 2.28L3.989 8.575 1.695 6.28A1 1 0 00.28 7.695l3 3a1 1 0 001.414 0l7-7A1 1 0 0010.28 2.28z" }) }) }), _jsx("span", { className: "text-sm text-foreground group-hover:text-primary transition-colors", children: group })] }, group)))) })] }))] }) }))] }), _jsxs("div", { className: "mb-0 pb-6 pt-6 border-t border-border", children: [_jsxs("button", { onClick: () => setIsIndustryOpen(!isIndustryOpen), className: "w-full flex items-center justify-between text-left pb-2", children: [_jsx("h3", { className: "text-sm font-medium text-foreground", children: "Industrie" }), _jsxs("div", { className: "flex items-center space-x-2", children: [_jsx("span", { className: "text-xs text-muted-foreground", children: (filters.industry?.length || 0) + (filters.subIndustry?.length || 0) }), isIndustryOpen ? (_jsx(ChevronUp, { className: "h-4 w-4 text-muted-foreground" })) : (_jsx(ChevronDown, { className: "h-4 w-4 text-muted-foreground" }))] })] }), isIndustryOpen && (_jsxs("div", { className: "mt-3 space-y-4", children: [_jsxs("div", { children: [_jsx("label", { className: "text-xs font-medium text-muted-foreground mb-2 block uppercase tracking-wide", children: "Industrie" }), _jsxs("div", { className: "relative industry-dropdown", children: [_jsxs("button", { type: "button", onClick: () => setIsIndustryDropdownOpen(!isIndustryDropdownOpen), className: "w-full flex items-center justify-between px-4 py-3 bg-card border border-border rounded-lg text-sm text-foreground hover:bg-muted/50 focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all duration-200 shadow-sm hover:shadow-md", children: [_jsx("div", { className: "flex items-center space-x-2 flex-1 min-w-0", children: industriesLoading ? (_jsx("span", { className: "text-muted-foreground", children: "Laden..." })) : (filters.industry?.length || 0) === 0 ? (_jsx("span", { className: "text-muted-foreground", children: "Selecteer industrie\u00EBn" })) : (filters.industry?.length || 0) === 1 ? (_jsx("span", { className: "truncate", children: filters.industry?.[0] })) : (_jsxs("span", { className: "truncate", children: [filters.industry?.[0], " +", (filters.industry?.length || 0) - 1, " meer"] })) }), _jsx(ChevronDown, { className: `h-4 w-4 text-muted-foreground transition-transform duration-200 ${isIndustryDropdownOpen ? 'rotate-180' : ''}` })] }), isIndustryDropdownOpen && (_jsxs("div", { className: "absolute z-50 w-full mt-2 bg-card border border-border rounded-lg shadow-lg max-h-72 overflow-hidden", children: [_jsx("div", { className: "p-3 border-b border-border", children: _jsx("input", { type: "text", placeholder: "Zoek industrie...", value: industrySearchTerm, onChange: (e) => setIndustrySearchTerm(e.target.value), className: "w-full px-3 py-2 text-sm border border-border rounded-md bg-background text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary", onClick: (e) => e.stopPropagation() }) }), _jsx("div", { className: "max-h-48 overflow-y-auto p-2", children: industriesLoading ? (_jsx("div", { className: "px-3 py-2 text-sm text-muted-foreground", children: "Laden van industrie\u00EBn..." })) : availableIndustries.filter(industry => industry.toLowerCase().includes(industrySearchTerm.toLowerCase())).length === 0 ? (_jsx("div", { className: "px-3 py-2 text-sm text-muted-foreground", children: industrySearchTerm
                                                                        ? `Geen industrieën gevonden voor "${industrySearchTerm}"`
                                                                        : 'Geen industrieën beschikbaar' })) : (availableIndustries.filter(industry => industry.toLowerCase().includes(industrySearchTerm.toLowerCase())).map((industry) => (_jsxs("div", { className: "flex items-start space-x-3 px-3 py-2 rounded-md hover:bg-muted/50 cursor-pointer group transition-colors duration-150", onClick: () => handleIndustryToggle(industry), children: [_jsx("input", { type: "checkbox", checked: filters.industry?.includes(industry) || false, readOnly: true, className: "sr-only peer", id: `filter-industry-${industry}` }), _jsx("div", { className: `w-5 h-5 min-w-[20px] min-h-[20px] mt-0.5 rounded-full border-2 transition-all duration-300 ease-out hover:scale-110 hover:shadow-lg cursor-pointer flex items-center justify-center flex-shrink-0 ${filters.industry?.includes(industry)
                                                                                ? 'bg-gradient-to-r from-green-500 to-emerald-600 border-transparent'
                                                                                : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800'}`, children: _jsx("svg", { className: `w-3 h-3 text-white transition-all duration-200 ${filters.industry?.includes(industry) ? 'opacity-100 scale-100' : 'opacity-0 scale-75'}`, viewBox: "0 0 12 12", fill: "currentColor", children: _jsx("path", { d: "M10.28 2.28L3.989 8.575 1.695 6.28A1 1 0 00.28 7.695l3 3a1 1 0 001.414 0l7-7A1 1 0 0010.28 2.28z" }) }) }), _jsx("span", { className: "text-sm text-foreground group-hover:text-primary transition-colors", children: industry })] }, industry)))) })] }))] })] }), _jsxs("div", { children: [_jsx("label", { className: "text-xs font-medium text-muted-foreground mb-2 block uppercase tracking-wide", children: "Sub-Industrie" }), _jsxs("div", { className: "relative industry-dropdown", children: [_jsxs("button", { type: "button", onClick: () => filters.industry?.length ? setIsSubIndustryDropdownOpen(!isSubIndustryDropdownOpen) : null, className: "w-full flex items-center justify-between px-4 py-3 bg-card border border-border rounded-lg text-sm text-foreground hover:bg-muted/50 focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all duration-200 shadow-sm hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed", disabled: !filters.industry?.length, children: [_jsx("div", { className: "flex items-center space-x-2 flex-1 min-w-0", children: !filters.industry?.length ? (_jsx("span", { className: "text-muted-foreground italic", children: "Selecteer eerst een industrie" })) : industriesLoading ? (_jsx("span", { className: "text-muted-foreground", children: "Laden..." })) : (filters.subIndustry?.length || 0) === 0 ? (_jsx("span", { className: "text-muted-foreground", children: "Selecteer sub-industrie\u00EBn" })) : (filters.subIndustry?.length || 0) === 1 ? (_jsx("span", { className: "truncate", children: filters.subIndustry?.[0] })) : (_jsxs("span", { className: "truncate", children: [filters.subIndustry?.[0], " +", (filters.subIndustry?.length || 0) - 1, " meer"] })) }), _jsx(ChevronDown, { className: `h-4 w-4 text-muted-foreground transition-transform duration-200 ${isSubIndustryDropdownOpen ? 'rotate-180' : ''}` })] }), isSubIndustryDropdownOpen && filters.industry?.length && (_jsxs("div", { className: "absolute z-50 w-full mt-2 bg-card border border-border rounded-lg shadow-lg max-h-72 overflow-hidden", children: [_jsx("div", { className: "p-3 border-b border-border", children: _jsx("input", { type: "text", placeholder: "Zoek sub-industrie...", value: subIndustrySearchTerm, onChange: (e) => setSubIndustrySearchTerm(e.target.value), className: "w-full px-3 py-2 text-sm border border-border rounded-md bg-background text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary", onClick: (e) => e.stopPropagation() }) }), _jsx("div", { className: "max-h-48 overflow-y-auto p-2", children: industriesLoading ? (_jsx("div", { className: "px-3 py-2 text-sm text-muted-foreground", children: "Laden van sub-industrie\u00EBn..." })) : availableSubIndustries.filter(subIndustry => subIndustry.toLowerCase().includes(subIndustrySearchTerm.toLowerCase())).length === 0 ? (_jsx("div", { className: "px-3 py-2 text-sm text-muted-foreground", children: subIndustrySearchTerm
                                                                        ? `Geen sub-industrieën gevonden voor "${subIndustrySearchTerm}"`
                                                                        : 'Geen sub-industrieën beschikbaar voor deze industrieën' })) : (availableSubIndustries.filter(subIndustry => subIndustry.toLowerCase().includes(subIndustrySearchTerm.toLowerCase())).map((subIndustry) => (_jsxs("div", { className: "flex items-start space-x-3 px-3 py-2 rounded-md hover:bg-muted/50 cursor-pointer group transition-colors duration-150", onClick: () => handleSubIndustryToggle(subIndustry), children: [_jsx("input", { type: "checkbox", checked: filters.subIndustry?.includes(subIndustry) || false, readOnly: true, className: "sr-only peer", id: `filter-sub-industry-${subIndustry}` }), _jsx("div", { className: `w-5 h-5 min-w-[20px] min-h-[20px] mt-0.5 rounded-full border-2 transition-all duration-300 ease-out hover:scale-110 hover:shadow-lg cursor-pointer flex items-center justify-center flex-shrink-0 ${filters.subIndustry?.includes(subIndustry)
                                                                                ? 'bg-gradient-to-r from-emerald-500 to-teal-600 border-transparent'
                                                                                : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800'}`, children: _jsx("svg", { className: `w-3 h-3 text-white transition-all duration-200 ${filters.subIndustry?.includes(subIndustry) ? 'opacity-100 scale-100' : 'opacity-0 scale-75'}`, viewBox: "0 0 12 12", fill: "currentColor", children: _jsx("path", { d: "M10.28 2.28L3.989 8.575 1.695 6.28A1 1 0 00.28 7.695l3 3a1 1 0 001.414 0l7-7A1 1 0 0010.28 2.28z" }) }) }), _jsx("span", { className: "text-sm text-foreground group-hover:text-primary transition-colors", children: subIndustry })] }, subIndustry)))) })] }))] })] })] }))] }), _jsxs("div", { className: "mb-0 pb-6 pt-6 border-t border-border", children: [_jsxs("button", { onClick: () => setIsMarketSegmentOpen(!isMarketSegmentOpen), className: "w-full flex items-center justify-between text-left pb-2", children: [_jsx("h3", { className: "text-sm font-medium text-foreground", children: "Marktsegment" }), _jsxs("div", { className: "flex items-center space-x-2", children: [_jsx("span", { className: "text-xs text-muted-foreground", children: filters.marketSegment?.length || 0 }), isMarketSegmentOpen ? (_jsx(ChevronUp, { className: "h-4 w-4 text-muted-foreground" })) : (_jsx(ChevronDown, { className: "h-4 w-4 text-muted-foreground" }))] })] }), isMarketSegmentOpen && (_jsx("div", { className: "mt-3", ref: marketSegmentDropdownRef, children: _jsxs("div", { className: "relative", children: [_jsxs("button", { type: "button", onClick: () => setIsMarketSegmentDropdownOpen(!isMarketSegmentDropdownOpen), className: "w-full flex items-center justify-between px-4 py-3 bg-card border border-border rounded-lg text-sm text-foreground hover:bg-muted/50 focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all duration-200 shadow-sm hover:shadow-md", children: [_jsx("div", { className: "flex items-center space-x-2 flex-1 min-w-0", children: marketSegmentsLoading ? (_jsx("span", { className: "text-muted-foreground", children: "Laden..." })) : (filters.marketSegment?.length || 0) === 0 ? (_jsx("span", { className: "text-muted-foreground", children: "Selecteer marktsegmenten" })) : (filters.marketSegment?.length || 0) === 1 ? (_jsx("span", { className: "truncate", children: filters.marketSegment?.[0] })) : (_jsxs("span", { className: "truncate", children: [filters.marketSegment?.[0], " +", (filters.marketSegment?.length || 0) - 1, " meer"] })) }), _jsx(ChevronDown, { className: `h-4 w-4 text-muted-foreground transition-transform duration-200 ${isMarketSegmentDropdownOpen ? 'rotate-180' : ''}` })] }), isMarketSegmentDropdownOpen && (_jsxs("div", { className: "absolute z-50 w-full mt-2 bg-card border border-border rounded-lg shadow-lg max-h-72 overflow-hidden", children: [_jsx("div", { className: "p-3 border-b border-border", children: _jsx("input", { ref: marketSegmentSearchInputRef, type: "text", placeholder: "Type om te zoeken...", value: marketSegmentSearchTerm, onChange: (e) => setMarketSegmentSearchTerm(e.target.value), className: "w-full px-3 py-2 text-sm border border-border rounded-md bg-background text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary", onClick: (e) => e.stopPropagation() }) }), _jsx("div", { className: "max-h-48 overflow-y-auto p-2", children: marketSegmentsLoading ? (_jsx("div", { className: "px-3 py-2 text-sm text-muted-foreground", children: "Laden van marktsegmenten..." })) : availableMarketSegments.filter(ms => ms.toLowerCase().includes(marketSegmentSearchTerm.toLowerCase())).length === 0 ? (_jsx("div", { className: "px-3 py-2 text-sm text-muted-foreground", children: marketSegmentSearchTerm
                                                            ? `Geen marktsegmenten gevonden voor "${marketSegmentSearchTerm}"`
                                                            : 'Geen marktsegmenten beschikbaar' })) : (availableMarketSegments.filter(ms => ms.toLowerCase().includes(marketSegmentSearchTerm.toLowerCase())).map((marketSegment) => (_jsxs("div", { className: "flex items-start space-x-3 px-3 py-2 rounded-md hover:bg-muted/50 cursor-pointer group transition-colors duration-150", onClick: () => {
                                                            const currentMarketSegments = filters.marketSegment || [];
                                                            const newSelected = currentMarketSegments.includes(marketSegment)
                                                                ? currentMarketSegments.filter(ms => ms !== marketSegment)
                                                                : [...currentMarketSegments, marketSegment];
                                                            setFilters({
                                                                ...filters,
                                                                marketSegment: newSelected.length > 0 ? newSelected : undefined
                                                            });
                                                            setMarketSegmentSearchTerm('');
                                                        }, children: [_jsx("input", { type: "checkbox", checked: filters.marketSegment?.includes(marketSegment) || false, readOnly: true, className: "sr-only peer", id: `filter-market-segment-${marketSegment}` }), _jsx("div", { className: `w-5 h-5 min-w-[20px] min-h-[20px] mt-0.5 rounded-full border-2 transition-all duration-300 ease-out hover:scale-110 hover:shadow-lg cursor-pointer flex items-center justify-center flex-shrink-0 ${filters.marketSegment?.includes(marketSegment)
                                                                    ? 'bg-gradient-to-r from-blue-500 to-indigo-600 border-transparent'
                                                                    : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800'}`, children: _jsx("svg", { className: `w-3 h-3 text-white transition-all duration-200 ${filters.marketSegment?.includes(marketSegment) ? 'opacity-100 scale-100' : 'opacity-0 scale-75'}`, viewBox: "0 0 12 12", fill: "currentColor", children: _jsx("path", { d: "M10.28 2.28L3.989 8.575 1.695 6.28A1 1 0 00.28 7.695l3 3a1 1 0 001.414 0l7-7A1 1 0 0010.28 2.28z" }) }) }), _jsx("span", { className: "text-sm text-foreground group-hover:text-primary transition-colors", children: marketSegment })] }, marketSegment)))) })] }))] }) }))] }), _jsxs("div", { className: "mb-0 pb-6 pt-6 border-t border-border", children: [_jsxs("button", { onClick: () => setIsBusinessModelOpen(!isBusinessModelOpen), className: "w-full flex items-center justify-between text-left pb-2", children: [_jsx("h3", { className: "text-sm font-medium text-foreground", children: "Business Model" }), _jsxs("div", { className: "flex items-center space-x-2", children: [_jsx("span", { className: "text-xs text-muted-foreground", children: filters.businessModel?.length || 0 }), isBusinessModelOpen ? (_jsx(ChevronUp, { className: "h-4 w-4 text-muted-foreground" })) : (_jsx(ChevronDown, { className: "h-4 w-4 text-muted-foreground" }))] })] }), isBusinessModelOpen && (_jsx("div", { className: "mt-3", ref: businessModelDropdownRef, children: _jsxs("div", { className: "relative", children: [_jsxs("button", { type: "button", onClick: () => setIsBusinessModelDropdownOpen(!isBusinessModelDropdownOpen), className: "w-full flex items-center justify-between px-4 py-3 bg-card border border-border rounded-lg text-sm text-foreground hover:bg-muted/50 focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all duration-200 shadow-sm hover:shadow-md", children: [_jsx("div", { className: "flex items-center space-x-2 flex-1 min-w-0", children: businessModelsLoading ? (_jsx("span", { className: "text-muted-foreground", children: "Laden..." })) : (filters.businessModel?.length || 0) === 0 ? (_jsx("span", { className: "text-muted-foreground", children: "Selecteer business modellen" })) : (filters.businessModel?.length || 0) === 1 ? (_jsx("span", { className: "truncate", children: filters.businessModel?.[0] })) : (_jsxs("span", { className: "truncate", children: [filters.businessModel?.[0], " +", (filters.businessModel?.length || 0) - 1, " meer"] })) }), _jsx(ChevronDown, { className: `h-4 w-4 text-muted-foreground transition-transform duration-200 ${isBusinessModelDropdownOpen ? 'rotate-180' : ''}` })] }), isBusinessModelDropdownOpen && (_jsxs("div", { className: "absolute z-50 w-full mt-2 bg-card border border-border rounded-lg shadow-lg max-h-72 overflow-hidden", children: [_jsx("div", { className: "p-3 border-b border-border", children: _jsx("input", { ref: businessModelSearchInputRef, type: "text", placeholder: "Type om te zoeken...", value: businessModelSearchTerm, onChange: (e) => setBusinessModelSearchTerm(e.target.value), className: "w-full px-3 py-2 text-sm border border-border rounded-md bg-background text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary", onClick: (e) => e.stopPropagation() }) }), _jsx("div", { className: "max-h-48 overflow-y-auto p-2", children: businessModelsLoading ? (_jsx("div", { className: "px-3 py-2 text-sm text-muted-foreground", children: "Laden van business modellen..." })) : availableBusinessModels.filter(bm => bm.toLowerCase().includes(businessModelSearchTerm.toLowerCase())).length === 0 ? (_jsx("div", { className: "px-3 py-2 text-sm text-muted-foreground", children: businessModelSearchTerm
                                                            ? `Geen business modellen gevonden voor "${businessModelSearchTerm}"`
                                                            : 'Geen business modellen beschikbaar' })) : (availableBusinessModels.filter(bm => bm.toLowerCase().includes(businessModelSearchTerm.toLowerCase())).map((businessModel) => (_jsxs("div", { className: "flex items-start space-x-3 px-3 py-2 rounded-md hover:bg-muted/50 cursor-pointer group transition-colors duration-150", onClick: () => {
                                                            const currentBusinessModels = filters.businessModel || [];
                                                            const newSelected = currentBusinessModels.includes(businessModel)
                                                                ? currentBusinessModels.filter(bm => bm !== businessModel)
                                                                : [...currentBusinessModels, businessModel];
                                                            setFilters({
                                                                ...filters,
                                                                businessModel: newSelected.length > 0 ? newSelected : undefined
                                                            });
                                                            setBusinessModelSearchTerm('');
                                                        }, children: [_jsx("input", { type: "checkbox", checked: filters.businessModel?.includes(businessModel) || false, readOnly: true, className: "sr-only peer", id: `filter-business-model-${businessModel}` }), _jsx("div", { className: `w-5 h-5 min-w-[20px] min-h-[20px] mt-0.5 rounded-full border-2 transition-all duration-300 ease-out hover:scale-110 hover:shadow-lg cursor-pointer flex items-center justify-center flex-shrink-0 ${filters.businessModel?.includes(businessModel)
                                                                    ? 'bg-gradient-to-r from-purple-500 to-pink-600 border-transparent'
                                                                    : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800'}`, children: _jsx("svg", { className: `w-3 h-3 text-white transition-all duration-200 ${filters.businessModel?.includes(businessModel) ? 'opacity-100 scale-100' : 'opacity-0 scale-75'}`, viewBox: "0 0 12 12", fill: "currentColor", children: _jsx("path", { d: "M10.28 2.28L3.989 8.575 1.695 6.28A1 1 0 00.28 7.695l3 3a1 1 0 001.414 0l7-7A1 1 0 0010.28 2.28z" }) }) }), _jsx("span", { className: "text-sm text-foreground group-hover:text-primary transition-colors", children: businessModel })] }, businessModel)))) })] }))] }) }))] }), _jsxs("div", { className: "mb-0 pb-6 pt-6 border-t border-border", children: [_jsxs("button", { onClick: () => setIsLocationOpen(!isLocationOpen), className: "w-full flex items-center justify-between text-left pb-2", children: [_jsx("h3", { className: "text-sm font-medium text-foreground", children: "Locatie" }), _jsxs("div", { className: "flex items-center space-x-2", children: [_jsx("span", { className: "text-xs text-muted-foreground", children: filters.location?.length || 0 }), isLocationOpen ? (_jsx(ChevronUp, { className: "h-4 w-4 text-muted-foreground" })) : (_jsx(ChevronDown, { className: "h-4 w-4 text-muted-foreground" }))] })] }), isLocationOpen && (_jsxs("div", { className: "mt-3 space-y-4", children: [_jsxs("div", { className: "relative", ref: locationDropdownRef, children: [_jsxs("button", { type: "button", onClick: handleLocationDropdownToggle, className: "w-full flex items-center justify-between px-4 py-3 bg-card border border-border rounded-lg text-sm text-foreground hover:bg-muted/50 focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all duration-200 shadow-sm hover:shadow-md", children: [_jsx("div", { className: "flex items-center space-x-2 flex-1 min-w-0", children: locationsLoading ? (_jsx("span", { className: "text-muted-foreground", children: "Laden..." })) : (filters.location?.length || 0) === 0 ? (_jsx("span", { className: "text-muted-foreground", children: "Selecteer locaties" })) : (filters.location?.length || 0) === 1 ? (_jsx("span", { className: "truncate", children: filters.location?.[0] })) : (_jsxs("span", { className: "truncate", children: [filters.location?.[0], " +", (filters.location?.length || 0) - 1, " meer"] })) }), _jsx(ChevronDown, { className: `h-4 w-4 text-muted-foreground transition-transform duration-200 ${isLocationDropdownOpen ? 'rotate-180' : ''}` })] }), isLocationDropdownOpen && (_jsxs("div", { className: "absolute z-50 w-full mt-2 bg-card border border-border rounded-lg shadow-lg max-h-72 overflow-hidden", children: [_jsx("div", { className: "p-3 border-b border-border", children: _jsx("input", { ref: locationSearchInputRef, type: "text", placeholder: "Type om te zoeken...", value: locationSearchTerm, onChange: (e) => setLocationSearchTerm(e.target.value), className: "w-full px-3 py-2 text-sm border border-border rounded-md bg-background text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary", onClick: (e) => e.stopPropagation() }) }), _jsx("div", { className: "max-h-48 overflow-y-auto p-2", children: locationsLoading ? (_jsx("div", { className: "px-3 py-2 text-sm text-muted-foreground", children: "Laden van locaties..." })) : filteredLocations.length === 0 ? (_jsx("div", { className: "px-3 py-2 text-sm text-muted-foreground", children: locationSearchTerm
                                                                ? `Geen locaties gevonden voor "${locationSearchTerm}"`
                                                                : 'Geen locaties beschikbaar' })) : (filteredLocations.map((location) => (_jsxs("div", { className: "flex items-start space-x-3 px-3 py-2 rounded-md hover:bg-muted/50 cursor-pointer group transition-colors duration-150", onClick: () => handleLocationToggle(location), children: [_jsx("input", { type: "checkbox", checked: filters.location?.includes(location) || false, onChange: () => handleLocationToggle(location), className: "sr-only peer", id: `filter-location-${location}` }), _jsx("div", { className: `w-5 h-5 rounded-full border-2 transition-all duration-300 ease-out hover:scale-110 hover:shadow-lg cursor-pointer flex items-center justify-center ${filters.location?.includes(location) || false
                                                                        ? 'bg-gradient-to-r from-blue-500 to-indigo-600 border-transparent'
                                                                        : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800'}`, children: _jsx("svg", { className: `w-3 h-3 text-white transition-all duration-200 ${filters.location?.includes(location) || false ? 'opacity-100 scale-100' : 'opacity-0 scale-75'}`, viewBox: "0 0 12 12", fill: "currentColor", children: _jsx("path", { d: "M10.28 2.28L3.989 8.575 1.695 6.28A1 1 0 00.28 7.695l3 3a1 1 0 001.414 0l7-7A1 1 0 0010.28 2.28z" }) }) }), _jsx("span", { className: "text-sm text-foreground group-hover:text-primary transition-colors", children: location })] }, location)))) })] }))] }), filters.location && filters.location.length > 0 && (_jsxs("div", { className: "space-y-2", children: [_jsxs("div", { className: "text-xs font-medium text-muted-foreground uppercase tracking-wide", children: ["Geselecteerde locaties (", filters.location.length, ")"] }), _jsx("div", { className: "flex flex-wrap gap-2", children: filters.location.map((location) => (_jsxs("div", { className: "flex items-center space-x-2 px-3 py-2 bg-primary/10 dark:bg-primary/20 rounded-lg border border-primary/20 group hover:bg-primary/20 dark:hover:bg-primary/30 transition-colors duration-150", children: [_jsx("div", { className: `w-4 h-4 rounded-full border-2 transition-all duration-300 ease-out cursor-pointer flex items-center justify-center bg-gradient-to-r from-blue-500 to-indigo-600 border-transparent`, children: _jsx("svg", { className: `w-2 h-2 text-white transition-all duration-200 opacity-100 scale-100`, viewBox: "0 0 12 12", fill: "currentColor", children: _jsx("path", { d: "M10.28 2.28L3.989 8.575 1.695 6.28A1 1 0 00.28 7.695l3 3a1 1 0 001.414 0l7-7A1 1 0 0010.28 2.28z" }) }) }), _jsx("span", { className: "text-sm text-foreground group-hover:text-primary transition-colors", children: location })] }, location))) })] }))] }))] }), _jsxs("div", { className: "mb-0 pb-6 pt-6 border-t border-border", children: [_jsxs("button", { onClick: () => setIsCompanySizeOpen(!isCompanySizeOpen), className: "w-full flex items-center justify-between text-left pb-2", children: [_jsx("h3", { className: "text-sm font-medium text-foreground", children: "Aantal Medewerkers" }), _jsxs("div", { className: "flex items-center space-x-2", children: [_jsx("span", { className: "text-xs text-muted-foreground", children: companySizeRange[0] !== 0 || companySizeRange[1] !== 10000 ? '1' : '0' }), isCompanySizeOpen ? (_jsx(ChevronUp, { className: "h-4 w-4 text-muted-foreground" })) : (_jsx(ChevronDown, { className: "h-4 w-4 text-muted-foreground" }))] })] }), isCompanySizeOpen && (_jsxs("div", { className: "mt-3 space-y-4", children: [_jsxs("div", { className: "flex items-center space-x-3", children: [_jsxs("div", { className: "flex-1", children: [_jsx("label", { className: "text-xs text-muted-foreground mb-1 block", children: "Min" }), _jsx("input", { type: "number", min: "0", max: "9999", value: companySizeRange[0], onChange: (e) => handleCompanySizeInputChange('min', parseInt(e.target.value) || 0), className: "w-full px-3 py-2 text-sm border border-border rounded-md bg-background text-foreground focus:ring-2 focus:ring-primary focus:border-primary [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none" })] }), _jsxs("div", { className: "flex-1", children: [_jsx("label", { className: "text-xs text-muted-foreground mb-1 block", children: "Max" }), _jsx("input", { type: "number", min: "1", max: "10000", value: companySizeRange[1], onChange: (e) => handleCompanySizeInputChange('max', parseInt(e.target.value) || 10000), className: "w-full px-3 py-2 text-sm border border-border rounded-md bg-background text-foreground focus:ring-2 focus:ring-primary focus:border-primary [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none" })] })] }), _jsxs("div", { className: "px-2", children: [_jsxs("div", { className: "text-xs text-muted-foreground mb-2 text-center", children: [companySizeRange[0], " - ", companySizeRange[1], " medewerkers"] }), _jsxs("div", { className: "relative", children: [_jsx("input", { type: "range", min: "0", max: "10000", step: "1", value: companySizeRange[0], onChange: (e) => {
                                                            const newMin = parseInt(e.target.value);
                                                            if (newMin <= companySizeRange[1]) {
                                                                handleCompanySizeRangeChange([newMin, companySizeRange[1]]);
                                                            }
                                                        }, className: "absolute w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer slider-thumb", style: {
                                                            background: `linear-gradient(to right, 
                        #e2e8f0 0%, 
                        #e2e8f0 ${(companySizeRange[0] / 10000) * 100}%, 
                        #3b82f6 ${(companySizeRange[0] / 10000) * 100}%, 
                        #3b82f6 ${(companySizeRange[1] / 10000) * 100}%, 
                        #e2e8f0 ${(companySizeRange[1] / 10000) * 100}%, 
                        #e2e8f0 100%)`
                                                        } }), _jsx("input", { type: "range", min: "0", max: "10000", step: "1", value: companySizeRange[1], onChange: (e) => {
                                                            const newMax = parseInt(e.target.value);
                                                            if (newMax >= companySizeRange[0]) {
                                                                handleCompanySizeRangeChange([companySizeRange[0], newMax]);
                                                            }
                                                        }, className: "absolute w-full h-2 bg-transparent rounded-lg appearance-none cursor-pointer slider-thumb" })] })] })] }))] }), hasActiveFilters && (_jsx("div", { className: "pt-6 border-t border-border", children: _jsxs(Button, { onClick: handleClearFilters, variant: "outline", className: "w-full", children: [_jsx(X, { className: "h-4 w-4 mr-2" }), "Alle filters wissen"] }) }))] }), _jsxs("div", { className: "flex-1 flex flex-col overflow-hidden", children: [_jsxs("div", { className: "px-6 py-4 border-b border-border bg-background/95 backdrop-blur-sm", children: [_jsxs("div", { className: "flex items-center justify-between mb-4", children: [_jsx("h1", { className: "text-3xl font-bold text-foreground", children: "Leads Database" }), _jsxs("div", { className: "flex items-center gap-3", children: [_jsxs("div", { className: "relative", children: [_jsx(Search, { className: "absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" }), isSearching && (_jsx("div", { className: "absolute left-10 top-1/2 transform -translate-y-1/2", children: _jsx("div", { className: "w-3 h-3 animate-spin border-2 border-current border-t-transparent rounded-full text-muted-foreground" }) })), _jsx("input", { type: "text", placeholder: "Zoek op naam, bedrijf, functie...", value: searchQuery, onChange: (e) => handleSearchChange(e.target.value), className: "pl-10 pr-10 py-2 w-80 border border-border rounded-lg bg-background text-foreground focus:ring-2 focus:ring-primary focus:border-primary transition-all" }), searchQuery && (_jsx("button", { onClick: () => handleSearchChange(''), className: "absolute right-3 top-1/2 transform -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors", title: "Zoekopdracht wissen", children: _jsx(X, { className: "h-4 w-4" }) }))] }), _jsxs(Button, { size: "sm", className: "bg-black text-white hover:bg-black/90", onClick: () => selectedContactIds.length > 0 ? setHeaderCreditDialogOpen(true) : setDirectConversionOpen(true), disabled: selectedContactIds.length === 0 || isConverting, title: isConverting ? "Bezig met converteren..." :
                                                    selectedContactIds.length === 0 ? "Selecteer eerst contacten om te converteren" :
                                                        `${selectedContactIds.length} contacten geselecteerd`, children: [_jsx(Zap, { className: `h-4 w-4 mr-2 ${isConverting ? 'animate-spin' : ''}` }), isConverting ? 'Converteren...' : `Direct Converteren ${selectedContactIds.length > 0 ? `(${selectedContactIds.length})` : ''}`] }), _jsxs(Button, { size: "sm", onClick: () => setAutomationModalOpen(true), children: [_jsx(Zap, { className: "h-4 w-4 mr-2" }), "Smart Conversie"] })] })] }), _jsx("p", { className: "text-sm text-muted-foreground", children: loading ? (isSearching ? 'Zoeken...' : 'Laden...') : total > 0 ? (searchQuery ?
                                    `${total.toLocaleString()} leads gevonden voor "${searchQuery}"` :
                                    `${total.toLocaleString()} beschikbare leads`) : hasActiveFilters || searchQuery ? (searchQuery ?
                                    `Geen leads gevonden voor "${searchQuery}"` :
                                    'Geen leads gevonden voor de huidige filters') : ('Geen leads beschikbaar') })] }), hasActiveFilters && (_jsx("div", { className: "px-6 py-2 border-b border-border bg-muted/20", children: _jsxs("div", { className: "flex items-center gap-2 flex-wrap", children: [_jsx("span", { className: "text-sm text-muted-foreground", children: "Actieve filters:" }), searchQuery && (_jsxs("span", { className: "inline-flex items-center px-2 py-1 rounded-full text-xs bg-primary text-primary-foreground", children: ["Zoekterm: \"", searchQuery, "\"", _jsx("button", { onClick: () => handleSearchChange(''), className: "ml-1 hover:bg-primary/80 rounded-full p-0.5", children: _jsx(X, { className: "h-3 w-3" }) })] })), verifiedFilter !== undefined && (_jsxs("span", { className: "inline-flex items-center px-2 py-1 rounded-full text-xs bg-primary text-primary-foreground", children: [verifiedFilter ? 'Geverifieerd' : 'Niet geverifieerd', _jsx("button", { onClick: () => {
                                                setVerifiedFilter(undefined);
                                                updateQuery({ ...query, verified: undefined });
                                            }, className: "ml-1 hover:bg-primary/80 rounded-full p-0.5", children: _jsx(X, { className: "h-3 w-3" }) })] })), functionGroupFilter.length > 0 && (_jsx(_Fragment, { children: functionGroupFilter.map((group) => (_jsxs("span", { className: "inline-flex items-center px-2 py-1 rounded-full text-xs bg-primary text-primary-foreground", children: ["Functiegroep: ", group, _jsx("button", { onClick: () => {
                                                    const newSelected = functionGroupFilter.filter(f => f !== group);
                                                    setFunctionGroupFilter(newSelected);
                                                    updateQuery({ ...query, functionGroup: newSelected.length > 0 ? newSelected[0] : undefined });
                                                }, className: "ml-1 hover:bg-primary/80 rounded-full p-0.5", children: _jsx(X, { className: "h-3 w-3" }) })] }, group))) })), _jsx(Button, { onClick: handleClearFilters, variant: "ghost", size: "sm", className: "text-xs", children: "Alle filters wissen" })] }) })), error && (_jsxs("div", { className: "mx-6 mt-4 bg-destructive/10 border border-destructive/20 text-destructive px-4 py-3 rounded flex items-center justify-between", children: [_jsx("span", { children: error }), _jsx(Button, { onClick: clearError, variant: "ghost", size: "sm", children: _jsx(X, { className: "h-4 w-4" }) })] })), loading && leads.length === 0 && (_jsx("div", { className: "flex-1 overflow-auto p-6", children: _jsxs("div", { className: "space-y-4", children: [_jsxs("div", { className: "flex items-center space-x-4 mb-4", children: [_jsx("div", { className: "w-6 h-6 bg-muted animate-pulse rounded" }), _jsx("div", { className: "w-32 h-4 bg-muted animate-pulse rounded" }), _jsx("div", { className: "w-24 h-4 bg-muted animate-pulse rounded" }), _jsx("div", { className: "w-28 h-4 bg-muted animate-pulse rounded" }), _jsx("div", { className: "w-20 h-4 bg-muted animate-pulse rounded" })] }), Array.from({ length: 10 }).map((_, i) => (_jsxs("div", { className: "flex items-center space-x-4 p-4 border-b border-border", children: [_jsx("div", { className: "w-6 h-6 bg-muted animate-pulse rounded" }), _jsx("div", { className: "w-24 h-4 bg-muted animate-pulse rounded" }), _jsx("div", { className: "w-32 h-4 bg-muted animate-pulse rounded" }), _jsx("div", { className: "w-40 h-4 bg-muted animate-pulse rounded" }), _jsx("div", { className: "w-28 h-4 bg-muted animate-pulse rounded" }), _jsx("div", { className: "w-16 h-4 bg-muted animate-pulse rounded" })] }, i)))] }) })), (!loading || leads.length > 0) && (_jsx("div", { className: "flex-1 overflow-auto", children: _jsx(DatabaseTable, { contacts: leads, loading: loading, currentPage: page, totalPages: totalPages, total: total, onPageChange: setPage, onResetFilters: handleClearFilters, hasActiveFilters: hasActiveFilters, totalContacts: totalContacts, selectedIds: selectedContactIds, onToggle: handleToggleContact, onToggleAll: handleToggleAll }) }))] }), _jsx(DirectConversionModal, { open: directConversionOpen, onOpenChange: setDirectConversionOpen }), _jsx(SmartConversionModal, { open: automationModalOpen, onOpenChange: setAutomationModalOpen }), _jsx(CreditConfirmationDialog, { open: headerCreditDialogOpen, onOpenChange: (open) => !isConverting && setHeaderCreditDialogOpen(open), creditType: "lead_conversion", creditAmount: 1, bulkCount: selectedContactIds.length, actionDescription: "Converteer geselecteerde leads naar contacten", onConfirm: handleHeaderConversion, disabled: isConverting }), selectedContactIds.length > 0 && (_jsx(BulkActionsBar, { selectedCount: selectedContactIds.length, selectedContactIds: selectedContactIds, onClearSelection: handleClearSelection, onRefetch: refetch }))] }));
}
