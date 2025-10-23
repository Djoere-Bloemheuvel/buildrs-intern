import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { supabase } from '../../../services/supabase';
import { useAuth } from '../../../contexts/AuthContext';
import { useTenant } from '../../../contexts/TenantContext';
import { useEnterNavigation } from '../../../hooks/useEnterNavigation';
import { smartConversionApi } from '../../automations/services/smartConversionApi';
import { logger } from '@newbuildrs/utils';
import { buildAvailableLeadsListParams } from '../utils/rpc-helpers';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, Button, Input, Label, } from '@newbuildrs/ui';
import { ArrowRight, ArrowLeft, CheckCircle, ChevronDown, Search, Target, Zap, X, Building, MapPin, Users, Check, Briefcase, Map } from 'lucide-react';
// Dutch provinces
const DUTCH_PROVINCES = [
    'Noord-Holland', 'Zuid-Holland', 'Utrecht', 'Noord-Brabant', 'Gelderland',
    'Overijssel', 'Limburg', 'Friesland', 'Groningen', 'Drenthe', 'Flevoland', 'Zeeland'
];
// Luxury Company Size Slider Component
const CompanySizeSlider = ({ min, max, onChange }) => {
    const [isDragging, setIsDragging] = useState(null);
    const sliderRef = useRef(null);
    const formatSize = (size) => {
        if (size >= 1000)
            return `${(size / 1000).toFixed(0)}K+`;
        return size.toString();
    };
    const getSizeLabel = (size) => {
        if (size <= 10)
            return 'Startup';
        if (size <= 50)
            return 'Klein bedrijf';
        if (size <= 250)
            return 'MKB';
        if (size <= 1000)
            return 'Groot bedrijf';
        return 'Enterprise';
    };
    const handleSliderChange = (type, value) => {
        if (type === 'min') {
            onChange(Math.max(0, Math.min(value, max)), max);
        }
        else {
            onChange(min, Math.min(10000, Math.max(0, value)));
        }
    };
    return (_jsxs("div", { className: "space-y-2", children: [_jsxs(Label, { className: "text-base font-medium flex items-center gap-2", children: [_jsx(Users, { className: "w-4 h-4" }), "Bedrijfsomvang (werknemers)"] }), _jsxs("div", { className: "bg-background rounded-lg p-4 hover:bg-muted/50 transition-colors", children: [_jsxs("div", { className: "flex items-center justify-between gap-6", children: [_jsxs("div", { className: "flex-1", children: [_jsx(Label, { htmlFor: "company-min", className: "text-sm text-muted-foreground", children: "Minimum werknemers" }), _jsx(Input, { id: "company-min", type: "number", value: min, onChange: (e) => handleSliderChange('min', Number(e.target.value)), className: "mt-1 h-10 [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none", placeholder: "Leeg laten voor geen minimum", min: "0", max: "10000" })] }), _jsx("div", { className: "flex items-center justify-center px-3", children: _jsx("span", { className: "text-muted-foreground", children: "\u2014" }) }), _jsxs("div", { className: "flex-1", children: [_jsx(Label, { htmlFor: "company-max", className: "text-sm text-muted-foreground", children: "Maximum werknemers" }), _jsx(Input, { id: "company-max", type: "number", value: max >= 10000 ? '' : max, onChange: (e) => handleSliderChange('max', Number(e.target.value) || 10000), className: "mt-1 h-10 [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none", placeholder: "Leeg laten voor geen maximum", min: "0", max: "10000" })] })] }), _jsxs("div", { className: "mt-3 flex items-center gap-2 text-xs text-muted-foreground", children: [_jsx(Users, { className: "w-3 h-3" }), _jsx("span", { children: "Selecteer bedrijven binnen dit werknemersbereik" })] })] })] }));
};
// Modern MultiSelect Dropdown Component
const MultiSelectDropdown = ({ label, placeholder, icon: Icon, options, selectedValues, onSelectionChange, loading = false, searchable = true }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const dropdownRef = useRef(null);
    const filteredOptions = searchable
        ? options.filter(option => option.toLowerCase().includes(searchTerm.toLowerCase()))
        : options;
    const handleToggleOption = (option) => {
        const currentValues = selectedValues || [];
        const newSelection = currentValues.includes(option)
            ? currentValues.filter(v => v !== option)
            : [...currentValues, option];
        onSelectionChange(newSelection);
    };
    const removeSelection = (option) => {
        const currentValues = selectedValues || [];
        onSelectionChange(currentValues.filter(v => v !== option));
    };
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsOpen(false);
                setSearchTerm('');
            }
        };
        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [isOpen]);
    return (_jsxs("div", { className: "space-y-2", children: [_jsxs(Label, { className: "text-base font-medium flex items-center gap-2", children: [_jsx(Icon, { className: "w-4 h-4" }), label] }), (selectedValues || []).length > 0 && (_jsx("div", { className: "flex flex-wrap gap-2 p-3 bg-muted/30 rounded-lg border", children: (selectedValues || []).map(value => (_jsxs("div", { className: "flex items-center gap-1 bg-primary/10 hover:bg-primary/20 text-primary px-3 py-1 rounded-full text-sm font-medium transition-colors", children: [_jsx("span", { children: value }), _jsx("button", { onClick: () => removeSelection(value), className: "hover:bg-primary/30 rounded-full p-0.5 transition-colors", children: _jsx(X, { className: "w-3 h-3" }) })] }, value))) })), _jsxs("div", { className: "relative", ref: dropdownRef, children: [_jsxs("button", { type: "button", onClick: () => setIsOpen(!isOpen), className: "w-full flex items-center justify-between p-4 bg-background border border-border hover:border-primary/50 rounded-lg transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-primary/20", children: [_jsxs("div", { className: "flex items-center gap-3", children: [_jsx(Icon, { className: "w-5 h-5 text-muted-foreground" }), _jsx("span", { className: (selectedValues || []).length > 0 ? 'text-foreground' : 'text-muted-foreground', children: (selectedValues || []).length > 0
                                            ? `${(selectedValues || []).length} ${(selectedValues || []).length === 1 ? 'optie' : 'opties'} geselecteerd`
                                            : placeholder })] }), _jsx(ChevronDown, { className: `w-4 h-4 text-muted-foreground transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}` })] }), isOpen && (_jsxs("div", { className: "absolute top-full left-0 right-0 z-50 mt-2 bg-background border border-border rounded-lg shadow-xl max-h-80 overflow-hidden", children: [searchable && (_jsx("div", { className: "p-3 border-b border-border", children: _jsxs("div", { className: "relative", children: [_jsx(Search, { className: "absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" }), _jsx("input", { type: "text", placeholder: `Zoek ${label.toLowerCase()}...`, value: searchTerm, onChange: (e) => setSearchTerm(e.target.value), className: "w-full pl-10 pr-4 py-2 bg-background border border-border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary/20", autoFocus: true })] }) })), _jsx("div", { className: "max-h-60 overflow-y-auto", children: loading ? (_jsxs("div", { className: "flex items-center justify-center py-8", children: [_jsx("div", { className: "w-5 h-5 animate-spin border-2 border-current border-t-transparent rounded-full" }), _jsx("span", { className: "ml-2 text-sm text-muted-foreground", children: "Laden..." })] })) : filteredOptions.length === 0 ? (_jsx("div", { className: "flex items-center justify-center py-8 text-sm text-muted-foreground", children: searchTerm ? `Geen resultaten voor "${searchTerm}"` : 'Geen opties beschikbaar' })) : (_jsx("div", { className: "p-2", children: filteredOptions.map(option => {
                                        const isSelected = (selectedValues || []).includes(option);
                                        return (_jsxs("button", { type: "button", onClick: () => handleToggleOption(option), className: `w-full flex items-center gap-3 p-3 rounded-md text-left text-sm transition-colors ${isSelected
                                                ? 'bg-primary/10 text-primary'
                                                : 'hover:bg-muted/50 text-foreground'}`, children: [_jsx("div", { className: `w-5 h-5 rounded border-2 flex items-center justify-center transition-colors ${isSelected
                                                        ? 'bg-primary border-primary'
                                                        : 'border-border'}`, children: isSelected && _jsx(Check, { className: "w-3 h-3 text-white" }) }), _jsx("span", { className: "flex-1", children: option }), isSelected && _jsx("div", { className: "w-2 h-2 bg-primary rounded-full" })] }, option));
                                    }) })) })] }))] })] }));
};
// Step indicator component (same as deal modal)
const StepIndicator = ({ step, label, completed, active }) => (_jsxs("div", { className: "flex items-center", children: [_jsx("div", { className: `flex items-center justify-center w-8 h-8 rounded-full text-sm font-medium ${completed ? 'bg-primary text-primary-foreground' :
                active ? 'bg-primary/20 text-primary border-2 border-primary' :
                    'bg-muted text-muted-foreground'}`, children: completed ? _jsx(CheckCircle, { className: "w-4 h-4" }) : step }), _jsx("span", { className: `ml-2 text-sm font-medium ${active ? 'text-foreground' : 'text-muted-foreground'}`, children: label })] }));
