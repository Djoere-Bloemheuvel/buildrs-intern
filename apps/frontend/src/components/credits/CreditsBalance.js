import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Mail, Users, AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from '@newbuildrs/ui';
import { useCredits } from '../../hooks/useCredits';
export function CreditsBalance() {
    const { credits, refresh, isLowBalance, formatNumber, isLoading, hasError } = useCredits();
    if (isLoading && !credits.lastUpdated) {
        return (_jsxs("div", { className: "flex items-center gap-2 px-3 py-1.5 rounded-lg bg-muted/50", children: [_jsx(RefreshCw, { className: "h-4 w-4 animate-spin text-muted-foreground" }), _jsx("span", { className: "text-sm text-muted-foreground", children: "Loading..." })] }));
    }
    if (hasError) {
        return (_jsxs("div", { className: "flex items-center gap-2 px-3 py-1.5 rounded-lg bg-destructive/10 border border-destructive/20", children: [_jsx(AlertTriangle, { className: "h-4 w-4 text-destructive" }), _jsx(Button, { variant: "ghost", size: "sm", onClick: refresh, className: "text-xs text-destructive hover:text-destructive p-0 h-auto", children: "Retry" })] }));
    }
    return (_jsxs("div", { className: "flex items-center gap-3", children: [_jsxs("div", { className: `
        flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors
        ${isLowBalance(credits.email, 'email')
                    ? 'bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800'
                    : 'bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800'}
      `, children: [_jsx(Mail, { className: `h-4 w-4 ${isLowBalance(credits.email, 'email')
                            ? 'text-orange-600 dark:text-orange-400'
                            : 'text-blue-600 dark:text-blue-400'}` }), _jsx("span", { className: `text-sm font-semibold ${isLowBalance(credits.email, 'email')
                            ? 'text-orange-900 dark:text-orange-100'
                            : 'text-blue-900 dark:text-blue-100'}`, children: formatNumber(credits.email) }), isLowBalance(credits.email, 'email') && (_jsx(AlertTriangle, { className: "h-3 w-3 text-orange-500" }))] }), _jsxs("div", { className: `
        flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors
        ${isLowBalance(credits.lead_conversion, 'lead_conversion')
                    ? 'bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800'
                    : 'bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800'}
      `, children: [_jsx(Users, { className: `h-4 w-4 ${isLowBalance(credits.lead_conversion, 'lead_conversion')
                            ? 'text-orange-600 dark:text-orange-400'
                            : 'text-green-600 dark:text-green-400'}` }), _jsx("span", { className: `text-sm font-semibold ${isLowBalance(credits.lead_conversion, 'lead_conversion')
                            ? 'text-orange-900 dark:text-orange-100'
                            : 'text-green-900 dark:text-green-100'}`, children: formatNumber(credits.lead_conversion) }), isLowBalance(credits.lead_conversion, 'lead_conversion') && (_jsx(AlertTriangle, { className: "h-3 w-3 text-orange-500" }))] }), _jsx(Button, { variant: "ghost", size: "sm", onClick: refresh, disabled: isLoading, className: "h-8 w-8 p-0 hover:bg-muted", title: "Refresh credits balance", children: _jsx(RefreshCw, { className: `h-4 w-4 ${isLoading ? 'animate-spin' : ''}` }) })] }));
}
