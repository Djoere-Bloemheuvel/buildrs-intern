import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Button } from '@newbuildrs/ui';
import { useTenant } from '../../contexts/TenantContext';
export const TenantErrorBanner = () => {
    const { error, clearError } = useTenant();
    if (!error)
        return null;
    return (_jsxs("div", { className: "bg-destructive/10 border border-destructive/20 text-destructive px-4 py-3 rounded-md flex items-center justify-between mb-4", children: [_jsxs("div", { className: "flex-1", children: [_jsx("p", { className: "text-sm font-medium", children: "Workspace Setup Issue" }), _jsx("p", { className: "text-sm opacity-90", children: error })] }), _jsx(Button, { variant: "ghost", size: "sm", onClick: clearError, className: "text-destructive hover:text-destructive/80", children: "Dismiss" })] }));
};