export function SmartConversionModal({ open, onOpenChange, selectedContactIds }) {
    const { session } = useAuth();
    const { activeClientId } = useTenant();
    const [currentStep, setCurrentStep] = useState(1);
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        name: '',
        dailyLimit: 0,
        scheduleTime: '09:00',
        selectedFunctionGroups: [],
        selectedIndustries: [],
        selectedSubIndustries: [],
        selectedLocations: [],
        selectedProvinces: [],
        selectedMarketSegments: [],
        selectedBusinessModels: [],
        companySize: { min: 0, max: 10000 }
    });
    // Dynamic filter options from API
    const [availableFunctionGroups, setAvailableFunctionGroups] = useState([]);
    const [availableIndustries, setAvailableIndustries] = useState([]);
    const [availableLocations, setAvailableLocations] = useState([]);
    const [availableSubIndustries, setAvailableSubIndustries] = useState([]);
    const [availableProvinces, setAvailableProvinces] = useState([]);
    const [availableMarketSegments, setAvailableMarketSegments] = useState([]);
    const [availableBusinessModels, setAvailableBusinessModels] = useState([]);
    // Smart conversion management
    const [creatingAutomation, setCreatingAutomation] = useState(false);
    // Use ref to prevent concurrent fetch calls
    const fetchingRef = useRef(false);
    // Reset form when modal opens
    useEffect(() => {
        if (open) {
            setCurrentStep(1);
            setFormData({
                name: '',
                dailyLimit: 0,
                scheduleTime: '09:00',
                selectedFunctionGroups: [],
                selectedIndustries: [],
                selectedSubIndustries: [],
                selectedLocations: [],
                selectedProvinces: [],
                selectedMarketSegments: [],
                selectedBusinessModels: [],
                companySize: { min: 0, max: 10000 }
            });
            // Reset lead state
            setLeadCount(0);
            setMatchingLeads([]);
            setLeadsError(null);
            loadFilterOptions();
        }
    }, [open, session]);
    const loadFilterOptions = async () => {
        try {
            // Use same RPC functions as database page for consistency
            const results = await Promise.allSettled([
                supabase.rpc('get_available_function_groups'),
                supabase.rpc('get_available_industries'),
                supabase.rpc('get_available_sub_industries'),
                supabase.rpc('get_available_locations'),
                supabase.rpc('get_available_market_segments'),
                supabase.rpc('get_available_business_models'),
            ]);
            // Process results individually
            const [fgRes, indRes, subIndRes, locRes, msRes, bmRes] = results;
            // Function Groups
            if (fgRes.status === 'fulfilled' && !fgRes.value.error) {
                const functionGroups = fgRes.value.data?.map(item => item.function_group) || [];
                setAvailableFunctionGroups(functionGroups);
            }
            // Industries 
            if (indRes.status === 'fulfilled' && !indRes.value.error) {
                const industries = indRes.value.data?.map(item => item.industry) || [];
                setAvailableIndustries(industries);
            }
            // Sub-Industries (will be filtered dynamically when industries are selected)
            if (subIndRes.status === 'fulfilled' && !subIndRes.value.error) {
                const subIndustries = subIndRes.value.data?.map(item => item.sub_industry) || [];
                setAvailableSubIndustries(subIndustries);
            }
            // Locations
            if (locRes.status === 'fulfilled' && !locRes.value.error) {
                const locations = locRes.value.data?.map(item => item.location) || [];
                setAvailableLocations(locations);
            }
            // Market Segments
            if (msRes.status === 'fulfilled' && !msRes.value.error) {
                const marketSegments = msRes.value.data?.map(item => item.market_segment) || [];
                setAvailableMarketSegments(marketSegments);
            }
            // Business Models
            if (bmRes.status === 'fulfilled' && !bmRes.value.error) {
                const businessModels = bmRes.value.data?.map(item => item.business_model) || [];
                setAvailableBusinessModels(businessModels);
            }
            setAvailableProvinces(DUTCH_PROVINCES);
        }
        catch (error) {
            logger.error('Error loading filter options:', error);
        }
    };
    // Memoized update function
    const updateField = useCallback((field, value) => {
        setFormData(prev => ({ ...prev, [field]: value }));
    }, []);
    // Load sub-industries based on selected industries - using available_leads approach like database page
    const updateAvailableSubIndustries = useCallback(async () => {
        if (!formData.selectedIndustries.length) {
            setAvailableSubIndustries([]);
            return;
        }
        try {
            // Query available_leads view for sub-industries matching selected industries (same as database page)
            const { data, error } = await supabase
                .from('available_leads')
                .select('sub_industry')
                .in('industry', formData.selectedIndustries)
                .not('sub_industry', 'is', null)
                .neq('sub_industry', '')
                .order('sub_industry');
            if (!error && data) {
                // Get unique sub-industries
                const uniqueSubIndustries = [...new Set(data.map(item => item.sub_industry).filter(Boolean))];
                setAvailableSubIndustries(uniqueSubIndustries);
                // Clear selected sub-industries that are no longer available
                updateField('selectedSubIndustries', formData.selectedSubIndustries.filter(subIndustry => uniqueSubIndustries.includes(subIndustry)));
            }
            else {
                setAvailableSubIndustries([]);
            }
        }
        catch (err) {
            logger.error('Error fetching sub-industries:', err);
            setAvailableSubIndustries([]);
        }
    }, [formData.selectedIndustries, formData.selectedSubIndustries, updateField]);
    // Auto-load sub-industries when selected industries change
    useEffect(() => {
        updateAvailableSubIndustries();
    }, [updateAvailableSubIndustries]);
    // Lead fetching state - proper state management
    const [matchingLeads, setMatchingLeads] = useState([]);
    const [leadCount, setLeadCount] = useState(0);
    const [loadingLeads, setLoadingLeads] = useState(false);
    const [leadsError, setLeadsError] = useState(null);
    // Navigation functions
    const nextStep = useCallback(() => {
        if (currentStep < 3) {
            setCurrentStep(prev => prev + 1);
        }
    }, [currentStep]);
    const prevStep = useCallback(() => {
        if (currentStep > 1) {
            setCurrentStep(prev => prev - 1);
        }
    }, [currentStep]);
    // Lead fetching - using TenantContext activeClientId
    const fetchLeads = useCallback(async () => {
        if (!activeClientId || fetchingRef.current) {
            if (!activeClientId) {
                logger.debug('❌ No activeClientId available:', { activeClientId, hasSession: !!session });
                setLeadsError(`Geen client verbinding (clientId: ${activeClientId ? 'heeft waarde' : 'leeg'})`);
            }
            return;
        }
        fetchingRef.current = true;
        // Check if any filters are selected
        const hasFilters = (formData.selectedFunctionGroups?.length || 0) > 0 ||
            (formData.selectedIndustries?.length || 0) > 0 ||
            (formData.selectedLocations?.length || 0) > 0 ||
            (formData.selectedSubIndustries?.length || 0) > 0 ||
            (formData.selectedProvinces?.length || 0) > 0 ||
            (formData.selectedMarketSegments?.length || 0) > 0 ||
            (formData.selectedBusinessModels?.length || 0) > 0;
        if (!hasFilters) {
            setLeadsError('Selecteer minimaal één filter om leads te zoeken');
            fetchingRef.current = false;
            return;
        }
        setLoadingLeads(true);
        setLeadsError(null);
        try {
            // Convert formData to DatabaseFilters format for consistency
            const filters = {
                functionGroup: formData.selectedFunctionGroups?.length ? formData.selectedFunctionGroups : undefined,
                industry: formData.selectedIndustries?.length ? formData.selectedIndustries : undefined,
                subIndustry: formData.selectedSubIndustries?.length ? formData.selectedSubIndustries : undefined,
                location: formData.selectedLocations?.length ? formData.selectedLocations : undefined,
                marketSegment: formData.selectedMarketSegments?.length ? formData.selectedMarketSegments : undefined,
                businessModel: formData.selectedBusinessModels?.length ? formData.selectedBusinessModels : undefined,
                companySize: {
                    min: formData.companySize.min,
                    max: formData.companySize.max
                }
            };
            // Use single RPC for both data and count
            const rpcParams = buildAvailableLeadsListParams(filters, activeClientId, null, 1, 100); // Use 100 for preview
            // Single call gets both data and total_count
            const { data: leadsResult, error: leadsError } = await supabase.rpc('available_leads_list', rpcParams);
            if (leadsError)
                throw leadsError;
            const previewLeads = leadsResult || [];
            const totalCount = previewLeads.length > 0 ? previewLeads[0].total_count : 0;
            // RPC now handles priority sorting correctly, no client-side sorting needed
            setMatchingLeads(previewLeads);
            setLeadCount(totalCount);
        }
        catch (error) {
            logger.error('Error searching leads:', error);
            setLeadsError('Ophalen mislukt, probeer opnieuw');
        }
        finally {
            setLoadingLeads(false);
            fetchingRef.current = false;
        }
    }, [
        activeClientId,
        formData.selectedFunctionGroups,
        formData.selectedIndustries,
        formData.selectedSubIndustries,
        formData.selectedLocations,
        formData.selectedProvinces,
        formData.selectedMarketSegments,
        formData.selectedBusinessModels,
        formData.companySize.min,
        formData.companySize.max
    ]);
    // Auto-fetch leads when entering step 3 with active filters
    useEffect(() => {
        if (currentStep === 3 && activeClientId) {
            const hasActiveFilters = (formData.selectedFunctionGroups?.length || 0) > 0 ||
                (formData.selectedIndustries?.length || 0) > 0 ||
                (formData.selectedSubIndustries?.length || 0) > 0 ||
                (formData.selectedLocations?.length || 0) > 0 ||
                (formData.selectedProvinces?.length || 0) > 0 ||
                (formData.selectedMarketSegments?.length || 0) > 0 ||
                (formData.selectedBusinessModels?.length || 0) > 0;
            if (hasActiveFilters) {
                fetchLeads();
            }
            else {
                // Reset if no filters
                setLeadCount(0);
                setMatchingLeads([]);
                setLeadsError(null);
            }
        }
    }, [
        currentStep,
        activeClientId,
        formData.selectedFunctionGroups?.length,
        formData.selectedIndustries?.length,
        formData.selectedSubIndustries?.length,
        formData.selectedLocations?.length,
        formData.selectedProvinces?.length,
        formData.selectedMarketSegments?.length,
        formData.selectedBusinessModels?.length
    ]);
    // Validation
    const canProceedToNext = useMemo(() => {
        switch (currentStep) {
            case 1:
                return formData.name.trim();
            case 2:
                return (formData.selectedFunctionGroups?.length || 0) > 0 ||
                    (formData.selectedIndustries?.length || 0) > 0 ||
                    (formData.selectedLocations?.length || 0) > 0 ||
                    (formData.selectedProvinces?.length || 0) > 0 ||
                    (formData.selectedMarketSegments?.length || 0) > 0 ||
                    (formData.selectedBusinessModels?.length || 0) > 0;
            case 3:
                return true; // Preview step
            default:
                return false;
        }
    }, [currentStep, formData]);
    const handleSubmit = useCallback(async () => {
        // If we have selected contacts, convert them directly via webhook
        if (selectedContactIds && selectedContactIds.length > 0) {
            setCreatingAutomation(true);
            try {
                // Get the selected contacts from the database
                const { data: selectedLeads, error } = await supabase
                    .from('available_leads')
                    .select('*')
                    .in('lead_id', selectedContactIds);
                if (error)
                    throw error;
                if (!selectedLeads || selectedLeads.length === 0) {
                    throw new Error('Geen leads gevonden');
                }
                // Send each lead to n8n webhook
                for (const lead of selectedLeads) {
                    const webhookData = {
                        lead_id: lead.lead_id,
                        company_id: lead.company_id,
                        client_id: activeClientId,
                        first_name: lead.first_name,
                        last_name: lead.last_name,
                        email: lead.email,
                        company_name: lead.company_name,
                        job_title: lead.job_title
                    };
                    try {
                        const response = await fetch('https://buildrs.app.n8n.cloud/webhook/68cf2609-ce1f-4812-9879-d0287c5d43c1', {
                            method: 'POST',
                            headers: {
                                'Content-Type': 'application/json',
                            },
                            body: JSON.stringify(webhookData)
                        });
                        if (!response.ok) {
                            throw new Error(`Webhook failed for ${lead.first_name} ${lead.last_name}`);
                        }
                    }
                    catch (webhookError) {
                        logger.error('Webhook error for lead:', lead, webhookError);
                        // Continue with other leads even if one fails
                    }
                }
                // Show success toast
                const toast = document.createElement('div');
                toast.textContent = `${selectedLeads.length} leads naar automatisering gestuurd`;
                toast.className = 'fixed top-4 right-4 bg-black text-white px-4 py-2 rounded-md shadow-lg z-50 text-sm font-medium';
                document.body.appendChild(toast);
                setTimeout(() => {
                    if (document.body.contains(toast)) {
                        document.body.removeChild(toast);
                    }
                }, 3000);
                onOpenChange(false);
            }
            catch (error) {
                logger.error('Error converting selected leads:', error);
                // Show error toast
                const errorToast = document.createElement('div');
                errorToast.textContent = 'Fout bij converteren van leads';
                errorToast.className = 'fixed top-4 right-4 bg-red-900 text-white px-4 py-2 rounded-md shadow-lg z-50 text-sm font-medium';
                document.body.appendChild(errorToast);
                setTimeout(() => {
                    if (document.body.contains(errorToast)) {
                        document.body.removeChild(errorToast);
                    }
                }, 3000);
            }
            finally {
                setCreatingAutomation(false);
            }
            return;
        }
        // Smart Conversion activation - simplified approach
        if (!canProceedToNext)
            return;
        setCreatingAutomation(true);
        try {
            // Convert formData to SmartConversionFilters
            const filters = {
                functionGroup: formData.selectedFunctionGroups?.length ? formData.selectedFunctionGroups : undefined,
                industry: formData.selectedIndustries?.length ? formData.selectedIndustries : undefined,
                subIndustry: formData.selectedSubIndustries?.length ? formData.selectedSubIndustries : undefined,
                location: formData.selectedLocations?.length ? formData.selectedLocations : undefined,
                marketSegment: formData.selectedMarketSegments?.length ? formData.selectedMarketSegments : undefined,
                businessModel: formData.selectedBusinessModels?.length ? formData.selectedBusinessModels : undefined,
                companySize: formData.companySize
            };
            // Save Smart Conversion configuration
            await smartConversionApi.upsertConfig({
                isEnabled: true,
                dailyLeadQuota: formData.dailyLimit,
                filters
            });
            // Show success toast
            const toast = document.createElement('div');
            toast.textContent = 'Smart Conversie geactiveerd';
            toast.className = 'fixed top-4 right-4 bg-black text-white px-4 py-2 rounded-md shadow-lg z-50 text-sm font-medium';
            document.body.appendChild(toast);
            setTimeout(() => {
                if (document.body.contains(toast)) {
                    document.body.removeChild(toast);
                }
            }, 3000);
            onOpenChange(false);
        }
        catch (error) {
            logger.error('Error activating Smart Conversion:', error);
            // Show error toast
            const errorToast = document.createElement('div');
            errorToast.textContent = 'Fout bij activeren Smart Conversie';
            errorToast.className = 'fixed top-4 right-4 bg-red-900 text-white px-4 py-2 rounded-md shadow-lg z-50 text-sm font-medium';
            document.body.appendChild(errorToast);
            setTimeout(() => {
                if (document.body.contains(errorToast)) {
                    document.body.removeChild(errorToast);
                }
            }, 3000);
        }
        finally {
            setCreatingAutomation(false);
        }
    }, [canProceedToNext, selectedContactIds, activeClientId, onOpenChange, formData]);
    const handleClose = () => {
        if (!loading && !creatingAutomation) {
            onOpenChange(false);
        }
    };
    const canProceedStep1 = formData.name.trim();
    const canProceedStep2 = (formData.selectedFunctionGroups?.length || 0) > 0 ||
        (formData.selectedIndustries?.length || 0) > 0 ||
        (formData.selectedLocations?.length || 0) > 0 ||
        (formData.selectedProvinces?.length || 0) > 0 ||
        (formData.selectedMarketSegments?.length || 0) > 0 ||
        (formData.selectedBusinessModels?.length || 0) > 0;
    const isFormValid = canProceedStep1 && canProceedStep2 && leadCount > 0;
    // Add Enter key navigation support
    useEnterNavigation({
        currentStep,
        totalSteps: 3,
        onNext: nextStep,
        onSubmit: handleSubmit,
        canProceed: canProceedToNext,
        isLoading: loading || creatingAutomation,
        isOpen: open
    });
    return (_jsx(_Fragment, { children: _jsx(Dialog, { open: open, onOpenChange: handleClose, children: _jsxs(DialogContent, { className: "w-[1000px] max-w-[95vw] max-h-[90vh] overflow-hidden flex flex-col", children: [_jsxs(DialogHeader, { className: "pb-0", children: [_jsxs("div", { className: "flex items-center gap-3 mb-6", children: [_jsx("div", { className: "w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center", children: _jsx(Zap, { className: "w-5 h-5 text-primary" }) }), _jsxs("div", { children: [_jsx(DialogTitle, { className: "text-2xl font-semibold text-foreground", children: "Smart Conversie" }), _jsx(DialogDescription, { className: "text-sm text-muted-foreground", children: "Intelligente lead automatisering" })] })] }), _jsxs("div", { className: "flex items-center justify-between border-b border-border pb-6", children: [_jsx(StepIndicator, { step: 1, label: "Setup", completed: currentStep > 1, active: currentStep === 1 }), _jsx("div", { className: "flex-1 h-px bg-border mx-4" }), _jsx(StepIndicator, { step: 2, label: "Filters", completed: currentStep > 2, active: currentStep === 2 }), _jsx("div", { className: "flex-1 h-px bg-border mx-4" }), _jsx(StepIndicator, { step: 3, label: "Preview", completed: false, active: currentStep === 3 })] })] }), _jsxs("div", { className: "flex-1 overflow-auto p-1", children: [currentStep === 1 && (_jsxs("div", { className: "space-y-8 py-6", children: [_jsxs("div", { className: "text-center space-y-2", children: [_jsx("h3", { className: "text-2xl font-semibold", children: "Automatisering instellen" }), _jsx("p", { className: "text-muted-foreground", children: "Configureer je automatische lead conversie" })] }), _jsxs("div", { className: "max-w-md mx-auto space-y-6", children: [_jsxs("div", { className: "space-y-2", children: [_jsx(Label, { htmlFor: "name", className: "text-base font-medium", children: "Automatisering Naam *" }), _jsx(Input, { id: "name", placeholder: "bijv. Tech Contacten - Daily", value: formData.name, onChange: (e) => updateField('name', e.target.value), className: "h-12 text-lg", disabled: loading })] }), _jsxs("div", { className: "space-y-3", children: [_jsxs(Label, { htmlFor: "dailyLimit", className: "text-base font-medium flex items-center gap-2", children: [_jsx(Target, { className: "w-4 h-4 text-primary" }), "Leads per dag"] }), _jsxs("div", { className: "relative", children: [_jsx(Input, { id: "dailyLimit", type: "number", min: "0", max: "100", value: formData.dailyLimit || '', onChange: (e) => updateField('dailyLimit', e.target.value ? Number(e.target.value) : 0), placeholder: "0", className: "h-12 text-lg font-medium text-center bg-gradient-to-r from-background via-background to-primary/5 border-2 border-primary/20 focus:border-primary/50 focus:bg-primary/5 transition-all shadow-sm [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none [-moz-appearance:textfield]", disabled: loading }), _jsx("div", { className: "absolute right-3 top-1/2 transform -translate-y-1/2 text-sm text-muted-foreground font-medium", children: "leads" })] })] })] })] })), currentStep === 2 && (_jsxs("div", { className: "space-y-6 py-4", children: [_jsx("div", { className: "text-center space-y-1", children: _jsx("h3", { className: "text-xl font-semibold", children: "Zoekfilters instellen" }) }), _jsxs("div", { className: "max-w-3xl mx-auto space-y-6", children: [_jsx("div", { children: _jsx(MultiSelectDropdown, { label: "Functiegroepen", placeholder: "Selecteer functiegroepen...", icon: Users, options: availableFunctionGroups, selectedValues: formData.selectedFunctionGroups, onSelectionChange: (values) => updateField('selectedFunctionGroups', values), loading: false }) }), _jsxs("div", { className: "grid grid-cols-1 md:grid-cols-2 gap-6", children: [_jsx(MultiSelectDropdown, { label: "Industrie", placeholder: "Selecteer industrie\u00EBn...", icon: Building, options: availableIndustries, selectedValues: formData.selectedIndustries, onSelectionChange: (values) => updateField('selectedIndustries', values), loading: false }), _jsx(MultiSelectDropdown, { label: "Sub-Industrie", placeholder: !formData.selectedIndustries?.length ? "Selecteer eerst een industrie" : "Selecteer sub-industrieën...", icon: Briefcase, options: availableSubIndustries, selectedValues: formData.selectedSubIndustries, onSelectionChange: (values) => updateField('selectedSubIndustries', values), loading: false })] }), _jsxs("div", { className: "grid grid-cols-1 md:grid-cols-2 gap-6", children: [_jsx(MultiSelectDropdown, { label: "Locatie", placeholder: "Selecteer locaties...", icon: MapPin, options: availableLocations, selectedValues: formData.selectedLocations, onSelectionChange: (values) => updateField('selectedLocations', values), loading: false }), _jsx(MultiSelectDropdown, { label: "Provincie", placeholder: "Selecteer provincies...", icon: Map, options: availableProvinces, selectedValues: formData.selectedProvinces, onSelectionChange: (values) => updateField('selectedProvinces', values), loading: false })] }), _jsxs("div", { className: "grid grid-cols-1 md:grid-cols-2 gap-6", children: [_jsx(MultiSelectDropdown, { label: "Markt Segment", placeholder: "Selecteer marktsegmenten...", icon: Target, options: availableMarketSegments, selectedValues: formData.selectedMarketSegments, onSelectionChange: (values) => updateField('selectedMarketSegments', values), loading: false }), _jsx(MultiSelectDropdown, { label: "Business Model", placeholder: "Selecteer business modellen...", icon: Briefcase, options: availableBusinessModels, selectedValues: formData.selectedBusinessModels, onSelectionChange: (values) => updateField('selectedBusinessModels', values), loading: false })] }), _jsx(CompanySizeSlider, { min: formData.companySize.min, max: formData.companySize.max, onChange: (min, max) => updateField('companySize', { min, max }) })] })] })), currentStep === 3 && (_jsxs("div", { className: "space-y-8 py-6", children: [_jsxs("div", { className: "text-center space-y-2", children: [_jsx("h3", { className: "text-2xl font-semibold", children: "Voorvertoning configuratie" }), _jsx("p", { className: "text-muted-foreground", children: "Bekijk je automatisering configuratie en geschatte resultaten" })] }), _jsxs("div", { className: "max-w-2xl mx-auto space-y-6", children: [_jsxs("div", { className: "bg-muted/50 rounded-lg p-6 space-y-4", children: [_jsx("h4", { className: "font-semibold text-lg", children: "Configuratie overzicht" }), _jsxs("div", { className: "grid grid-cols-2 gap-4", children: [_jsxs("div", { children: [_jsx("span", { className: "text-sm font-medium text-muted-foreground", children: "Naam:" }), _jsx("p", { className: "font-medium", children: formData.name || 'Niet ingesteld' })] }), _jsxs("div", { children: [_jsx("span", { className: "text-sm font-medium text-muted-foreground", children: "Dagelijkse limiet:" }), _jsxs("p", { className: "font-medium", children: [formData.dailyLimit, " contacten per dag"] })] }), _jsxs("div", { children: [_jsx("span", { className: "text-sm font-medium text-muted-foreground", children: "Status:" }), _jsx("p", { className: "font-medium text-green-600", children: "Actief na aanmaken" })] })] })] }), _jsxs("div", { className: "bg-muted/50 rounded-lg p-6 space-y-4", children: [_jsx("h4", { className: "font-semibold text-lg", children: "Filter instellingen" }), _jsxs("div", { className: "space-y-3", children: [(formData.selectedFunctionGroups?.length || 0) > 0 && (_jsxs("div", { children: [_jsx("span", { className: "text-sm font-medium text-muted-foreground", children: "Functiegroepen:" }), _jsx("div", { className: "flex flex-wrap gap-1 mt-1", children: (formData.selectedFunctionGroups || []).map(group => (_jsx("span", { className: "bg-primary/10 text-primary px-2 py-1 rounded text-xs", children: group }, group))) })] })), (formData.selectedIndustries?.length || 0) > 0 && (_jsxs("div", { children: [_jsx("span", { className: "text-sm font-medium text-muted-foreground", children: "Industrie\u00EBn:" }), _jsx("div", { className: "flex flex-wrap gap-1 mt-1", children: (formData.selectedIndustries || []).map(industry => (_jsx("span", { className: "bg-primary/10 text-primary px-2 py-1 rounded text-xs", children: industry }, industry))) })] })), (formData.selectedSubIndustries?.length || 0) > 0 && (_jsxs("div", { children: [_jsx("span", { className: "text-sm font-medium text-muted-foreground", children: "Sub-Industrie\u00EBn:" }), _jsx("div", { className: "flex flex-wrap gap-1 mt-1", children: (formData.selectedSubIndustries || []).map(subIndustry => (_jsx("span", { className: "bg-primary/10 text-primary px-2 py-1 rounded text-xs", children: subIndustry }, subIndustry))) })] })), (formData.selectedLocations?.length || 0) > 0 && (_jsxs("div", { children: [_jsx("span", { className: "text-sm font-medium text-muted-foreground", children: "Steden:" }), _jsx("div", { className: "flex flex-wrap gap-1 mt-1", children: (formData.selectedLocations || []).map(location => (_jsx("span", { className: "bg-primary/10 text-primary px-2 py-1 rounded text-xs", children: location }, location))) })] })), (formData.selectedProvinces?.length || 0) > 0 && (_jsxs("div", { children: [_jsx("span", { className: "text-sm font-medium text-muted-foreground", children: "Provincies:" }), _jsx("div", { className: "flex flex-wrap gap-1 mt-1", children: (formData.selectedProvinces || []).map(province => (_jsx("span", { className: "bg-primary/10 text-primary px-2 py-1 rounded text-xs", children: province }, province))) })] })), (formData.selectedMarketSegments?.length || 0) > 0 && (_jsxs("div", { children: [_jsx("span", { className: "text-sm font-medium text-muted-foreground", children: "Marktsegmenten:" }), _jsx("div", { className: "flex flex-wrap gap-1 mt-1", children: (formData.selectedMarketSegments || []).map(segment => (_jsx("span", { className: "bg-primary/10 text-primary px-2 py-1 rounded text-xs", children: segment }, segment))) })] })), (formData.selectedBusinessModels?.length || 0) > 0 && (_jsxs("div", { children: [_jsx("span", { className: "text-sm font-medium text-muted-foreground", children: "Business Modellen:" }), _jsx("div", { className: "flex flex-wrap gap-1 mt-1", children: (formData.selectedBusinessModels || []).map(model => (_jsx("span", { className: "bg-primary/10 text-primary px-2 py-1 rounded text-xs", children: model }, model))) })] })), _jsxs("div", { children: [_jsx("span", { className: "text-sm font-medium text-muted-foreground", children: "Bedrijfsomvang:" }), _jsxs("p", { className: "text-sm", children: [formData.companySize.min, " - ", formData.companySize.max, " werknemers"] })] })] })] }), _jsxs("div", { className: "bg-muted/50 rounded-lg p-6 space-y-4", children: [_jsxs("div", { className: "flex items-center justify-between", children: [_jsx("h4", { className: "font-semibold text-lg", children: "Beschikbare leads" }), _jsx(Button, { variant: "outline", size: "sm", onClick: fetchLeads, disabled: loadingLeads || (!(formData.selectedFunctionGroups?.length || 0) && !(formData.selectedIndustries?.length || 0) && !(formData.selectedLocations?.length || 0) && !(formData.selectedSubIndustries?.length || 0) && !(formData.selectedProvinces?.length || 0) && !(formData.selectedMarketSegments?.length || 0) && !(formData.selectedBusinessModels?.length || 0)), children: loadingLeads ? 'Zoeken...' : 'Zoek leads' })] }), leadsError && (_jsx("div", { className: "p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700", children: leadsError })), _jsx("div", { className: "text-center py-4", children: loadingLeads ? (_jsxs("div", { className: "flex items-center justify-center gap-2", children: [_jsx("div", { className: "w-4 h-4 animate-spin border-2 border-current border-t-transparent rounded-full" }), _jsx("span", { className: "text-muted-foreground", children: "Leads ophalen..." })] })) : (_jsxs(_Fragment, { children: [_jsx("div", { className: "text-3xl font-bold text-primary", children: leadCount.toLocaleString() }), _jsx("div", { className: "text-sm text-muted-foreground", children: "leads gevonden met deze filters" }), leadCount > 0 && formData.dailyLimit > 0 && (_jsxs("div", { className: "text-xs text-muted-foreground mt-2", children: ["Ongeveer ", Math.ceil(leadCount / formData.dailyLimit), " dagen aan leads"] })), leadCount === 0 && !loadingLeads && (_jsx("div", { className: "text-sm text-muted-foreground mt-2", children: "Geen leads gevonden. Probeer andere filters." }))] })) })] })] })] }))] }), _jsxs(DialogFooter, { className: "border-t pt-4 flex justify-between", children: [_jsxs("div", { className: "flex gap-2", children: [_jsx(Button, { type: "button", variant: "outline", onClick: handleClose, disabled: loading || creatingAutomation, children: "Sluiten" }), currentStep > 1 && (_jsxs(Button, { type: "button", variant: "outline", onClick: prevStep, disabled: loading || creatingAutomation, className: "gap-2", children: [_jsx(ArrowLeft, { className: "w-4 h-4" }), "Vorige"] }))] }), _jsxs("div", { className: "flex gap-2", children: [currentStep < 3 && (_jsxs(Button, { type: "button", onClick: nextStep, disabled: loading ||
                                            (currentStep === 1 && !canProceedStep1) ||
                                            (currentStep === 2 && !canProceedStep2), className: "gap-2 min-w-[120px]", children: ["Volgende", _jsx(ArrowRight, { className: "w-4 h-4" })] })), currentStep === 3 && (_jsx(Button, { type: "submit", onClick: handleSubmit, disabled: loading || (!isFormValid && !selectedContactIds?.length) || creatingAutomation, className: "min-w-[160px] gap-2 bg-primary hover:bg-primary/90", children: creatingAutomation ? (_jsxs(_Fragment, { children: [_jsx("div", { className: "w-4 h-4 animate-spin border-2 border-current border-t-transparent rounded-full" }), selectedContactIds?.length ? 'Converteren...' : 'Activeren...'] })) : (_jsxs(_Fragment, { children: [_jsx(Zap, { className: "w-4 h-4" }), selectedContactIds?.length
                                                    ? `${selectedContactIds.length} Leads Converteren`
                                                    : 'Smart Conversie Activeren'] })) }))] })] })] }) }) }));
}
