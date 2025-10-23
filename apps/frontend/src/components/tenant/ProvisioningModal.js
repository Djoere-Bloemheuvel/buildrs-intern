import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { Button, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, Input, Label } from '@newbuildrs/ui';
import { tenantService } from '../../services/tenant';
export const ProvisioningModal = ({ userId, onComplete }) => {
    const [companyName, setCompanyName] = useState('');
    const [domain, setDomain] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!companyName.trim()) {
            setError('Company name is required');
            return;
        }
        if (!domain.trim()) {
            setError('Domain is required');
            return;
        }
        setLoading(true);
        setError(null);
        try {
            const client = await tenantService.provisionDefaultClient(userId, companyName.trim(), domain.trim());
            if (client) {
                onComplete();
            }
            else {
                setError('Failed to create organization. Please try again.');
            }
        }
        catch (err) {
            setError(err.message || 'An error occurred while setting up your organization.');
        }
        finally {
            setLoading(false);
        }
    };
    return (_jsx(Dialog, { open: true, children: _jsxs(DialogContent, { className: "sm:max-w-md", onInteractOutside: (e) => e.preventDefault(), children: [_jsxs(DialogHeader, { children: [_jsx(DialogTitle, { children: "Welcome to Buildrs!" }), _jsx(DialogDescription, { children: "Let's get you started by creating your organization. You can always change this later in settings." })] }), _jsxs("form", { onSubmit: handleSubmit, children: [_jsxs("div", { className: "space-y-4 py-4", children: [_jsxs("div", { className: "space-y-2", children: [_jsx(Label, { htmlFor: "company", children: "Organization Name" }), _jsx(Input, { id: "company", type: "text", value: companyName, onChange: (e) => setCompanyName(e.target.value), placeholder: "Enter your company or organization name", required: true, disabled: loading })] }), _jsxs("div", { className: "space-y-2", children: [_jsx(Label, { htmlFor: "domain", children: "Domain" }), _jsx(Input, { id: "domain", type: "text", value: domain, onChange: (e) => setDomain(e.target.value), placeholder: "example.com", required: true, disabled: loading }), _jsx("p", { className: "text-xs text-muted-foreground", children: "Enter your company's website domain (e.g., google.com, buildrs.ai)" })] }), error && (_jsx("div", { className: "text-sm text-destructive", children: error }))] }), _jsx(DialogFooter, { children: _jsx(Button, { type: "submit", disabled: loading || !companyName.trim() || !domain.trim(), children: loading ? 'Creating...' : 'Create Organization' }) })] })] }) }));
};
