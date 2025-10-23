import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, Button, Badge } from '@newbuildrs/ui';
import { Users, Building2, Zap, Activity, RefreshCw, Shield, AlertTriangle, CheckCircle, Clock } from 'lucide-react';
import { useAdminPanel } from '../hooks/useAdminPanel';
import { useTenant } from '../../../contexts/TenantContext';
import { adminService } from '../services/adminService';
import BUILDRS_MODULE_CONFIG from '../module.config';
export function AdminPanel() {
    const { activeClientId } = useTenant();
    const { stats, clients, metrics, loading, error, refreshData } = useAdminPanel();
    // Security check - ensure user has admin access
    useEffect(() => {
        const checkAccess = async () => {
            if (!activeClientId)
                return;
            const hasAccess = await adminService.hasAdminAccess(activeClientId);
            if (!hasAccess) {
                console.warn('Unauthorized access attempt to admin panel');
                // TODO: Redirect to dashboard or show access denied
            }
        };
        checkAccess();
    }, [activeClientId]);
    if (!activeClientId || activeClientId !== BUILDRS_MODULE_CONFIG.requiredClientId) {
        return (_jsx("div", { className: "min-h-screen flex items-center justify-center", children: _jsx(Card, { className: "w-96", children: _jsxs(CardHeader, { className: "text-center", children: [_jsx(Shield, { className: "h-12 w-12 text-destructive mx-auto mb-4" }), _jsx(CardTitle, { children: "Access Denied" }), _jsx(CardDescription, { children: "You don't have permission to access the admin panel." })] }) }) }));
    }
    if (loading) {
        return (_jsx("div", { className: "min-h-screen flex items-center justify-center", children: _jsxs("div", { className: "flex items-center gap-2", children: [_jsx(RefreshCw, { className: "h-5 w-5 animate-spin" }), _jsx("span", { children: "Loading admin panel..." })] }) }));
    }
    if (error) {
        return (_jsx("div", { className: "min-h-screen flex items-center justify-center", children: _jsxs(Card, { className: "w-96", children: [_jsxs(CardHeader, { className: "text-center", children: [_jsx(AlertTriangle, { className: "h-12 w-12 text-destructive mx-auto mb-4" }), _jsx(CardTitle, { children: "Error" }), _jsx(CardDescription, { children: error })] }), _jsx(CardContent, { children: _jsxs(Button, { onClick: refreshData, className: "w-full", children: [_jsx(RefreshCw, { className: "h-4 w-4 mr-2" }), "Try Again"] }) })] }) }));
    }
    const getHealthIcon = (health) => {
        switch (health) {
            case 'healthy':
                return _jsx(CheckCircle, { className: "h-4 w-4 text-green-500" });
            case 'warning':
                return _jsx(AlertTriangle, { className: "h-4 w-4 text-yellow-500" });
            case 'critical':
                return _jsx(AlertTriangle, { className: "h-4 w-4 text-red-500" });
            default:
                return _jsx(Clock, { className: "h-4 w-4 text-gray-500" });
        }
    };
    const getHealthColor = (health) => {
        switch (health) {
            case 'healthy':
                return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300';
            case 'warning':
                return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300';
            case 'critical':
                return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300';
            default:
                return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300';
        }
    };
    return (_jsxs("div", { className: "space-y-6", children: [_jsxs("div", { className: "flex items-center justify-between", children: [_jsxs("div", { children: [_jsxs("h1", { className: "text-3xl font-bold tracking-tight flex items-center gap-3", children: [_jsx("div", { className: "w-10 h-10 rounded-lg bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center", children: _jsx(Shield, { className: "h-5 w-5 text-white" }) }), "Buildrs Admin Panel"] }), _jsx("p", { className: "text-muted-foreground mt-1", children: "System overview and client management for Buildrs.ai" })] }), _jsxs(Button, { onClick: refreshData, variant: "outline", size: "sm", children: [_jsx(RefreshCw, { className: "h-4 w-4 mr-2" }), "Refresh"] })] }), _jsxs("div", { className: "grid gap-4 md:grid-cols-2 lg:grid-cols-4", children: [_jsxs(Card, { children: [_jsxs(CardHeader, { className: "flex flex-row items-center justify-between space-y-0 pb-2", children: [_jsx(CardTitle, { className: "text-sm font-medium", children: "Total Clients" }), _jsx(Building2, { className: "h-4 w-4 text-muted-foreground" })] }), _jsxs(CardContent, { children: [_jsx("div", { className: "text-2xl font-bold", children: stats?.totalClients || 0 }), _jsx("p", { className: "text-xs text-muted-foreground", children: "Active workspaces" })] })] }), _jsxs(Card, { children: [_jsxs(CardHeader, { className: "flex flex-row items-center justify-between space-y-0 pb-2", children: [_jsx(CardTitle, { className: "text-sm font-medium", children: "Active Users" }), _jsx(Users, { className: "h-4 w-4 text-muted-foreground" })] }), _jsxs(CardContent, { children: [_jsx("div", { className: "text-2xl font-bold", children: stats?.activeUsers || 0 }), _jsx("p", { className: "text-xs text-muted-foreground", children: "Last 30 days" })] })] }), _jsxs(Card, { children: [_jsxs(CardHeader, { className: "flex flex-row items-center justify-between space-y-0 pb-2", children: [_jsx(CardTitle, { className: "text-sm font-medium", children: "Total Campaigns" }), _jsx(Zap, { className: "h-4 w-4 text-muted-foreground" })] }), _jsxs(CardContent, { children: [_jsx("div", { className: "text-2xl font-bold", children: stats?.totalCampaigns || 0 }), _jsx("p", { className: "text-xs text-muted-foreground", children: "All-time campaigns" })] })] }), _jsxs(Card, { children: [_jsxs(CardHeader, { className: "flex flex-row items-center justify-between space-y-0 pb-2", children: [_jsx(CardTitle, { className: "text-sm font-medium", children: "System Health" }), _jsx(Activity, { className: "h-4 w-4 text-muted-foreground" })] }), _jsxs(CardContent, { children: [_jsxs("div", { className: "flex items-center gap-2", children: [getHealthIcon(stats?.systemHealth || 'unknown'), _jsx(Badge, { className: getHealthColor(stats?.systemHealth || 'unknown'), children: stats?.systemHealth || 'Unknown' })] }), _jsx("p", { className: "text-xs text-muted-foreground mt-1", children: "Overall system status" })] })] })] }), metrics && (_jsxs(Card, { children: [_jsxs(CardHeader, { children: [_jsx(CardTitle, { children: "System Metrics" }), _jsx(CardDescription, { children: "Real-time system performance indicators" })] }), _jsx(CardContent, { children: _jsxs("div", { className: "grid gap-4 md:grid-cols-2 lg:grid-cols-5", children: [_jsxs("div", { className: "space-y-2", children: [_jsx("div", { className: "text-sm font-medium", children: "CPU Usage" }), _jsxs("div", { className: "text-2xl font-bold", children: [metrics.cpuUsage.toFixed(1), "%"] })] }), _jsxs("div", { className: "space-y-2", children: [_jsx("div", { className: "text-sm font-medium", children: "Memory" }), _jsxs("div", { className: "text-2xl font-bold", children: [metrics.memoryUsage.toFixed(1), "%"] })] }), _jsxs("div", { className: "space-y-2", children: [_jsx("div", { className: "text-sm font-medium", children: "Disk Usage" }), _jsxs("div", { className: "text-2xl font-bold", children: [metrics.diskUsage.toFixed(1), "%"] })] }), _jsxs("div", { className: "space-y-2", children: [_jsx("div", { className: "text-sm font-medium", children: "API Response" }), _jsxs("div", { className: "text-2xl font-bold", children: [metrics.apiResponseTime.toFixed(0), "ms"] })] }), _jsxs("div", { className: "space-y-2", children: [_jsx("div", { className: "text-sm font-medium", children: "Error Rate" }), _jsxs("div", { className: "text-2xl font-bold", children: [metrics.errorRate.toFixed(2), "%"] })] })] }) })] })), _jsxs(Card, { children: [_jsxs(CardHeader, { children: [_jsx(CardTitle, { children: "Clients Overview" }), _jsx(CardDescription, { children: "Recent client workspaces and their activity" })] }), _jsx(CardContent, { children: _jsx("div", { className: "space-y-4", children: clients.length === 0 ? (_jsx("p", { className: "text-center text-muted-foreground py-8", children: "No clients found" })) : (clients.slice(0, 10).map((client) => (_jsxs("div", { className: "flex items-center justify-between p-4 border rounded-lg", children: [_jsxs("div", { className: "space-y-1", children: [_jsx("div", { className: "font-medium", children: client.company_name }), _jsx("div", { className: "text-sm text-muted-foreground", children: client.domain })] }), _jsxs("div", { className: "flex items-center gap-4", children: [_jsxs("div", { className: "text-sm", children: [_jsx("span", { className: "font-medium", children: client.userCount }), " users"] }), _jsxs("div", { className: "text-sm", children: [_jsx("span", { className: "font-medium", children: client.campaignCount }), " campaigns"] }), _jsx(Badge, { variant: client.status === 'active' ? 'default' : 'secondary', children: client.status })] })] }, client.id)))) }) })] })] }));
}
