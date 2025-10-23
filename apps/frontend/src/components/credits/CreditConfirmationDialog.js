import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { Button, Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@newbuildrs/ui';
import { Mail, Users, AlertTriangle, Coins } from 'lucide-react';
import { useCredits } from '../../hooks/useCredits';
export function CreditConfirmationDialog({ open, onOpenChange, onConfirm, creditType, creditAmount, actionDescription, itemDescription, bulkCount }) {
    const { credits, isLowBalance, formatNumber } = useCredits();
    const [confirming, setConfirming] = useState(false);
    const currentBalance = creditType === 'email' ? credits.email : credits.lead_conversion;
    const totalCost = creditAmount * (bulkCount || 1);
    const remainingBalance = currentBalance - totalCost;
    const hasInsufficientCredits = remainingBalance < 0;
    const willBeLowBalance = !hasInsufficientCredits && isLowBalance(remainingBalance, creditType);
    const handleConfirm = async () => {
        if (hasInsufficientCredits)
            return;
        setConfirming(true);
        try {
            await onConfirm();
            onOpenChange(false);
        }
        finally {
            setConfirming(false);
        }
    };
    const getCreditIcon = () => {
        return creditType === 'email' ? Mail : Users;
    };
    const getCreditName = () => {
        return creditType === 'email' ? 'Email' : 'Lead Conversie';
    };
    const getCreditColor = () => {
        if (hasInsufficientCredits)
            return 'text-red-600 dark:text-red-400';
        if (willBeLowBalance)
            return 'text-orange-600 dark:text-orange-400';
        return creditType === 'email' ? 'text-blue-600 dark:text-blue-400' : 'text-green-600 dark:text-green-400';
    };
    const getBgColor = () => {
        if (hasInsufficientCredits)
            return 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800';
        if (willBeLowBalance)
            return 'bg-orange-50 dark:bg-orange-900/20 border-orange-200 dark:border-orange-800';
        return creditType === 'email'
            ? 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800'
            : 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800';
    };
    const CreditIcon = getCreditIcon();
    return (_jsx(Dialog, { open: open, onOpenChange: onOpenChange, children: _jsxs(DialogContent, { className: "max-w-md", children: [_jsxs(DialogHeader, { children: [_jsxs(DialogTitle, { className: "flex items-center gap-2", children: [_jsx(Coins, { className: "h-5 w-5 text-primary" }), "Credits Vereist"] }), _jsx(DialogDescription, { children: actionDescription })] }), _jsxs("div", { className: "space-y-4", children: [_jsx("div", { className: "text-center", children: _jsxs("p", { className: "text-sm text-muted-foreground", children: [actionDescription, itemDescription && (_jsx("span", { className: "block mt-1 font-medium text-foreground", children: itemDescription })), bulkCount && bulkCount > 1 && (_jsxs("span", { className: "block mt-1 font-medium text-foreground", children: [bulkCount, " items"] }))] }) }), _jsx("div", { className: `p-4 rounded-lg border ${getBgColor()}`, children: _jsxs("div", { className: "flex items-center justify-between", children: [_jsxs("div", { className: "flex items-center gap-2", children: [_jsx(CreditIcon, { className: `h-4 w-4 ${getCreditColor()}` }), _jsxs("span", { className: "text-sm font-medium text-foreground", children: [getCreditName(), " Credits"] })] }), _jsxs("div", { className: "text-right", children: [_jsxs("div", { className: `text-sm font-semibold ${getCreditColor()}`, children: ["-", formatNumber(totalCost)] }), bulkCount && bulkCount > 1 && (_jsxs("div", { className: "text-xs text-muted-foreground", children: [creditAmount, " \u00D7 ", bulkCount] }))] })] }) }), _jsxs("div", { className: "space-y-2", children: [_jsxs("div", { className: "flex justify-between items-center text-sm", children: [_jsx("span", { className: "text-muted-foreground", children: "Huidige balans:" }), _jsx("span", { className: "font-medium", children: formatNumber(currentBalance) })] }), _jsxs("div", { className: "flex justify-between items-center text-sm", children: [_jsx("span", { className: "text-muted-foreground", children: "Na deze actie:" }), _jsx("span", { className: `font-medium ${hasInsufficientCredits
                                                ? 'text-red-600 dark:text-red-400'
                                                : willBeLowBalance
                                                    ? 'text-orange-600 dark:text-orange-400'
                                                    : 'text-foreground'}`, children: hasInsufficientCredits ? 'Onvoldoende credits' : formatNumber(remainingBalance) })] })] }), hasInsufficientCredits && (_jsxs("div", { className: "flex items-start gap-2 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg", children: [_jsx(AlertTriangle, { className: "h-4 w-4 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" }), _jsxs("div", { className: "text-sm", children: [_jsx("p", { className: "text-red-900 dark:text-red-100 font-medium", children: "Onvoldoende credits" }), _jsxs("p", { className: "text-red-700 dark:text-red-300 mt-1", children: ["Je hebt ", formatNumber(Math.abs(remainingBalance)), " extra ", getCreditName().toLowerCase(), " credits nodig."] })] })] })), willBeLowBalance && !hasInsufficientCredits && (_jsxs("div", { className: "flex items-start gap-2 p-3 bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800 rounded-lg", children: [_jsx(AlertTriangle, { className: "h-4 w-4 text-orange-600 dark:text-orange-400 flex-shrink-0 mt-0.5" }), _jsxs("div", { className: "text-sm", children: [_jsx("p", { className: "text-orange-900 dark:text-orange-100 font-medium", children: "Lage credits balans waarschuwing" }), _jsxs("p", { className: "text-orange-700 dark:text-orange-300 mt-1", children: ["Na deze actie heb je nog maar ", formatNumber(remainingBalance), " credits over. Overweeg om credits bij te vullen."] })] })] }))] }), _jsxs(DialogFooter, { className: "gap-2", children: [_jsx(Button, { variant: "outline", onClick: () => onOpenChange(false), disabled: confirming, children: "Annuleren" }), _jsx(Button, { onClick: handleConfirm, disabled: hasInsufficientCredits || confirming, className: hasInsufficientCredits
                                ? 'opacity-50 cursor-not-allowed'
                                : willBeLowBalance
                                    ? 'bg-orange-600 hover:bg-orange-700'
                                    : '', children: confirming ? (_jsxs("div", { className: "flex items-center gap-2", children: [_jsx("div", { className: "w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" }), "Bevestigen..."] })) : hasInsufficientCredits ? ('Onvoldoende Credits') : ('Bevestigen & Uitvoeren') })] })] }) }));
}
