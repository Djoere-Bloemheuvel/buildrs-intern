import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, Button, Badge, Input } from '@newbuildrs/ui';
import { Plus, FileText, Search, Filter, Eye, Edit, Send, Download, Calendar, DollarSign, Building2, User } from 'lucide-react';
const mockPropositions = [
    {
        id: 1,
        title: 'Enterprise Software Implementation',
        client: 'TechCorp Inc.',
        contact: 'John Doe',
        value: '$125,000',
        status: 'Sent',
        template: 'Enterprise Implementation',
        createdDate: '2024-01-10',
        sentDate: '2024-01-12',
        validUntil: '2024-02-12',
        description: 'Complete enterprise software implementation with training and support',
        services: ['Software License', 'Implementation', 'Training', '1-year Support'],
    },
    {
        id: 2,
        title: 'Marketing Automation Package',
        client: 'StartupXYZ',
        contact: 'Sarah Smith',
        value: '$35,000',
        status: 'Draft',
        template: 'Marketing Package',
        createdDate: '2024-01-14',
        sentDate: null,
        validUntil: '2024-03-01',
        description: 'Comprehensive marketing automation setup and optimization',
        services: ['Platform Setup', 'Campaign Creation', 'Analytics Dashboard', '6-month Support'],
    },
    {
        id: 3,
        title: 'Cloud Migration Services',
        client: 'Enterprise Ltd.',
        contact: 'Mike Johnson',
        value: '$85,000',
        status: 'Accepted',
        template: 'Cloud Services',
        createdDate: '2024-01-08',
        sentDate: '2024-01-09',
        validUntil: '2024-02-08',
        description: 'Full cloud infrastructure migration with security and optimization',
        services: ['Assessment', 'Migration', 'Security Setup', 'Performance Optimization'],
    },
    {
        id: 4,
        title: 'CRM Customization Project',
        client: 'Innovation Hub',
        contact: 'Lisa Chen',
        value: '$22,500',
        status: 'Under Review',
        template: 'CRM Services',
        createdDate: '2024-01-13',
        sentDate: '2024-01-15',
        validUntil: '2024-02-15',
        description: 'Custom CRM development with third-party integrations',
        services: ['Custom Development', 'API Integrations', 'Data Migration', 'User Training'],
    },
    {
        id: 5,
        title: 'Digital Transformation Consulting',
        client: 'Future Tech',
        contact: 'David Wilson',
        value: '$95,000',
        status: 'Negotiation',
        template: 'Consulting Services',
        createdDate: '2024-01-05',
        sentDate: '2024-01-07',
        validUntil: '2024-02-07',
        description: 'Strategic digital transformation roadmap and implementation',
        services: ['Strategic Planning', 'Technology Assessment', 'Implementation Roadmap', 'Change Management'],
    },
];
const getStatusColor = (status) => {
    switch (status) {
        case 'Draft':
            return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300';
        case 'Sent':
            return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300';
        case 'Under Review':
            return 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300';
        case 'Negotiation':
            return 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300';
        case 'Accepted':
            return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300';
        case 'Rejected':
            return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300';
        case 'Expired':
            return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300';
        default:
            return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300';
    }
};
const isExpiringSoon = (validUntil) => {
    const expiryDate = new Date(validUntil);
    const today = new Date();
    const diffTime = expiryDate.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays <= 7 && diffDays > 0;
};
export function PropositionsPage() {
    const totalValue = mockPropositions.reduce((sum, prop) => sum + parseFloat(prop.value.replace('$', '').replace(',', '')), 0);
    const acceptedValue = mockPropositions
        .filter(prop => prop.status === 'Accepted')
        .reduce((sum, prop) => sum + parseFloat(prop.value.replace('$', '').replace(',', '')), 0);
    return (_jsxs("div", { className: "space-y-6", children: [_jsxs("div", { className: "flex items-center justify-between", children: [_jsxs("div", { children: [_jsx("h1", { className: "text-3xl font-bold tracking-tight", children: "Propositions" }), _jsx("p", { className: "text-muted-foreground", children: "Create, manage, and track your business proposals" })] }), _jsxs(Button, { children: [_jsx(Plus, { className: "mr-2 h-4 w-4" }), "Add New Proposition"] })] }), _jsxs("div", { className: "grid gap-4 md:grid-cols-2 lg:grid-cols-4", children: [_jsxs(Card, { children: [_jsxs(CardHeader, { className: "flex flex-row items-center justify-between space-y-0 pb-2", children: [_jsx(CardTitle, { className: "text-sm font-medium", children: "Total Proposals" }), _jsx(FileText, { className: "h-4 w-4 text-muted-foreground" })] }), _jsxs(CardContent, { children: [_jsx("div", { className: "text-2xl font-bold", children: mockPropositions.length }), _jsxs("p", { className: "text-xs text-muted-foreground", children: [mockPropositions.filter(p => p.status === 'Sent' || p.status === 'Under Review').length, " pending review"] })] })] }), _jsxs(Card, { children: [_jsxs(CardHeader, { className: "flex flex-row items-center justify-between space-y-0 pb-2", children: [_jsx(CardTitle, { className: "text-sm font-medium", children: "Total Value" }), _jsx(DollarSign, { className: "h-4 w-4 text-muted-foreground" })] }), _jsxs(CardContent, { children: [_jsxs("div", { className: "text-2xl font-bold", children: ["$", totalValue.toLocaleString()] }), _jsx("p", { className: "text-xs text-muted-foreground", children: "All proposals combined" })] })] }), _jsxs(Card, { children: [_jsxs(CardHeader, { className: "flex flex-row items-center justify-between space-y-0 pb-2", children: [_jsx(CardTitle, { className: "text-sm font-medium", children: "Accepted Value" }), _jsx(DollarSign, { className: "h-4 w-4 text-muted-foreground" })] }), _jsxs(CardContent, { children: [_jsxs("div", { className: "text-2xl font-bold", children: ["$", acceptedValue.toLocaleString()] }), _jsxs("p", { className: "text-xs text-muted-foreground", children: [mockPropositions.filter(p => p.status === 'Accepted').length, " accepted proposals"] })] })] }), _jsxs(Card, { children: [_jsxs(CardHeader, { className: "flex flex-row items-center justify-between space-y-0 pb-2", children: [_jsx(CardTitle, { className: "text-sm font-medium", children: "Win Rate" }), _jsx(Building2, { className: "h-4 w-4 text-muted-foreground" })] }), _jsxs(CardContent, { children: [_jsxs("div", { className: "text-2xl font-bold", children: [Math.round((mockPropositions.filter(p => p.status === 'Accepted').length / mockPropositions.length) * 100), "%"] }), _jsx("p", { className: "text-xs text-muted-foreground", children: "Acceptance rate" })] })] })] }), _jsxs("div", { className: "flex items-center space-x-4", children: [_jsx("div", { className: "flex-1", children: _jsxs("div", { className: "relative", children: [_jsx(Search, { className: "absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" }), _jsx(Input, { placeholder: "Search proposals...", className: "pl-10" })] }) }), _jsxs(Button, { variant: "outline", children: [_jsx(Filter, { className: "mr-2 h-4 w-4" }), "Filter by Status"] }), _jsxs(Button, { variant: "outline", children: [_jsx(Filter, { className: "mr-2 h-4 w-4" }), "Filter by Client"] })] }), _jsx("div", { className: "grid gap-4", children: mockPropositions.map((proposition) => (_jsxs(Card, { className: "hover:shadow-md transition-shadow", children: [_jsx(CardHeader, { children: _jsxs("div", { className: "flex items-start justify-between", children: [_jsxs("div", { className: "space-y-1 flex-1", children: [_jsxs("div", { className: "flex items-center gap-2", children: [_jsx(FileText, { className: "h-5 w-5 text-muted-foreground" }), _jsx(CardTitle, { className: "text-lg", children: proposition.title }), isExpiringSoon(proposition.validUntil) && (_jsx(Badge, { variant: "destructive", className: "text-xs", children: "Expires Soon" }))] }), _jsx(CardDescription, { children: proposition.description }), _jsxs("div", { className: "flex items-center gap-4 text-sm text-muted-foreground", children: [_jsxs("div", { className: "flex items-center gap-1", children: [_jsx(Building2, { className: "h-4 w-4" }), proposition.client] }), _jsxs("div", { className: "flex items-center gap-1", children: [_jsx(User, { className: "h-4 w-4" }), proposition.contact] }), _jsxs("div", { className: "flex items-center gap-1", children: [_jsx(Calendar, { className: "h-4 w-4" }), "Valid until ", proposition.validUntil] })] })] }), _jsxs("div", { className: "text-right space-y-2", children: [_jsx("div", { className: "text-2xl font-bold", children: proposition.value }), _jsx(Badge, { className: getStatusColor(proposition.status), children: proposition.status })] })] }) }), _jsxs(CardContent, { children: [_jsxs("div", { className: "grid grid-cols-2 md:grid-cols-4 gap-4 mb-4", children: [_jsxs("div", { className: "space-y-1", children: [_jsx("div", { className: "text-sm text-muted-foreground", children: "Template" }), _jsx("div", { className: "font-medium", children: proposition.template })] }), _jsxs("div", { className: "space-y-1", children: [_jsx("div", { className: "text-sm text-muted-foreground", children: "Created" }), _jsx("div", { className: "font-medium", children: proposition.createdDate })] }), _jsxs("div", { className: "space-y-1", children: [_jsx("div", { className: "text-sm text-muted-foreground", children: "Sent Date" }), _jsx("div", { className: "font-medium", children: proposition.sentDate || 'Not sent' })] }), _jsxs("div", { className: "space-y-1", children: [_jsx("div", { className: "text-sm text-muted-foreground", children: "Valid Until" }), _jsx("div", { className: "font-medium", children: proposition.validUntil })] })] }), _jsxs("div", { className: "space-y-2 mb-4", children: [_jsx("div", { className: "text-sm text-muted-foreground", children: "Services Included" }), _jsx("div", { className: "flex flex-wrap gap-2", children: proposition.services.map((service, index) => (_jsx(Badge, { variant: "secondary", children: service }, index))) })] }), _jsxs("div", { className: "flex gap-2", children: [_jsxs(Button, { size: "sm", variant: "outline", children: [_jsx(Eye, { className: "mr-2 h-4 w-4" }), "Preview"] }), _jsxs(Button, { size: "sm", variant: "outline", children: [_jsx(Edit, { className: "mr-2 h-4 w-4" }), "Edit"] }), _jsxs(Button, { size: "sm", variant: "outline", children: [_jsx(Download, { className: "mr-2 h-4 w-4" }), "Download PDF"] }), proposition.status === 'Draft' ? (_jsxs(Button, { size: "sm", children: [_jsx(Send, { className: "mr-2 h-4 w-4" }), "Send Proposal"] })) : (_jsxs(Button, { size: "sm", children: [_jsx(Send, { className: "mr-2 h-4 w-4" }), "Resend"] }))] })] })] }, proposition.id))) })] }));
}
