import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState, useEffect } from 'react';
import { Button, Badge, Input } from '@newbuildrs/ui';
import { Plus, Search, Filter, Clock, AlertCircle, TrendingUp, Activity } from 'lucide-react';
import { GradientBorderButton } from '../../_shared/components/GradientBorderButton';
import { useAuth } from '../../../contexts/AuthContext';
import { useTenant } from '../../../contexts/TenantContext';
import { AutomationsList } from '../components/AutomationsList';
import { AutomationEditor } from '../components/AutomationEditor';
import { EmptyState } from '../components/EmptyState';
import { useAutomationKeyboard } from '../hooks/useAutomationKeyboard';
import { automationsApi } from '../services/automationsApi';
import { logger } from '@newbuildrs/utils';
// Automation type mapping
const AUTOMATION_TYPE_MAPPING = {
    'smart_conversion': {
        name: 'Smart Conversion',
        category: 'Lead Management',
        color: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300'
    },
    'smart_assign': {
        name: 'Smart Assignment',
        category: 'Sales',
        color: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300'
    },
    'email_sequence': {
        name: 'Email Sequence',
        category: 'Email Marketing',
        color: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300'
    },
    'lead_scoring': {
        name: 'Lead Scoring',
        category: 'Lead Management',
        color: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300'
    },
    'deal_followup': {
        name: 'Deal Follow-up',
        category: 'Sales',
        color: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-300'
    },
    'data_enrichment': {
        name: 'Data Enrichment',
        category: 'Data Processing',
        color: 'bg-pink-100 text-pink-800 dark:bg-pink-900 dark:text-pink-300'
    },
    'custom': {
        name: 'Custom',
        category: 'Other',
        color: 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300'
    }
};
const getStatusColor = (isEnabled) => {
    if (isEnabled) {
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300';
    }
    else {
        return 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300';
    }
};
const getStatusText = (isEnabled) => {
    return isEnabled ? 'Active' : 'Paused';
};
export function AutomationsPage() {
    const { session } = useAuth();
    const { activeClientId } = useTenant();
    const [automations, setAutomations] = useState([]);
    const [templates, setTemplates] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [typeFilter, setTypeFilter] = useState('all');
    // New state for enhanced functionality
    const [selectedAutomations, setSelectedAutomations] = useState(new Set());
    const [sortField, setSortField] = useState('created_at');
    const [sortDirection, setSortDirection] = useState('desc');
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [searchInputRef, setSearchInputRef] = useState(null);
    const [isSearchFocused, setIsSearchFocused] = useState(false);
    // Statistics state - enhanced
    const [stats, setStats] = useState({
        total: 0,
        active: 0,
        errors: 0,
        todayScheduled: 0,
        successRate: 0,
    });
    // Toast state
    const [toast, setToast] = useState({ message: '', type: null });
    // Toast helper function
    const showToast = (message, type) => {
        setToast({ message, type });
        setTimeout(() => setToast({ message: '', type: null }), 5000);
    };
    // Load data when activeClientId is available
    useEffect(() => {
        const initializeData = async () => {
            if (!activeClientId) {
                setLoading(false);
                setError('Geen actieve client gevonden.');
                return;
            }
            try {
                setError(null);
                await Promise.all([
                    loadAutomations(),
                    loadTemplates(),
                    loadStatistics()
                ]);
            }
            catch (error) {
                logger.error('Error initializing data:', error);
                setError('Fout bij laden van data.');
            }
            finally {
                setLoading(false);
            }
        };
        initializeData();
    }, [activeClientId]);
    // Load automations from database
    const loadAutomations = async () => {
        try {
            const result = await automationsApi.listAutomations({
                sort_by: sortField,
                sort_direction: sortDirection,
            });
            setAutomations(result.data || []);
        }
        catch (error) {
            logger.error('Error loading automations:', error);
            if (error instanceof Error) {
                showToast(error.message, 'error');
            }
            else {
                showToast('Fout bij laden van automatiseringen', 'error');
            }
        }
    };
    // Load templates from database  
    const loadTemplates = async () => {
        try {
            const data = await automationsApi.getTemplates();
            setTemplates(data || []);
        }
        catch (error) {
            logger.error('Error loading templates:', error);
        }
    };
    // Load statistics - enhanced
    const loadStatistics = async () => {
        try {
            const stats = await automationsApi.getAutomationStats();
            setStats(stats);
        }
        catch (error) {
            logger.error('Error loading statistics:', error);
        }
    };
    // Toggle automation status
    const toggleAutomationStatus = async (automationId, currentStatus) => {
        try {
            await automationsApi.toggleAutomationStatus(automationId, !currentStatus);
            showToast(`Automatisering ${!currentStatus ? 'geactiveerd' : 'gepauzeerd'}.`, 'success');
            await Promise.all([
                loadAutomations(),
                loadStatistics()
            ]);
        }
        catch (error) {
            logger.error('Error toggling automation:', error);
            if (error instanceof Error) {
                showToast(error.message, 'error');
            }
            else {
                showToast('Fout bij wijzigen automatisering', 'error');
            }
        }
    };
    // Delete automation
    const deleteAutomation = async (automationId, automationName) => {
        if (!confirm(`Weet je zeker dat je "${automationName}" wilt verwijderen?`)) {
            return;
        }
        try {
            await automationsApi.deleteAutomation(automationId);
            showToast(`Automatisering "${automationName}" verwijderd.`, 'success');
            await Promise.all([
                loadAutomations(),
                loadStatistics()
            ]);
        }
        catch (error) {
            logger.error('Error deleting automation:', error);
            if (error instanceof Error) {
                showToast(error.message, 'error');
            }
            else {
                showToast('Fout bij verwijderen automatisering', 'error');
            }
        }
    };
    // Enhanced automation handlers
    const handleCreateAutomation = () => {
        setShowCreateModal(true);
    };
    const handleSaveAutomation = async (config) => {
        try {
            // Convert config to API format
            const automationData = {
                name: config.name,
                description: config.description,
                template_id: config.templateId,
                filter: config.filter,
                schedule_cron: config.schedule?.cron,
                action_config: {
                    daily_limit: config.action.daily_limit,
                    concurrent_runs: config.action.concurrent_runs,
                    timeout_minutes: config.action.timeout_minutes,
                },
                is_enabled: true, // Auto-activate
            };
            await automationsApi.createAutomation(automationData);
            showToast('Automatisering succesvol aangemaakt en geactiveerd', 'success');
            // Reload data
            await Promise.all([
                loadAutomations(),
                loadStatistics()
            ]);
        }
        catch (error) {
            logger.error('Error saving automation:', error);
            if (error instanceof Error) {
                showToast(error.message, 'error');
            }
            else {
                showToast('Fout bij opslaan automatisering', 'error');
            }
            throw error; // Re-throw to prevent modal from closing
        }
    };
    const handleRunNow = async (automationId) => {
        try {
            const result = await automationsApi.runAutomationNow(automationId);
            showToast(`Automatisering handmatig gestart (Run ID: ${result.runId})`, 'success');
            // Optionally reload statistics to reflect the new run
            await loadStatistics();
        }
        catch (error) {
            logger.error('Error running automation:', error);
            if (error instanceof Error) {
                showToast(error.message, 'error');
            }
            else {
                showToast('Fout bij starten automatisering', 'error');
            }
        }
    };
    const handleEdit = (automationId) => {
        // TODO: Open edit modal
        showToast('Bewerken komt binnenkort beschikbaar', 'success');
    };
    const handleDuplicate = async (automationId) => {
        try {
            // TODO: Implement duplicate API call
            showToast('Automatisering gedupliceerd', 'success');
        }
        catch (error) {
            logger.error('Error duplicating automation:', error);
            showToast('Fout bij dupliceren automatisering', 'error');
        }
    };
    const handleSort = (field) => {
        if (sortField === field) {
            setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
        }
        else {
            setSortField(field);
            setSortDirection('asc');
        }
    };
    const handleBulkAction = async (action, ids) => {
        try {
            switch (action) {
                case 'enable':
                    await automationsApi.bulkUpdateAutomations(ids, 'enable');
                    showToast(`${ids.length} automatiseringen geactiveerd`, 'success');
                    break;
                case 'disable':
                    await automationsApi.bulkUpdateAutomations(ids, 'disable');
                    showToast(`${ids.length} automatiseringen gepauzeerd`, 'success');
                    break;
                case 'delete':
                    if (confirm(`Weet je zeker dat je ${ids.length} automatiseringen wilt verwijderen?`)) {
                        await automationsApi.bulkUpdateAutomations(ids, 'delete');
                        showToast(`${ids.length} automatiseringen verwijderd`, 'success');
                    }
                    break;
            }
            setSelectedAutomations(new Set());
            await Promise.all([
                loadAutomations(),
                loadStatistics()
            ]);
        }
        catch (error) {
            logger.error('Error in bulk action:', error);
            if (error instanceof Error) {
                showToast(error.message, 'error');
            }
            else {
                showToast('Fout bij bulk actie', 'error');
            }
        }
    };
    // Keyboard navigation handlers
    const handleFocusSearch = () => {
        searchInputRef?.focus();
    };
    const handleKeyboardBulkAction = (action) => {
        const selectedIds = Array.from(selectedAutomations);
        switch (action) {
            case 'delete':
                handleBulkAction('delete', selectedIds);
                break;
            case 'toggle':
                // Determine if we should enable or disable based on first selected item
                const firstAutomation = automations.find(a => a.id === selectedIds[0]);
                const shouldEnable = firstAutomation ? !firstAutomation.is_enabled : true;
                handleBulkAction(shouldEnable ? 'enable' : 'disable', selectedIds);
                break;
            case 'run':
                // Run all selected automations
                selectedIds.forEach(id => handleRunNow(id));
                break;
            case 'duplicate':
                // Duplicate first selected automation
                if (selectedIds.length > 0) {
                    handleDuplicate(selectedIds[0]);
                }
                break;
            case 'edit':
                // Edit first selected automation
                if (selectedIds.length === 1) {
                    handleEdit(selectedIds[0]);
                }
                break;
        }
    };
    // Enable keyboard navigation
    useAutomationKeyboard({
        enabled: true,
        onCreateNew: handleCreateAutomation,
        onFocusSearch: handleFocusSearch,
        onBulkAction: handleKeyboardBulkAction,
        selectedCount: selectedAutomations.size,
        isSearchFocused,
    });
    // Filter automations
    const filteredAutomations = automations.filter((automation) => {
        const matchesSearch = automation.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            automation.description?.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesStatus = statusFilter === 'all' ||
            (statusFilter === 'active' && automation.is_enabled) ||
            (statusFilter === 'paused' && !automation.is_enabled);
        const matchesType = typeFilter === 'all' ||
            automation.automation_templates?.type === typeFilter;
        return matchesSearch && matchesStatus && matchesType;
    });
    // Get automation type info
    const getAutomationTypeInfo = (templateType) => {
        return AUTOMATION_TYPE_MAPPING[templateType] || AUTOMATION_TYPE_MAPPING.custom;
    };
    if (loading) {
        return (_jsx("div", { className: "flex items-center justify-center min-h-96", children: _jsxs("div", { className: "text-center", children: [_jsx("div", { className: "w-8 h-8 border-2 border-primary/20 border-t-primary rounded-full animate-spin mx-auto mb-4" }), _jsx("p", { className: "text-sm text-muted-foreground", children: "Automatiseringen laden..." })] }) }));
    }
    if (error) {
        return (_jsx("div", { className: "flex items-center justify-center min-h-96", children: _jsxs("div", { className: "text-center", children: [_jsx(AlertCircle, { className: "w-12 h-12 text-red-500 mx-auto mb-4" }), _jsx("h3", { className: "text-lg font-medium mb-2", children: "Fout bij laden" }), _jsx("p", { className: "text-sm text-muted-foreground mb-4", children: error }), _jsx(Button, { onClick: () => window.location.reload(), children: "Probeer opnieuw" })] }) }));
    }
    return (_jsxs("div", { className: "space-y-4", children: [_jsxs("div", { className: "flex items-center justify-between", children: [_jsxs("div", { children: [_jsx("h1", { className: "text-2xl font-bold tracking-tight", children: "Automatiseringen" }), _jsx("p", { className: "text-sm text-muted-foreground", children: "Beheer al je marketing en sales automatiseringen" })] }), _jsx(GradientBorderButton, { onClick: handleCreateAutomation, icon: Plus, iconPosition: "left", size: "md", children: "Nieuwe Automatisering" })] }), _jsxs("div", { className: "flex items-center gap-3", children: [_jsxs(Badge, { variant: "outline", className: "px-3 py-1 bg-green-50 text-green-700 border-green-200 dark:bg-green-950/30 dark:text-green-300 dark:border-green-800", children: [_jsx(Activity, { className: "mr-1 h-3 w-3" }), stats.active, " Actief"] }), _jsxs(Badge, { variant: "outline", className: "px-3 py-1 bg-red-50 text-red-700 border-red-200 dark:bg-red-950/30 dark:text-red-300 dark:border-red-800", children: [_jsx(AlertCircle, { className: "mr-1 h-3 w-3" }), stats.errors, " Fouten"] }), _jsxs(Badge, { variant: "outline", className: "px-3 py-1 bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/30 dark:text-blue-300 dark:border-blue-800", children: [_jsx(Clock, { className: "mr-1 h-3 w-3" }), stats.todayScheduled, " Vandaag"] }), _jsxs(Badge, { variant: "outline", className: "px-3 py-1 bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/30 dark:text-purple-300 dark:border-purple-800", children: [_jsx(TrendingUp, { className: "mr-1 h-3 w-3" }), stats.successRate, "% Succes"] })] }), _jsxs("div", { className: "flex items-center gap-3", children: [_jsxs("div", { className: "flex-1 relative", children: [_jsx(Search, { className: "absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" }), _jsx(Input, { ref: (el) => setSearchInputRef(el), placeholder: "Zoek automatiseringen...", value: searchQuery, onChange: (e) => setSearchQuery(e.target.value), onFocus: () => setIsSearchFocused(true), onBlur: () => setIsSearchFocused(false), className: "pl-10 h-9" })] }), _jsxs("select", { value: statusFilter, onChange: (e) => setStatusFilter(e.target.value), className: "px-3 py-1.5 text-sm border border-border rounded-md bg-background h-9", children: [_jsx("option", { value: "all", children: "Alle statuses" }), _jsx("option", { value: "active", children: "Actief" }), _jsx("option", { value: "paused", children: "Gepauzeerd" })] }), _jsxs("select", { value: typeFilter, onChange: (e) => setTypeFilter(e.target.value), className: "px-3 py-1.5 text-sm border border-border rounded-md bg-background h-9", children: [_jsx("option", { value: "all", children: "Alle types" }), Object.entries(AUTOMATION_TYPE_MAPPING).map(([key, value]) => (_jsx("option", { value: key, children: value.name }, key)))] }), _jsx(Button, { variant: "outline", size: "sm", className: "h-9 px-3", children: _jsx(Filter, { className: "h-4 w-4" }) }), _jsxs("div", { className: "text-xs text-muted-foreground hidden lg:flex items-center gap-4", children: [_jsx("span", { className: "px-1.5 py-0.5 bg-muted rounded text-xs font-mono", children: "N" }), _jsx("span", { children: "Nieuw" }), _jsx("span", { className: "px-1.5 py-0.5 bg-muted rounded text-xs font-mono", children: "/" }), _jsx("span", { children: "Zoek" }), selectedAutomations.size > 0 && (_jsxs(_Fragment, { children: [_jsx("span", { className: "px-1.5 py-0.5 bg-muted rounded text-xs font-mono", children: "Del" }), _jsx("span", { children: "Verwijder" })] }))] })] }), selectedAutomations.size > 0 && (_jsxs("div", { className: "bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-lg p-3 flex items-center justify-between", children: [_jsxs("div", { className: "text-sm text-blue-700 dark:text-blue-300", children: [selectedAutomations.size, " automatiseringen geselecteerd"] }), _jsxs("div", { className: "flex items-center gap-2", children: [_jsx(Button, { size: "sm", variant: "outline", onClick: () => handleBulkAction('enable', Array.from(selectedAutomations)), children: "Activeren" }), _jsx(Button, { size: "sm", variant: "outline", onClick: () => handleBulkAction('disable', Array.from(selectedAutomations)), children: "Pauzeren" }), _jsx(Button, { size: "sm", variant: "outline", className: "text-red-600 hover:text-red-700", onClick: () => handleBulkAction('delete', Array.from(selectedAutomations)), children: "Verwijderen" })] })] })), filteredAutomations.length === 0 ? (_jsx(EmptyState, { onCreateAutomation: handleCreateAutomation, hasFilters: automations.length > 0, onResetFilters: () => {
                    setSearchQuery('');
                    setStatusFilter('all');
                    setTypeFilter('all');
                } })) : (_jsx(AutomationsList, { automations: filteredAutomations, loading: loading, selectedIds: selectedAutomations, onSelectionChange: setSelectedAutomations, onToggleStatus: toggleAutomationStatus, onRunNow: handleRunNow, onEdit: handleEdit, onDuplicate: handleDuplicate, onDelete: (id) => {
                    const automation = automations.find(a => a.id === id);
                    if (automation) {
                        deleteAutomation(id, automation.name);
                    }
                }, sortField: sortField, sortDirection: sortDirection, onSort: handleSort })), toast.type && (_jsx("div", { className: "fixed top-4 right-4 z-50 animate-in slide-in-from-right duration-200", children: _jsx("div", { className: `
            px-4 py-2 rounded-md shadow-lg text-sm font-medium
            ${toast.type === 'success'
                        ? 'bg-black text-white dark:bg-white dark:text-black'
                        : 'bg-red-600 text-white'}
          `, children: toast.message }) })), _jsx(AutomationEditor, { open: showCreateModal, onOpenChange: setShowCreateModal, onSave: handleSaveAutomation })] }));
}
