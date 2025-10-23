import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState, useEffect } from 'react';
import { Button, Card, Badge, Input, Checkbox } from '@newbuildrs/ui';
import { Settings, Zap, Users, TrendingUp, Calendar, AlertCircle, CheckCircle, Filter, Building, MapPin, Briefcase, Hash } from 'lucide-react';
import { smartConversionApi } from '../services/smartConversionApi';
import { logger } from '@newbuildrs/utils';
export function SmartConversionConfig({ onConfigChange }) {
    const [config, setConfig] = useState(null);
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState(null);
    const [isEditing, setIsEditing] = useState(false);
    // Form state
    const [formData, setFormData] = useState({
        isEnabled: false,
        dailyLeadQuota: 10,
        filters: {
            functionGroup: [],
            industry: [],
            subIndustry: [],
            location: [],
            companySize: { min: undefined, max: undefined }
        }
    });
    // Toast state
    const [toast, setToast] = useState({ message: '', type: null });
    // Toast helper
    const showToast = (message, type) => {
        setToast({ message, type });
        setTimeout(() => setToast({ message: '', type: null }), 3000);
    };
    // Load configuration and stats
    const loadData = async () => {
        try {
            setError(null);
            const [configData, statsData] = await Promise.all([
                smartConversionApi.getConfig(),
                smartConversionApi.getTodayStats()
            ]);
            setConfig(configData);
            setStats(statsData);
            // Initialize form with existing config or defaults
            if (configData) {
                setFormData({
                    isEnabled: configData.isEnabled,
                    dailyLeadQuota: configData.dailyLeadQuota,
                    filters: configData.filters || {
                        functionGroup: [],
                        industry: [],
                        subIndustry: [],
                        location: [],
                        companySize: {}
                    }
                });
            }
            onConfigChange?.(configData);
        }
        catch (error) {
            logger.error('Error loading Smart Conversion data:', error);
            setError(error instanceof Error ? error.message : 'Fout bij laden van configuratie');
        }
        finally {
            setLoading(false);
        }
    };
    useEffect(() => {
        loadData();
    }, []);
    // Save configuration
    const handleSave = async () => {
        try {
            setSaving(true);
            setError(null);
            await smartConversionApi.upsertConfig(formData);
            showToast('Smart Conversion configuratie opgeslagen', 'success');
            setIsEditing(false);
            // Reload data to get updated config
            await loadData();
        }
        catch (error) {
            logger.error('Error saving configuration:', error);
            const message = error instanceof Error ? error.message : 'Fout bij opslaan van configuratie';
            setError(message);
            showToast(message, 'error');
        }
        finally {
            setSaving(false);
        }
    };
    // Cancel editing
    const handleCancel = () => {
        setIsEditing(false);
        setError(null);
        // Reset form to current config
        if (config) {
            setFormData({
                isEnabled: config.isEnabled,
                dailyLeadQuota: config.dailyLeadQuota,
                filters: config.filters || {
                    functionGroup: [],
                    industry: [],
                    subIndustry: [],
                    location: [],
                    companySize: {}
                }
            });
        }
    };
    if (loading) {
        return (_jsx("div", { className: "flex items-center justify-center py-12", children: _jsxs("div", { className: "text-center", children: [_jsx("div", { className: "w-8 h-8 border-2 border-primary/20 border-t-primary rounded-full animate-spin mx-auto mb-4" }), _jsx("p", { className: "text-sm text-muted-foreground", children: "Smart Conversion configuratie laden..." })] }) }));
    }
    return (_jsxs("div", { className: "space-y-6", children: [_jsxs("div", { className: "flex items-center justify-between", children: [_jsxs("div", { className: "flex items-center gap-3", children: [_jsx("div", { className: "p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg", children: _jsx(Zap, { className: "h-6 w-6 text-blue-600 dark:text-blue-400" }) }), _jsxs("div", { children: [_jsx("h2", { className: "text-xl font-semibold", children: "Smart Conversion" }), _jsx("p", { className: "text-sm text-muted-foreground", children: "Automatische lead conversie naar contacts op basis van filters" })] })] }), _jsx("div", { className: "flex items-center gap-2", children: isEditing ? (_jsxs("div", { className: "flex gap-2", children: [_jsx(Button, { variant: "outline", size: "sm", onClick: handleCancel, disabled: saving, children: "Annuleren" }), _jsx(Button, { size: "sm", onClick: handleSave, disabled: saving, children: saving ? 'Opslaan...' : 'Opslaan' })] })) : (_jsxs(Button, { variant: "outline", size: "sm", onClick: () => setIsEditing(true), children: [_jsx(Settings, { className: "h-4 w-4 mr-2" }), "Configureren"] })) })] }), stats && (_jsxs("div", { className: "grid grid-cols-1 md:grid-cols-4 gap-4", children: [_jsx(Card, { className: "p-4", children: _jsxs("div", { className: "flex items-center gap-3", children: [_jsx(Calendar, { className: "h-5 w-5 text-blue-600" }), _jsxs("div", { children: [_jsx("p", { className: "text-sm text-muted-foreground", children: "Vandaag geclaimd" }), _jsx("p", { className: "text-2xl font-bold", children: stats.claimed_count })] })] }) }), _jsx(Card, { className: "p-4", children: _jsxs("div", { className: "flex items-center gap-3", children: [_jsx(TrendingUp, { className: "h-5 w-5 text-green-600" }), _jsxs("div", { children: [_jsx("p", { className: "text-sm text-muted-foreground", children: "Dagelijks quotum" }), _jsx("p", { className: "text-2xl font-bold", children: stats.daily_quota })] })] }) }), _jsx(Card, { className: "p-4", children: _jsxs("div", { className: "flex items-center gap-3", children: [_jsx(Users, { className: "h-5 w-5 text-orange-600" }), _jsxs("div", { children: [_jsx("p", { className: "text-sm text-muted-foreground", children: "Resterend" }), _jsx("p", { className: "text-2xl font-bold", children: stats.remaining })] })] }) }), _jsx(Card, { className: "p-4", children: _jsxs("div", { className: "flex items-center gap-3", children: [stats.is_enabled ? (_jsx(CheckCircle, { className: "h-5 w-5 text-green-600" })) : (_jsx(AlertCircle, { className: "h-5 w-5 text-red-600" })), _jsxs("div", { children: [_jsx("p", { className: "text-sm text-muted-foreground", children: "Status" }), _jsx(Badge, { variant: stats.is_enabled ? "default" : "secondary", children: stats.is_enabled ? 'Actief' : 'Inactief' })] })] }) })] })), _jsx(Card, { className: "p-6", children: _jsxs("div", { className: "space-y-6", children: [_jsxs("div", { className: "flex items-center justify-between", children: [_jsxs("div", { children: [_jsx("h3", { className: "text-lg font-medium", children: "Smart Conversion inschakelen" }), _jsx("p", { className: "text-sm text-muted-foreground", children: "Schakel automatische lead conversie in of uit" })] }), _jsxs("div", { className: "flex items-center gap-2", children: [_jsx(Checkbox, { checked: formData.isEnabled, onCheckedChange: (checked) => setFormData(prev => ({ ...prev, isEnabled: Boolean(checked) })), disabled: !isEditing, id: "sc-enabled" }), _jsx("label", { htmlFor: "sc-enabled", className: "text-sm select-none cursor-pointer", children: formData.isEnabled ? 'Ingeschakeld' : 'Uitgeschakeld' })] })] }), _jsxs("div", { className: "space-y-2", children: [_jsx("label", { className: "text-sm font-medium", children: "Dagelijks quotum" }), _jsxs("div", { className: "flex items-center gap-2", children: [_jsx(Hash, { className: "h-4 w-4 text-muted-foreground" }), _jsx(Input, { type: "number", min: "1", max: "100", value: formData.dailyLeadQuota, onChange: (e) => setFormData(prev => ({
                                                ...prev,
                                                dailyLeadQuota: parseInt(e.target.value) || 1
                                            })), disabled: !isEditing, className: "w-32" }), _jsx("span", { className: "text-sm text-muted-foreground", children: "leads per dag" })] }), _jsx("p", { className: "text-xs text-muted-foreground", children: "Maximum aantal leads dat per dag geconverteerd wordt naar contacts" })] }), _jsxs("div", { className: "space-y-4", children: [_jsxs("div", { className: "flex items-center gap-2", children: [_jsx(Filter, { className: "h-4 w-4" }), _jsx("h3", { className: "text-lg font-medium", children: "Filters" })] }), _jsxs("div", { className: "space-y-2", children: [_jsxs("label", { className: "text-sm font-medium flex items-center gap-2", children: [_jsx(Briefcase, { className: "h-4 w-4" }), "Functiegroepen"] }), _jsx(Input, { placeholder: "IT, Sales, Executive (komma gescheiden)", value: formData.filters.functionGroup?.join(', ') || '', onChange: (e) => setFormData(prev => ({
                                                ...prev,
                                                filters: {
                                                    ...prev.filters,
                                                    functionGroup: e.target.value.split(',').map(s => s.trim()).filter(Boolean)
                                                }
                                            })), disabled: !isEditing })] }), _jsxs("div", { className: "space-y-2", children: [_jsxs("label", { className: "text-sm font-medium flex items-center gap-2", children: [_jsx(Building, { className: "h-4 w-4" }), "Industrie\u00EBn"] }), _jsx(Input, { placeholder: "Technology, Healthcare, Finance (komma gescheiden)", value: formData.filters.industry?.join(', ') || '', onChange: (e) => setFormData(prev => ({
                                                ...prev,
                                                filters: {
                                                    ...prev.filters,
                                                    industry: e.target.value.split(',').map(s => s.trim()).filter(Boolean)
                                                }
                                            })), disabled: !isEditing })] }), _jsxs("div", { className: "space-y-2", children: [_jsxs("label", { className: "text-sm font-medium flex items-center gap-2", children: [_jsx(MapPin, { className: "h-4 w-4" }), "Locaties"] }), _jsx(Input, { placeholder: "Nederland, Verenigde Staten (komma gescheiden)", value: formData.filters.location?.join(', ') || '', onChange: (e) => setFormData(prev => ({
                                                ...prev,
                                                filters: {
                                                    ...prev.filters,
                                                    location: e.target.value.split(',').map(s => s.trim()).filter(Boolean)
                                                }
                                            })), disabled: !isEditing })] }), _jsxs("div", { className: "space-y-2", children: [_jsxs("label", { className: "text-sm font-medium flex items-center gap-2", children: [_jsx(Users, { className: "h-4 w-4" }), "Bedrijfsgrootte"] }), _jsxs("div", { className: "flex items-center gap-2", children: [_jsx(Input, { type: "number", placeholder: "Min", value: formData.filters.companySize?.min || '', onChange: (e) => setFormData(prev => ({
                                                        ...prev,
                                                        filters: {
                                                            ...prev.filters,
                                                            companySize: {
                                                                ...prev.filters.companySize,
                                                                min: e.target.value ? parseInt(e.target.value) : undefined
                                                            }
                                                        }
                                                    })), disabled: !isEditing, className: "w-24" }), _jsx("span", { className: "text-muted-foreground", children: "-" }), _jsx(Input, { type: "number", placeholder: "Max", value: formData.filters.companySize?.max || '', onChange: (e) => setFormData(prev => ({
                                                        ...prev,
                                                        filters: {
                                                            ...prev.filters,
                                                            companySize: {
                                                                ...prev.filters.companySize,
                                                                max: e.target.value ? parseInt(e.target.value) : undefined
                                                            }
                                                        }
                                                    })), disabled: !isEditing, className: "w-24" }), _jsx("span", { className: "text-sm text-muted-foreground", children: "werknemers" })] })] })] }), error && (_jsxs("div", { className: "flex items-center gap-2 p-3 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800 rounded-md", children: [_jsx(AlertCircle, { className: "h-4 w-4 text-red-600" }), _jsx("p", { className: "text-sm text-red-700 dark:text-red-300", children: error })] }))] }) }), toast.type && (_jsx("div", { className: "fixed top-4 right-4 z-50 animate-in slide-in-from-right duration-200", children: _jsx("div", { className: `
            px-4 py-2 rounded-md shadow-lg text-sm font-medium
            ${toast.type === 'success'
                        ? 'bg-green-600 text-white'
                        : 'bg-red-600 text-white'}
          `, children: toast.message }) }))] }));
}
