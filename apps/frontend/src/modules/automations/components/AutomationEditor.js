import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, Button, Input, Label, Badge, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, } from '@newbuildrs/ui';
import { ArrowRight, ArrowLeft, Check, Info, Zap, Users, Target, Play } from 'lucide-react';
import { useEnterNavigation } from '../../../hooks/useEnterNavigation';
import { supabase } from '../../../services/supabase';
import { tenantService } from '../../../services/tenant';
import { useAuth } from '../../../contexts/AuthContext';
import { logger } from '@newbuildrs/utils';
// Template definitions
const AUTOMATION_TEMPLATES = [
    {
        id: 'smart_conversion_v1',
        type: 'smart_conversion',
        name: 'Smart Conversion',
        description: 'Automatisch leads converteren naar contacten op basis van filters',
        category: 'Lead Management',
        icon: Target,
        defaultConfig: {
            daily_limit: 10,
            concurrent_runs: 1,
            timeout_minutes: 30,
        }
    },
    {
        id: 'smart_assign_v1',
        type: 'smart_assign',
        name: 'Smart Assignment',
        description: 'Automatisch leads toewijzen aan team members',
        category: 'Sales',
        icon: Users,
        defaultConfig: {
            daily_limit: 25,
            concurrent_runs: 2,
            timeout_minutes: 15,
        }
    },
    {
        id: 'lead_scoring_v1',
        type: 'lead_scoring',
        name: 'Lead Scoring',
        description: 'Automatisch leads scoren op basis van eigenschappen',
        category: 'Lead Management',
        icon: Zap,
        defaultConfig: {
            daily_limit: 50,
            concurrent_runs: 3,
            timeout_minutes: 10,
        }
    }
];
// Step definitions
const STEPS = [
    { id: 1, name: 'Basis', description: 'Naam en type automatisering' },
    { id: 2, name: 'Filters', description: 'Selecteer leads criteria' },
    { id: 3, name: 'Schema', description: 'Wanneer en hoe vaak uitvoeren' },
    { id: 4, name: 'Review', description: 'Controleer en activeer' }
];
export function AutomationEditor({ open, onOpenChange, automationId, onSave }) {
    const { session } = useAuth();
    const [currentStep, setCurrentStep] = useState(1);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [clientId, setClientId] = useState('');
    // Configuration state
    const [config, setConfig] = useState({
        name: '',
        description: '',
        templateId: '',
        templateType: '',
        filter: {
            function_groups: [],
            industries: [],
            locations: [],
            company_size_min: 1,
            company_size_max: 1000,
        },
        schedule: {
            type: 'daily',
            time: '09:00',
        },
        action: {
            daily_limit: 10,
            concurrent_runs: 1,
            timeout_minutes: 30,
        },
    });
    // Filter options (loaded from API)
    const [filterOptions, setFilterOptions] = useState({
        function_groups: [],
        industries: [],
        locations: [],
    });
    // Live lead count
    const [leadCount, setLeadCount] = useState(0);
    const [leadCountLoading, setLeadCountLoading] = useState(false);
    // Load initial data
    useEffect(() => {
        if (open && session) {
            loadInitialData();
        }
    }, [open, session]);
    // Load lead count when filters change
    useEffect(() => {
        if (currentStep === 2 && hasActiveFilters()) {
            loadLeadCount();
        }
    }, [config.filter, currentStep]);
    const loadInitialData = async () => {
        try {
            setLoading(true);
            const activeClientId = await tenantService.getActiveClientId();
            setClientId(activeClientId);
            // Load filter options
            await loadFilterOptions();
            // If editing, load existing automation
            if (automationId) {
                await loadExistingAutomation(automationId);
            }
        }
        catch (error) {
            logger.error('Error loading initial data:', error);
        }
        finally {
            setLoading(false);
        }
    };
    const loadFilterOptions = async () => {
        try {
            const { data } = await supabase
                .from('available_leads')
                .select('function_group, industry, location');
            if (data) {
                const functionGroups = [...new Set(data.map(d => d.function_group).filter(Boolean))];
                const industries = [...new Set(data.map(d => d.industry).filter(Boolean))];
                const locations = [...new Set(data.map(d => d.location).filter(Boolean))];
                setFilterOptions({
                    function_groups: functionGroups.sort(),
                    industries: industries.sort(),
                    locations: locations.sort(),
                });
            }
        }
        catch (error) {
            logger.error('Error loading filter options:', error);
        }
    };
    const loadExistingAutomation = async (id) => {
        try {
            const { data, error } = await supabase
                .from('automations')
                .select(`
          name,
          description,
          template_id,
          filter,
          schedule_cron,
          action_config,
          automation_templates (
            id,
            type,
            display_name
          )
        `)
                .eq('id', id)
                .single();
            if (error)
                throw error;
            // Convert database format to editor format
            setConfig({
                name: data.name,
                description: data.description || '',
                templateId: data.template_id,
                templateType: data.automation_templates?.type || '',
                filter: data.filter || config.filter,
                schedule: {
                    type: 'daily', // Parse from cron
                    time: '09:00', // Parse from cron
                    cron: data.schedule_cron,
                },
                action: {
                    daily_limit: data.action_config?.daily_limit || 10,
                    concurrent_runs: data.action_config?.concurrent_runs || 1,
                    timeout_minutes: data.action_config?.timeout_minutes || 30,
                },
            });
        }
        catch (error) {
            logger.error('Error loading automation:', error);
        }
    };
    const loadLeadCount = async () => {
        try {
            setLeadCountLoading(true);
            // Build query conditions
            const conditions = {};
            if (config.filter.function_groups.length > 0) {
                conditions.function_group = { in: config.filter.function_groups };
            }
            if (config.filter.industries.length > 0) {
                conditions.industry = { in: config.filter.industries };
            }
            if (config.filter.locations.length > 0) {
                conditions.location = { in: config.filter.locations };
            }
            if (config.filter.company_size_min) {
                conditions.company_size = { gte: config.filter.company_size_min };
            }
            if (config.filter.company_size_max) {
                conditions.company_size = { lte: config.filter.company_size_max };
            }
            let query = supabase
                .from('available_leads')
                .select('id', { count: 'exact', head: true });
            // Apply filters
            Object.entries(conditions).forEach(([field, condition]) => {
                if (typeof condition === 'object' && 'in' in condition) {
                    query = query.in(field, condition.in);
                }
                else if (typeof condition === 'object' && 'gte' in condition) {
                    query = query.gte(field, condition.gte);
                }
                else if (typeof condition === 'object' && 'lte' in condition) {
                    query = query.lte(field, condition.lte);
                }
            });
            const { count, error } = await query;
            if (error)
                throw error;
            setLeadCount(count || 0);
        }
        catch (error) {
            logger.error('Error loading lead count:', error);
            setLeadCount(0);
        }
        finally {
            setLeadCountLoading(false);
        }
    };
    const hasActiveFilters = () => {
        return config.filter.function_groups.length > 0 ||
            config.filter.industries.length > 0 ||
            config.filter.locations.length > 0;
    };
    // Step validation
    const canProceed = () => {
        switch (currentStep) {
            case 1:
                return config.name.trim() !== '' && config.templateId !== '';
            case 2:
                return hasActiveFilters();
            case 3:
                return config.schedule.time !== '' && config.action.daily_limit > 0;
            case 4:
                return true;
            default:
                return false;
        }
    };
    // Navigation handlers
    const handleNext = () => {
        if (currentStep < STEPS.length) {
            setCurrentStep(currentStep + 1);
        }
    };
    const handlePrevious = () => {
        if (currentStep > 1) {
            setCurrentStep(currentStep - 1);
        }
    };
    const handleSave = async () => {
        try {
            setSaving(true);
            // Generate cron expression
            let cronExpression = '';
            if (config.schedule.type === 'daily') {
                const [hours, minutes] = config.schedule.time.split(':');
                cronExpression = `${minutes} ${hours} * * *`;
            }
            const finalConfig = {
                ...config,
                schedule: {
                    ...config.schedule,
                    cron: cronExpression,
                }
            };
            await onSave(finalConfig);
            onOpenChange(false);
            // Reset form
            setCurrentStep(1);
            setConfig({
                name: '',
                description: '',
                templateId: '',
                templateType: '',
                filter: {
                    function_groups: [],
                    industries: [],
                    locations: [],
                    company_size_min: 1,
                    company_size_max: 1000,
                },
                schedule: {
                    type: 'daily',
                    time: '09:00',
                },
                action: {
                    daily_limit: 10,
                    concurrent_runs: 1,
                    timeout_minutes: 30,
                },
            });
        }
        catch (error) {
            logger.error('Error saving automation:', error);
        }
        finally {
            setSaving(false);
        }
    };
    // Enable enter navigation
    useEnterNavigation({
        currentStep,
        totalSteps: STEPS.length,
        onNext: handleNext,
        onSubmit: handleSave,
        canProceed: canProceed(),
        isLoading: saving,
        isOpen: open,
    });
    // Template selection handler
    const handleTemplateSelect = (templateId) => {
        const template = AUTOMATION_TEMPLATES.find(t => t.id === templateId);
        if (template) {
            setConfig(prev => ({
                ...prev,
                templateId,
                templateType: template.type,
                action: {
                    ...prev.action,
                    ...template.defaultConfig,
                }
            }));
        }
    };
    const renderStepContent = () => {
        switch (currentStep) {
            case 1:
                return (_jsxs("div", { className: "space-y-6", children: [_jsxs("div", { className: "space-y-4", children: [_jsxs("div", { className: "space-y-2", children: [_jsx(Label, { htmlFor: "automation-name", children: "Automatisering naam *" }), _jsx(Input, { id: "automation-name", placeholder: "Bijv. Dagelijkse lead conversie", value: config.name, onChange: (e) => setConfig(prev => ({ ...prev, name: e.target.value })), className: "w-full" })] }), _jsxs("div", { className: "space-y-2", children: [_jsx(Label, { htmlFor: "automation-description", children: "Beschrijving" }), _jsx(Input, { id: "automation-description", placeholder: "Optionele beschrijving van wat deze automatisering doet", value: config.description, onChange: (e) => setConfig(prev => ({ ...prev, description: e.target.value })), className: "w-full" })] })] }), _jsxs("div", { className: "space-y-3", children: [_jsx(Label, { children: "Kies een template *" }), _jsx("div", { className: "grid gap-3", children: AUTOMATION_TEMPLATES.map((template) => {
                                        const Icon = template.icon;
                                        const isSelected = config.templateId === template.id;
                                        return (_jsx("div", { className: `border rounded-lg p-4 cursor-pointer transition-all hover:border-primary/50 ${isSelected ? 'border-primary bg-primary/5' : 'border-border'}`, onClick: () => handleTemplateSelect(template.id), children: _jsxs("div", { className: "flex items-start gap-3", children: [_jsx("div", { className: `p-2 rounded-md ${isSelected ? 'bg-primary/10' : 'bg-muted'}`, children: _jsx(Icon, { className: `h-5 w-5 ${isSelected ? 'text-primary' : 'text-muted-foreground'}` }) }), _jsxs("div", { className: "flex-1", children: [_jsxs("div", { className: "flex items-center gap-2", children: [_jsx("h3", { className: "font-medium", children: template.name }), _jsx(Badge, { variant: "secondary", className: "text-xs", children: template.category })] }), _jsx("p", { className: "text-sm text-muted-foreground mt-1", children: template.description })] }), isSelected && (_jsx(Check, { className: "h-5 w-5 text-primary" }))] }) }, template.id));
                                    }) })] })] }));
            case 2:
                return (_jsxs("div", { className: "space-y-6", children: [_jsxs("div", { className: "flex items-center justify-between", children: [_jsxs("div", { children: [_jsx("h3", { className: "font-medium", children: "Filter Criteria" }), _jsx("p", { className: "text-sm text-muted-foreground", children: "Selecteer welke leads deze automatisering moet verwerken" })] }), hasActiveFilters() && (_jsxs("div", { className: "text-right", children: [_jsx("div", { className: "text-lg font-semibold text-primary", children: leadCountLoading ? (_jsxs("div", { className: "flex items-center gap-2", children: [_jsx("div", { className: "w-4 h-4 border-2 border-primary/30 border-t-primary rounded-full animate-spin" }), "Laden..."] })) : (`${leadCount.toLocaleString()} leads`) }), _jsx("p", { className: "text-xs text-muted-foreground", children: "beschikbaar" })] }))] }), _jsxs("div", { className: "space-y-4", children: [_jsxs("div", { children: [_jsx(Label, { children: "Functiegroepen" }), _jsx("div", { className: "flex flex-wrap gap-2 mt-2", children: filterOptions.function_groups.slice(0, 6).map((group) => (_jsx(Button, { variant: config.filter.function_groups.includes(group) ? "default" : "outline", size: "sm", onClick: () => {
                                                    const newGroups = config.filter.function_groups.includes(group)
                                                        ? config.filter.function_groups.filter(g => g !== group)
                                                        : [...config.filter.function_groups, group];
                                                    setConfig(prev => ({
                                                        ...prev,
                                                        filter: { ...prev.filter, function_groups: newGroups }
                                                    }));
                                                }, children: group }, group))) })] }), _jsxs("div", { children: [_jsx(Label, { children: "Industrie\u00EBn" }), _jsx("div", { className: "flex flex-wrap gap-2 mt-2", children: filterOptions.industries.slice(0, 6).map((industry) => (_jsx(Button, { variant: config.filter.industries.includes(industry) ? "default" : "outline", size: "sm", onClick: () => {
                                                    const newIndustries = config.filter.industries.includes(industry)
                                                        ? config.filter.industries.filter(i => i !== industry)
                                                        : [...config.filter.industries, industry];
                                                    setConfig(prev => ({
                                                        ...prev,
                                                        filter: { ...prev.filter, industries: newIndustries }
                                                    }));
                                                }, children: industry }, industry))) })] }), _jsxs("div", { children: [_jsx(Label, { children: "Locaties" }), _jsx("div", { className: "flex flex-wrap gap-2 mt-2", children: filterOptions.locations.slice(0, 6).map((location) => (_jsx(Button, { variant: config.filter.locations.includes(location) ? "default" : "outline", size: "sm", onClick: () => {
                                                    const newLocations = config.filter.locations.includes(location)
                                                        ? config.filter.locations.filter(l => l !== location)
                                                        : [...config.filter.locations, location];
                                                    setConfig(prev => ({
                                                        ...prev,
                                                        filter: { ...prev.filter, locations: newLocations }
                                                    }));
                                                }, children: location }, location))) })] })] }), !hasActiveFilters() && (_jsx("div", { className: "bg-yellow-50 dark:bg-yellow-950/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4", children: _jsxs("div", { className: "flex items-center gap-2 text-yellow-700 dark:text-yellow-300", children: [_jsx(Info, { className: "h-4 w-4" }), _jsx("span", { className: "text-sm font-medium", children: "Selecteer minimaal \u00E9\u00E9n filter criterium" })] }) }))] }));
            case 3:
                return (_jsxs("div", { className: "space-y-6", children: [_jsxs("div", { children: [_jsx("h3", { className: "font-medium", children: "Schema & Limieten" }), _jsx("p", { className: "text-sm text-muted-foreground", children: "Wanneer en hoe vaak moet deze automatisering draaien" })] }), _jsxs("div", { className: "grid grid-cols-2 gap-6", children: [_jsxs("div", { className: "space-y-4", children: [_jsxs("div", { className: "space-y-2", children: [_jsx(Label, { children: "Schema type" }), _jsxs(Select, { value: config.schedule.type, onValueChange: (value) => setConfig(prev => ({
                                                        ...prev,
                                                        schedule: { ...prev.schedule, type: value }
                                                    })), children: [_jsx(SelectTrigger, { children: _jsx(SelectValue, {}) }), _jsxs(SelectContent, { children: [_jsx(SelectItem, { value: "daily", children: "Dagelijks" }), _jsx(SelectItem, { value: "weekly", children: "Wekelijks" }), _jsx(SelectItem, { value: "manual", children: "Alleen handmatig" })] })] })] }), config.schedule.type !== 'manual' && (_jsxs("div", { className: "space-y-2", children: [_jsx(Label, { children: "Tijdstip" }), _jsx(Input, { type: "time", value: config.schedule.time, onChange: (e) => setConfig(prev => ({
                                                        ...prev,
                                                        schedule: { ...prev.schedule, time: e.target.value }
                                                    })) })] }))] }), _jsxs("div", { className: "space-y-4", children: [_jsxs("div", { className: "space-y-2", children: [_jsx(Label, { children: "Dagelijks limiet" }), _jsx(Input, { type: "number", min: "1", max: "1000", value: config.action.daily_limit, onChange: (e) => setConfig(prev => ({
                                                        ...prev,
                                                        action: { ...prev.action, daily_limit: parseInt(e.target.value) || 0 }
                                                    })) }), _jsx("p", { className: "text-xs text-muted-foreground", children: "Maximum leads per dag" })] }), _jsxs("div", { className: "space-y-2", children: [_jsx(Label, { children: "Timeout (minuten)" }), _jsx(Input, { type: "number", min: "5", max: "120", value: config.action.timeout_minutes, onChange: (e) => setConfig(prev => ({
                                                        ...prev,
                                                        action: { ...prev.action, timeout_minutes: parseInt(e.target.value) || 30 }
                                                    })) })] })] })] })] }));
            case 4:
                return (_jsxs("div", { className: "space-y-6", children: [_jsxs("div", { children: [_jsx("h3", { className: "font-medium", children: "Review & Activeer" }), _jsx("p", { className: "text-sm text-muted-foreground", children: "Controleer de configuratie voordat je de automatisering activeert" })] }), _jsxs("div", { className: "bg-muted/30 rounded-lg p-4 space-y-4", children: [_jsxs("div", { className: "grid grid-cols-2 gap-4", children: [_jsxs("div", { children: [_jsx("div", { className: "text-sm font-medium text-muted-foreground", children: "Naam" }), _jsx("div", { className: "font-medium", children: config.name })] }), _jsxs("div", { children: [_jsx("div", { className: "text-sm font-medium text-muted-foreground", children: "Type" }), _jsx("div", { className: "font-medium", children: AUTOMATION_TEMPLATES.find(t => t.id === config.templateId)?.name })] }), _jsxs("div", { children: [_jsx("div", { className: "text-sm font-medium text-muted-foreground", children: "Schema" }), _jsx("div", { className: "font-medium", children: config.schedule.type === 'daily' ? `Dagelijks ${config.schedule.time}` :
                                                        config.schedule.type === 'weekly' ? 'Wekelijks' : 'Alleen handmatig' })] }), _jsxs("div", { children: [_jsx("div", { className: "text-sm font-medium text-muted-foreground", children: "Dagelijks limiet" }), _jsxs("div", { className: "font-medium", children: [config.action.daily_limit, " leads"] })] })] }), _jsxs("div", { children: [_jsx("div", { className: "text-sm font-medium text-muted-foreground mb-2", children: "Filter criteria" }), _jsxs("div", { className: "flex flex-wrap gap-2", children: [config.filter.function_groups.map(group => (_jsx(Badge, { variant: "secondary", children: group }, group))), config.filter.industries.map(industry => (_jsx(Badge, { variant: "secondary", children: industry }, industry))), config.filter.locations.map(location => (_jsx(Badge, { variant: "secondary", children: location }, location)))] })] }), _jsx("div", { className: "bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded p-3", children: _jsxs("div", { className: "flex items-center gap-2 text-blue-700 dark:text-blue-300", children: [_jsx(Users, { className: "h-4 w-4" }), _jsxs("span", { className: "text-sm font-medium", children: ["Deze automatisering verwerkt ~", leadCount, " beschikbare leads"] })] }) })] })] }));
            default:
                return null;
        }
    };
    return (_jsx(Dialog, { open: open, onOpenChange: onOpenChange, children: _jsxs(DialogContent, { className: "max-w-2xl max-h-[90vh] overflow-hidden flex flex-col", children: [_jsxs(DialogHeader, { className: "pb-4", children: [_jsxs(DialogTitle, { className: "flex items-center gap-2", children: [_jsx(Zap, { className: "h-5 w-5" }), automationId ? 'Bewerk Automatisering' : 'Nieuwe Automatisering'] }), _jsx("div", { className: "flex items-center gap-2 mt-4", children: STEPS.map((step, index) => (_jsxs("div", { className: "flex items-center", children: [_jsx("div", { className: `w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium transition-colors ${step.id <= currentStep
                                            ? 'bg-primary text-primary-foreground'
                                            : 'bg-muted text-muted-foreground'}`, children: step.id < currentStep ? _jsx(Check, { className: "h-4 w-4" }) : step.id }), _jsx("div", { className: "ml-2 hidden sm:block", children: _jsx("div", { className: `text-sm font-medium ${step.id <= currentStep ? 'text-foreground' : 'text-muted-foreground'}`, children: step.name }) }), index < STEPS.length - 1 && (_jsx(ArrowRight, { className: "mx-2 h-4 w-4 text-muted-foreground hidden sm:block" }))] }, step.id))) })] }), _jsx("div", { className: "flex-1 overflow-y-auto px-1", children: loading ? (_jsx("div", { className: "flex items-center justify-center py-12", children: _jsx("div", { className: "w-6 h-6 border-2 border-primary/30 border-t-primary rounded-full animate-spin" }) })) : (renderStepContent()) }), _jsxs("div", { className: "flex items-center justify-between pt-4 border-t", children: [_jsxs(Button, { variant: "outline", onClick: handlePrevious, disabled: currentStep === 1, children: [_jsx(ArrowLeft, { className: "mr-2 h-4 w-4" }), "Vorige"] }), _jsxs("div", { className: "text-sm text-muted-foreground", children: ["Stap ", currentStep, " van ", STEPS.length] }), currentStep < STEPS.length ? (_jsxs(Button, { onClick: handleNext, disabled: !canProceed(), children: ["Volgende", _jsx(ArrowRight, { className: "ml-2 h-4 w-4" })] })) : (_jsx(Button, { onClick: handleSave, disabled: !canProceed() || saving, className: "bg-green-600 hover:bg-green-700 text-white", children: saving ? (_jsxs(_Fragment, { children: [_jsx("div", { className: "mr-2 w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" }), "Opslaan..."] })) : (_jsxs(_Fragment, { children: [_jsx(Play, { className: "mr-2 h-4 w-4" }), "Opslaan & Activeren"] })) }))] })] }) }));
}
