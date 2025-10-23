import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, Button } from '@newbuildrs/ui';
import { Users, TrendingUp, BarChart3, Plus, Building2, Handshake, Mail } from 'lucide-react';
const stats = [
    {
        title: 'Total Leads',
        value: '2,450',
        description: '+20.1% from last month',
        icon: Users,
    },
    {
        title: 'Active Deals',
        value: '18',
        description: '+3 from last week',
        icon: Handshake,
    },
    {
        title: 'Companies',
        value: '127',
        description: '+12 from last month',
        icon: Building2,
    },
    {
        title: 'Conversion Rate',
        value: '12.5%',
        description: '+2.3% from last month',
        icon: TrendingUp,
    },
    {
        title: 'Revenue',
        value: '$45,231',
        description: '+15.7% from last month',
        icon: BarChart3,
    },
    {
        title: 'Email Campaigns',
        value: '24',
        description: '8 active campaigns',
        icon: Mail,
    },
];
export function Dashboard() {
    return (_jsxs("div", { className: "space-y-6", children: [_jsxs("div", { className: "flex items-center justify-between", children: [_jsxs("div", { children: [_jsx("h1", { className: "text-3xl font-bold tracking-tight", children: "Dashboard" }), _jsx("p", { className: "text-muted-foreground", children: "Welcome back! Here's what's happening with your business." })] }), _jsxs(Button, { children: [_jsx(Plus, { className: "mr-2 h-4 w-4" }), "New Campaign"] })] }), _jsx("div", { className: "grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3", children: stats.map((stat) => (_jsxs(Card, { children: [_jsxs(CardHeader, { className: "flex flex-row items-center justify-between space-y-0 pb-2", children: [_jsx(CardTitle, { className: "text-sm font-medium", children: stat.title }), _jsx(stat.icon, { className: "h-4 w-4 text-muted-foreground" })] }), _jsxs(CardContent, { children: [_jsx("div", { className: "text-2xl font-bold", children: stat.value }), _jsx("p", { className: "text-xs text-muted-foreground", children: stat.description })] })] }, stat.title))) }), _jsx("div", { className: "grid gap-4", children: _jsxs(Card, { children: [_jsxs(CardHeader, { children: [_jsx(CardTitle, { children: "Lead Engine" }), _jsx(CardDescription, { children: "Manage your leads and contacts efficiently" })] }), _jsx(CardContent, { children: _jsx(Button, { className: "w-full", variant: "outline", children: "Go to Lead Engine" }) })] }) })] }));
}
