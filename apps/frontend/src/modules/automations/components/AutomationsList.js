import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { Badge, Button, Checkbox } from '@newbuildrs/ui';
import { Play, MoreHorizontal, ChevronDown, ChevronRight, Clock, AlertTriangle, CheckCircle, Users } from 'lucide-react';
import { formatDistanceToNow, format } from 'date-fns';
import { nl } from 'date-fns/locale';
// Status colors
const getStatusColor = (isEnabled) => isEnabled ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
    : 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300';
const getRunStatusColor = (status) => {
    switch (status) {
        case 'succeeded': return 'text-green-600 dark:text-green-400';
        case 'failed': return 'text-red-600 dark:text-red-400';
        case 'running': return 'text-blue-600 dark:text-blue-400';
        case 'queued': return 'text-orange-600 dark:text-orange-400';
        default: return 'text-gray-600 dark:text-gray-400';
    }
};
const getRunStatusIcon = (status) => {
    switch (status) {
        case 'succeeded': return _jsx(CheckCircle, { className: "h-4 w-4" });
        case 'failed': return _jsx(AlertTriangle, { className: "h-4 w-4" });
        case 'running': return _jsx("div", { className: "h-4 w-4 border-2 border-current border-t-transparent rounded-full animate-spin" });
        case 'queued': return _jsx(Clock, { className: "h-4 w-4" });
        default: return _jsx("div", { className: "h-4 w-4 rounded-full bg-current opacity-50" });
    }
};
// Automation type mapping
const AUTOMATION_TYPE_MAPPING = {
    'smart_conversion': {
        name: 'Smart Conversion',
        color: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300'
    },
    'smart_assign': {
        name: 'Smart Assignment',
        color: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300'
    },
    'email_sequence': {
        name: 'Email Sequence',
        color: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
    },
    'lead_scoring': {
        name: 'Lead Scoring',
        color: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300'
    },
    'deal_followup': {
        name: 'Deal Follow-up',
        color: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-300'
    },
    'data_enrichment': {
        name: 'Data Enrichment',
        color: 'bg-pink-100 text-pink-800 dark:bg-pink-900/30 dark:text-pink-300'
    },
    'custom': {
        name: 'Custom',
        color: 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-300'
    }
};
export function AutomationsList({ automations, loading = false, selectedIds, onSelectionChange, onToggleStatus, onRunNow, onEdit, onDuplicate, onDelete, sortField, sortDirection, onSort }) {
    const [expandedRows, setExpandedRows] = useState(new Set());
    // Select all functionality
    const isAllSelected = automations.length > 0 && selectedIds.size === automations.length;
    const isIndeterminate = selectedIds.size > 0 && selectedIds.size < automations.length;
    const handleSelectAll = (checked) => {
        if (checked) {
            onSelectionChange(new Set(automations.map(a => a.id)));
        }
        else {
            onSelectionChange(new Set());
        }
    };
    const handleSelectRow = (id, checked) => {
        const newSelection = new Set(selectedIds);
        if (checked) {
            newSelection.add(id);
        }
        else {
            newSelection.delete(id);
        }
        onSelectionChange(newSelection);
    };
    const toggleRowExpanded = (id) => {
        const newExpanded = new Set(expandedRows);
        if (newExpanded.has(id)) {
            newExpanded.delete(id);
        }
        else {
            newExpanded.add(id);
        }
        setExpandedRows(newExpanded);
    };
    const renderSortableHeader = (field, label, className) => (_jsx("th", { className: `px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider cursor-pointer hover:bg-muted/50 transition-colors ${className || ''}`, onClick: () => onSort(field), children: _jsxs("div", { className: "flex items-center gap-1", children: [label, sortField === field && (_jsx("div", { className: "text-primary", children: sortDirection === 'asc' ? '↑' : '↓' }))] }) }));
    const formatSchedule = (cronExpr) => {
        if (!cronExpr)
            return '-';
        // Simple cron display (could be enhanced)
        if (cronExpr.includes('0 9 * * *'))
            return 'Dagelijks 09:00';
        if (cronExpr.includes('0 * * * *'))
            return 'Elk uur';
        if (cronExpr.includes('*/15 * * * *'))
            return 'Elke 15 min';
        return cronExpr;
    };
    if (loading) {
        return (_jsx("div", { className: "border rounded-lg bg-background", children: _jsx("div", { className: "animate-pulse", children: Array.from({ length: 5 }).map((_, i) => (_jsx("div", { className: "border-b last:border-b-0 p-4", children: _jsxs("div", { className: "flex items-center gap-4", children: [_jsx("div", { className: "h-4 w-4 bg-muted rounded" }), _jsx("div", { className: "h-4 w-32 bg-muted rounded" }), _jsx("div", { className: "h-4 w-24 bg-muted rounded" }), _jsx("div", { className: "h-4 w-16 bg-muted rounded" }), _jsx("div", { className: "ml-auto h-4 w-20 bg-muted rounded" })] }) }, i))) }) }));
    }
    return (_jsx("div", { className: "border rounded-lg bg-background overflow-hidden", children: _jsx("div", { className: "overflow-x-auto", children: _jsxs("table", { className: "w-full", children: [_jsx("thead", { className: "bg-muted/30 border-b", children: _jsxs("tr", { children: [_jsx("th", { className: "px-4 py-3 w-12", children: _jsx(Checkbox, { checked: isAllSelected, ref: (el) => {
                                            if (el)
                                                el.indeterminate = isIndeterminate;
                                        }, onCheckedChange: handleSelectAll, "aria-label": "Selecteer alle automatiseringen" }) }), _jsx("th", { className: "px-2 py-3 w-8" }), renderSortableHeader('name', 'Naam', 'min-w-[200px]'), renderSortableHeader('type', 'Type/Template', 'min-w-[140px]'), renderSortableHeader('is_enabled', 'Status', 'w-24'), renderSortableHeader('schedule_cron', 'Schema', 'w-32'), renderSortableHeader('daily_limit', 'Daglimiet', 'w-24'), renderSortableHeader('last_run_at', 'Laatste Run', 'w-32'), renderSortableHeader('next_run_at', 'Volgende Run', 'w-32'), renderSortableHeader('success_rate', 'Succes', 'w-20'), renderSortableHeader('failure_count', 'Fouten', 'w-20'), _jsx("th", { className: "px-4 py-3 w-32 text-right", children: "Acties" })] }) }), _jsx("tbody", { children: automations.map((automation) => {
                            const isExpanded = expandedRows.has(automation.id);
                            const typeInfo = AUTOMATION_TYPE_MAPPING[automation.automation_templates?.type] || AUTOMATION_TYPE_MAPPING.custom;
                            return (_jsxs(React.Fragment, { children: [_jsxs("tr", { className: `border-b hover:bg-muted/20 transition-colors ${selectedIds.has(automation.id) ? 'bg-blue-50 dark:bg-blue-950/20' : ''}`, children: [_jsx("td", { className: "px-4 py-3", children: _jsx(Checkbox, { checked: selectedIds.has(automation.id), onCheckedChange: (checked) => handleSelectRow(automation.id, checked) }) }), _jsx("td", { className: "px-2 py-3", children: automation.recent_runs && automation.recent_runs.length > 0 && (_jsx(Button, { variant: "ghost", size: "sm", className: "h-6 w-6 p-0", onClick: () => toggleRowExpanded(automation.id), children: isExpanded ? (_jsx(ChevronDown, { className: "h-4 w-4" })) : (_jsx(ChevronRight, { className: "h-4 w-4" })) })) }), _jsxs("td", { className: "px-4 py-3", children: [_jsx("div", { className: "font-medium text-sm", children: automation.name }), automation.description && (_jsx("div", { className: "text-xs text-muted-foreground mt-1 line-clamp-1", children: automation.description }))] }), _jsx("td", { className: "px-4 py-3", children: _jsx(Badge, { variant: "secondary", className: typeInfo.color, children: typeInfo.name }) }), _jsx("td", { className: "px-4 py-3", children: _jsx(Button, { variant: "ghost", size: "sm", className: `h-6 px-2 text-xs font-medium transition-all hover:scale-105 ${automation.is_enabled
                                                        ? 'bg-green-100 text-green-800 hover:bg-green-200 dark:bg-green-900/30 dark:text-green-300 dark:hover:bg-green-900/50'
                                                        : 'bg-orange-100 text-orange-800 hover:bg-orange-200 dark:bg-orange-900/30 dark:text-orange-300 dark:hover:bg-orange-900/50'}`, onClick: () => onToggleStatus(automation.id, automation.is_enabled), children: automation.is_enabled ? 'Actief' : 'Pauze' }) }), _jsx("td", { className: "px-4 py-3 text-sm text-muted-foreground", children: formatSchedule(automation.schedule_cron) }), _jsx("td", { className: "px-4 py-3 text-sm font-mono", children: automation.action_config?.daily_limit || 0 }), _jsx("td", { className: "px-4 py-3 text-sm text-muted-foreground", children: automation.last_run_at
                                                    ? formatDistanceToNow(new Date(automation.last_run_at), { addSuffix: true, locale: nl })
                                                    : 'Nooit' }), _jsx("td", { className: "px-4 py-3 text-sm text-muted-foreground", children: automation.stats?.next_run_at
                                                    ? format(new Date(automation.stats.next_run_at), 'HH:mm', { locale: nl })
                                                    : '-' }), _jsx("td", { className: "px-4 py-3 text-sm font-mono", children: automation.stats?.success_rate !== undefined
                                                    ? `${automation.stats.success_rate}%`
                                                    : '-' }), _jsx("td", { className: "px-4 py-3", children: automation.stats?.failure_count ? (_jsx(Badge, { variant: "destructive", className: "text-xs", children: automation.stats.failure_count })) : (_jsx("span", { className: "text-sm text-muted-foreground", children: "0" })) }), _jsx("td", { className: "px-4 py-3", children: _jsxs("div", { className: "flex items-center gap-1 justify-end", children: [_jsxs(Button, { variant: "ghost", size: "sm", className: "h-7 px-2 text-xs", onClick: () => onRunNow(automation.id), disabled: !automation.is_enabled, children: [_jsx(Play, { className: "h-3 w-3 mr-1" }), "Run"] }), _jsx(Button, { variant: "ghost", size: "sm", className: "h-7 w-7 p-0", children: _jsx(MoreHorizontal, { className: "h-4 w-4" }) })] }) })] }), isExpanded && automation.recent_runs && (_jsx("tr", { children: _jsx("td", { colSpan: 11, className: "px-4 py-3 bg-muted/10 border-b", children: _jsxs("div", { className: "space-y-2", children: [_jsx("div", { className: "text-sm font-medium text-muted-foreground mb-3", children: "Laatste 5 uitvoeringen" }), _jsx("div", { className: "grid gap-2", children: automation.recent_runs.slice(0, 5).map((run) => (_jsxs("div", { className: "flex items-center justify-between p-2 bg-background rounded border text-sm", children: [_jsxs("div", { className: "flex items-center gap-3", children: [_jsxs("div", { className: `flex items-center gap-2 ${getRunStatusColor(run.status)}`, children: [getRunStatusIcon(run.status), _jsx("span", { className: "font-medium capitalize", children: run.status })] }), _jsx("div", { className: "text-muted-foreground", children: format(new Date(run.started_at), 'dd/MM HH:mm', { locale: nl }) }), run.duration_seconds && (_jsxs("div", { className: "text-muted-foreground", children: [run.duration_seconds, "s"] }))] }), _jsxs("div", { className: "flex items-center gap-3", children: [run.processed_count !== undefined && (_jsxs("div", { className: "text-muted-foreground", children: [_jsx(Users, { className: "h-3 w-3 inline mr-1" }), run.processed_count] })), run.error_message && (_jsx("div", { className: "text-red-600 text-xs max-w-xs truncate", title: run.error_message, children: run.error_message }))] })] }, run.id))) })] }) }) }))] }, automation.id));
                        }) })] }) }) }));
}
