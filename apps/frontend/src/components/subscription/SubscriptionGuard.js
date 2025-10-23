import { Fragment as _Fragment, jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { AlertTriangle, Crown, Zap, ArrowRight } from 'lucide-react';
import { Button, Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@newbuildrs/ui';
import { useSubscriptionContext } from '../../contexts/SubscriptionContext';
export function SubscriptionGuard({ action, quantity = 1, children, fallback, onUpgradeNeeded }) {
    const { canPerformAction, subscription } = useSubscriptionContext();
    const [showUpgradeDialog, setShowUpgradeDialog] = useState(false);
    const actionCheck = canPerformAction(action, quantity);
    // If action is allowed, render children normally
    if (actionCheck.allowed) {
        return _jsx(_Fragment, { children: children });
    }
    // If no subscription at all, show upgrade needed
    if (!subscription?.subscription) {
        return (_jsx("div", { className: "opacity-50 pointer-events-none", children: fallback || children }));
    }
    // If action requires upgrade, show disabled state with upgrade option
    if (actionCheck.requiresUpgrade) {
        return (_jsxs(_Fragment, { children: [_jsxs("div", { className: "relative", children: [_jsx("div", { className: "opacity-50 pointer-events-none", children: fallback || children }), _jsxs(Button, { variant: "outline", size: "sm", onClick: () => setShowUpgradeDialog(true), className: "absolute inset-0 opacity-0 hover:opacity-100 transition-opacity bg-gradient-to-r from-orange-500 to-red-500 text-white border-none", children: [_jsx(Crown, { className: "h-4 w-4 mr-2" }), "Upgrade Required"] })] }), _jsx(UpgradeDialog, { open: showUpgradeDialog, onOpenChange: setShowUpgradeDialog, reason: actionCheck.reason, currentPlan: subscription.subscription.plan.display_name, onUpgrade: () => {
                        setShowUpgradeDialog(false);
                        onUpgradeNeeded?.();
                    } })] }));
    }
    return _jsx(_Fragment, { children: fallback || children });
}
function UpgradeDialog({ open, onOpenChange, reason, currentPlan, onUpgrade }) {
    return (_jsx(Dialog, { open: open, onOpenChange: onOpenChange, children: _jsxs(DialogContent, { className: "max-w-md", children: [_jsx(DialogHeader, { children: _jsxs(DialogTitle, { className: "flex items-center gap-2", children: [_jsx(Crown, { className: "h-5 w-5 text-primary" }), "Upgrade Required"] }) }), _jsxs("div", { className: "space-y-4", children: [_jsx("div", { className: "bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800 rounded-lg p-4", children: _jsxs("div", { className: "flex items-start gap-2", children: [_jsx(AlertTriangle, { className: "h-4 w-4 text-orange-600 dark:text-orange-400 flex-shrink-0 mt-0.5" }), _jsxs("div", { className: "text-sm", children: [_jsx("p", { className: "text-orange-900 dark:text-orange-100 font-medium", children: "Plan Limit Reached" }), _jsx("p", { className: "text-orange-700 dark:text-orange-300 mt-1", children: reason })] })] }) }), _jsxs("div", { className: "text-center py-4", children: [_jsxs("p", { className: "text-sm text-muted-foreground", children: ["You're currently on the", ' ', _jsx("span", { className: "font-semibold text-foreground", children: currentPlan }), " plan"] }), _jsx("p", { className: "text-xs text-muted-foreground mt-1", children: "Upgrade to unlock more features and higher limits" })] }), _jsxs("div", { className: "bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 rounded-lg p-4 border border-blue-200 dark:border-blue-800", children: [_jsxs("div", { className: "flex items-center gap-2 mb-2", children: [_jsx(Zap, { className: "h-4 w-4 text-blue-600 dark:text-blue-400" }), _jsx("span", { className: "text-sm font-medium text-blue-900 dark:text-blue-100", children: "Unlock with Upgrade" })] }), _jsxs("ul", { className: "text-xs text-blue-700 dark:text-blue-300 space-y-1", children: [_jsx("li", { children: "\u2022 Higher credit limits" }), _jsx("li", { children: "\u2022 Advanced features" }), _jsx("li", { children: "\u2022 Priority support" }), _jsx("li", { children: "\u2022 Better performance" })] })] })] }), _jsxs(DialogFooter, { className: "gap-2", children: [_jsx(Button, { variant: "outline", onClick: () => onOpenChange(false), children: "Maybe Later" }), _jsxs(Button, { onClick: onUpgrade, className: "bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white", children: ["View Plans", _jsx(ArrowRight, { className: "h-4 w-4 ml-2" })] })] })] }) }));
}
export function ActionLimiter({ action, quantity = 1, children, onUpgradeNeeded }) {
    const { canPerformAction } = useSubscriptionContext();
    const [showUpgradeDialog, setShowUpgradeDialog] = useState(false);
    const actionCheck = canPerformAction(action, quantity);
    const handleAttempt = () => {
        if (!actionCheck.allowed && actionCheck.requiresUpgrade) {
            setShowUpgradeDialog(true);
        }
    };
    return (_jsxs(_Fragment, { children: [children({
                canPerform: actionCheck.allowed,
                reason: actionCheck.reason,
                onAttempt: handleAttempt
            }), showUpgradeDialog && (_jsx(UpgradeDialog, { open: showUpgradeDialog, onOpenChange: setShowUpgradeDialog, reason: actionCheck.reason || 'Upgrade needed', currentPlan: "Current Plan" // This should come from context
                , onUpgrade: () => {
                    setShowUpgradeDialog(false);
                    onUpgradeNeeded?.();
                } }))] }));
}
