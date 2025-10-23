import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { CreditCard, Crown, Mail, Users, Zap, ArrowRight, CheckCircle, AlertTriangle } from 'lucide-react';
import { Button, Card } from '@newbuildrs/ui';
import { useSubscriptionContext } from '../../contexts/SubscriptionContext';
export function BillingDashboard() {
    const { subscription, availablePlans, isLoading } = useSubscriptionContext();
    const [selectedBillingCycle, setSelectedBillingCycle] = useState('monthly');
    if (isLoading) {
        return (_jsx("div", { className: "p-8 space-y-6", children: _jsxs("div", { className: "animate-pulse", children: [_jsx("div", { className: "h-8 bg-gray-200 rounded w-64 mb-4" }), _jsx("div", { className: "grid grid-cols-1 md:grid-cols-3 gap-6", children: [1, 2, 3].map(i => (_jsx("div", { className: "h-48 bg-gray-200 rounded" }, i))) })] }) }));
    }
    return (_jsxs("div", { className: "p-8 space-y-8 max-w-7xl mx-auto", children: [_jsxs("div", { children: [_jsx("h1", { className: "text-3xl font-bold text-foreground", children: "Billing & Subscription" }), _jsx("p", { className: "text-muted-foreground mt-2", children: "Manage your subscription, monitor usage, and upgrade your plan" })] }), subscription?.subscription && (_jsx(Card, { className: "p-6", children: _jsxs("div", { className: "flex items-center justify-between", children: [_jsxs("div", { className: "flex items-center gap-4", children: [_jsx("div", { className: "w-12 h-12 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center", children: _jsx(Crown, { className: "h-6 w-6 text-white" }) }), _jsxs("div", { children: [_jsx("h2", { className: "text-xl font-semibold text-foreground", children: subscription.subscription.plan.display_name }), _jsxs("p", { className: "text-sm text-muted-foreground", children: ["\u20AC", subscription.subscription.price, "/", subscription.subscription.plan.billing_interval, subscription.subscription.status === 'trialing' && (_jsx("span", { className: "ml-2 text-blue-600 font-medium", children: "\u2022 Free Trial" }))] })] })] }), _jsxs("div", { className: "text-right", children: [_jsxs("div", { className: "flex items-center gap-2 mb-1", children: [_jsx("div", { className: `w-2 h-2 rounded-full ${subscription.subscription.status === 'active' ? 'bg-green-500' :
                                                subscription.subscription.status === 'trialing' ? 'bg-blue-500' :
                                                    'bg-orange-500'}` }), _jsx("span", { className: "text-sm font-medium capitalize", children: subscription.subscription.status })] }), _jsxs("p", { className: "text-xs text-muted-foreground", children: ["Renews ", new Date(subscription.subscription.current_period_end).toLocaleDateString()] })] })] }) })), subscription && (_jsxs("div", { className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6", children: [_jsx(UsageCard, { title: "Email Credits", used: subscription.creditAllocation?.email_credits_used || 0, total: subscription.creditAllocation?.email_credits_total || 0, icon: Mail, color: "blue", percentage: subscription.percentUsed.emailCredits }), _jsx(UsageCard, { title: "Lead Credits", used: subscription.creditAllocation?.lead_credits_used || 0, total: subscription.creditAllocation?.lead_credits_total || 0, icon: Users, color: "green", percentage: subscription.percentUsed.leadCredits }), _jsx(UsageCard, { title: "Active Campaigns", used: subscription.usageLimits?.current_campaigns || 0, total: subscription.usageLimits?.max_campaigns, icon: Zap, color: "purple", percentage: subscription.percentUsed.campaigns }), _jsx(UsageCard, { title: "Team Members", used: subscription.usageLimits?.current_team_members || 1, total: subscription.usageLimits?.max_team_members || 1, icon: Users, color: "orange", percentage: Math.round((subscription.usageLimits?.current_team_members || 1) / (subscription.usageLimits?.max_team_members || 1) * 100) })] })), _jsx("div", { className: "flex items-center justify-center", children: _jsxs("div", { className: "bg-muted rounded-lg p-1 flex", children: [_jsx("button", { onClick: () => setSelectedBillingCycle('monthly'), className: `px-6 py-2 rounded-md text-sm font-medium transition-colors ${selectedBillingCycle === 'monthly'
                                ? 'bg-background text-foreground shadow-sm'
                                : 'text-muted-foreground hover:text-foreground'}`, children: "Monthly" }), _jsxs("button", { onClick: () => setSelectedBillingCycle('annual'), className: `px-6 py-2 rounded-md text-sm font-medium transition-colors ${selectedBillingCycle === 'annual'
                                ? 'bg-background text-foreground shadow-sm'
                                : 'text-muted-foreground hover:text-foreground'}`, children: ["Annual", _jsx("span", { className: "ml-1 text-xs bg-green-100 text-green-800 px-1.5 py-0.5 rounded", children: "Save 20%" })] })] }) }), _jsxs("div", { children: [_jsx("h2", { className: "text-2xl font-bold text-foreground mb-6", children: "Choose Your Plan" }), _jsx("div", { className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6", children: availablePlans.map((plan) => (_jsx(PlanCard, { plan: plan, billingCycle: selectedBillingCycle, isCurrentPlan: subscription?.subscription?.plan.id === plan.id, isPopular: plan.name === 'professional' }, plan.id))) })] }), _jsxs(Card, { className: "p-6", children: [_jsx("h3", { className: "text-xl font-semibold text-foreground mb-6", children: "Feature Comparison" }), _jsx(FeatureComparison, { plans: availablePlans })] }), _jsxs(Card, { className: "p-6", children: [_jsx("h3", { className: "text-xl font-semibold text-foreground mb-6", children: "Billing History" }), _jsx(BillingHistory, {})] })] }));
}
function UsageCard({ title, used, total, icon: Icon, color, percentage }) {
    const colorClasses = {
        blue: 'from-blue-500 to-blue-600',
        green: 'from-green-500 to-green-600',
        purple: 'from-purple-500 to-purple-600',
        orange: 'from-orange-500 to-orange-600'
    };
    const isWarning = percentage > 80;
    const isCritical = percentage > 95;
    return (_jsxs(Card, { className: "p-6", children: [_jsxs("div", { className: "flex items-center justify-between mb-4", children: [_jsx("div", { className: `w-10 h-10 rounded-lg bg-gradient-to-br ${colorClasses[color]} flex items-center justify-center`, children: _jsx(Icon, { className: "h-5 w-5 text-white" }) }), (isWarning || isCritical) && (_jsx(AlertTriangle, { className: `h-4 w-4 ${isCritical ? 'text-red-500' : 'text-orange-500'}` }))] }), _jsxs("div", { children: [_jsx("h3", { className: "text-sm font-medium text-muted-foreground mb-1", children: title }), _jsxs("div", { className: "flex items-baseline gap-2", children: [_jsx("span", { className: "text-2xl font-bold text-foreground", children: used.toLocaleString() }), total && (_jsxs("span", { className: "text-sm text-muted-foreground", children: ["/ ", total === null ? '∞' : total.toLocaleString()] }))] }), total && (_jsxs("div", { className: "mt-3", children: [_jsx("div", { className: "flex justify-between text-xs text-muted-foreground mb-1", children: _jsxs("span", { children: [percentage, "% used"] }) }), _jsx("div", { className: "w-full bg-muted rounded-full h-2", children: _jsx("div", { className: `h-2 rounded-full transition-all bg-gradient-to-r ${colorClasses[color]} ${isCritical ? 'from-red-500 to-red-600' :
                                        isWarning ? 'from-orange-500 to-orange-600' :
                                            colorClasses[color]}`, style: { width: `${Math.min(percentage, 100)}%` } }) })] }))] })] }));
}
function PlanCard({ plan, billingCycle, isCurrentPlan, isPopular }) {
    const isOneTime = plan.billing_interval === 'one-time';
    const isPilot = plan.metadata?.pilot_package;
    const validDays = plan.metadata?.valid_days;
    // For one-time payments, always show the original price
    const price = isOneTime ? plan.price : (billingCycle === 'annual' ? plan.price * 12 * 0.8 : plan.price);
    const displayPrice = isOneTime ? plan.price : (billingCycle === 'annual' ? price / 12 : price);
    return (_jsxs(Card, { className: `p-6 relative ${isPopular || isPilot ? 'border-primary shadow-lg' : ''} ${isCurrentPlan ? 'bg-primary/5' : ''} ${isPilot ? 'bg-gradient-to-br from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20' : ''}`, children: [isPilot && (_jsx("div", { className: "absolute -top-3 left-1/2 transform -translate-x-1/2", children: _jsx("span", { className: "bg-gradient-to-r from-blue-500 to-purple-600 text-white text-xs font-medium px-3 py-1 rounded-full", children: "\uD83D\uDE80 Try First" }) })), isPopular && !isPilot && (_jsx("div", { className: "absolute -top-3 left-1/2 transform -translate-x-1/2", children: _jsx("span", { className: "bg-primary text-primary-foreground text-xs font-medium px-3 py-1 rounded-full", children: "Most Popular" }) })), isCurrentPlan && (_jsx("div", { className: "absolute -top-3 right-4", children: _jsx("span", { className: "bg-green-500 text-white text-xs font-medium px-3 py-1 rounded-full", children: "Current Plan" }) })), _jsxs("div", { className: "text-center mb-6", children: [_jsx("h3", { className: "text-xl font-bold text-foreground mb-2", children: plan.display_name }), _jsxs("div", { className: "mb-2", children: [_jsxs("span", { className: "text-3xl font-bold text-foreground", children: ["\u20AC", displayPrice.toFixed(2)] }), _jsx("span", { className: "text-muted-foreground", children: isOneTime ? ' one-time' : `/${billingCycle === 'annual' ? 'mo' : plan.billing_interval}` })] }), isOneTime && validDays && (_jsxs("p", { className: "text-sm text-blue-600 font-medium", children: ["Valid for ", validDays, " days"] })), !isOneTime && billingCycle === 'annual' && plan.price > 0 && (_jsxs("p", { className: "text-sm text-green-600 font-medium", children: ["Save \u20AC", ((plan.price * 12) - (plan.price * 12 * 0.8)).toFixed(2), " per year"] })), plan.description && (_jsx("p", { className: "text-sm text-muted-foreground mt-2", children: plan.description }))] }), _jsxs("div", { className: "space-y-3 mb-6", children: [_jsxs("div", { className: "flex items-center justify-between", children: [_jsx("span", { className: "text-sm text-muted-foreground", children: "Email Credits" }), _jsx("span", { className: "text-sm font-medium text-foreground", children: plan.email_credits_per_period.toLocaleString() })] }), _jsxs("div", { className: "flex items-center justify-between", children: [_jsx("span", { className: "text-sm text-muted-foreground", children: "Lead Credits" }), _jsx("span", { className: "text-sm font-medium text-foreground", children: plan.lead_credits_per_period.toLocaleString() })] }), _jsxs("div", { className: "flex items-center justify-between", children: [_jsx("span", { className: "text-sm text-muted-foreground", children: "Campaigns" }), _jsx("span", { className: "text-sm font-medium text-foreground", children: plan.max_campaigns === null ? 'Unlimited' : plan.max_campaigns })] }), _jsxs("div", { className: "flex items-center justify-between", children: [_jsx("span", { className: "text-sm text-muted-foreground", children: "Team Members" }), _jsx("span", { className: "text-sm font-medium text-foreground", children: plan.max_team_members })] })] }), _jsxs(Button, { className: `w-full ${isCurrentPlan ? 'opacity-50 cursor-not-allowed' : ''} ${isPilot ? 'bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700' : ''}`, disabled: isCurrentPlan, variant: isPopular || isPilot ? 'default' : 'outline', children: [isCurrentPlan ? 'Current Plan' : isOneTime ? 'Get Started' : 'Upgrade', !isCurrentPlan && _jsx(ArrowRight, { className: "h-4 w-4 ml-2" })] })] }));
}
// Feature Comparison Component
function FeatureComparison({ plans }) {
    const allFeatures = Array.from(new Set(plans.flatMap(plan => plan.features.map((f) => f.feature_key))));
    return (_jsx("div", { className: "overflow-x-auto", children: _jsxs("table", { className: "w-full", children: [_jsx("thead", { children: _jsxs("tr", { className: "border-b", children: [_jsx("th", { className: "text-left py-3 px-4", children: "Feature" }), plans.map(plan => (_jsx("th", { className: "text-center py-3 px-4", children: plan.display_name }, plan.id)))] }) }), _jsx("tbody", { children: allFeatures.slice(0, 10).map(featureKey => {
                        const featureName = plans[0]?.features.find((f) => f.feature_key === featureKey)?.feature_name || featureKey;
                        return (_jsxs("tr", { className: "border-b", children: [_jsx("td", { className: "py-3 px-4 text-sm font-medium text-foreground", children: featureName }), plans.map(plan => {
                                    const feature = plan.features.find((f) => f.feature_key === featureKey);
                                    return (_jsx("td", { className: "py-3 px-4 text-center", children: feature?.is_enabled ? (_jsx(CheckCircle, { className: "h-5 w-5 text-green-500 mx-auto" })) : (_jsx("span", { className: "text-muted-foreground", children: "\u2014" })) }, plan.id));
                                })] }, featureKey));
                    }) })] }) }));
}
// Billing History Component
function BillingHistory() {
    // Mock data for now
    const billingHistory = [
        {
            id: '1',
            date: '2024-12-01',
            description: 'Professional Plan - Monthly',
            amount: 29.00,
            status: 'paid'
        },
        {
            id: '2',
            date: '2024-11-01',
            description: 'Professional Plan - Monthly',
            amount: 29.00,
            status: 'paid'
        },
        {
            id: '3',
            date: '2024-10-01',
            description: 'Starter Plan - Monthly',
            amount: 0.00,
            status: 'paid'
        }
    ];
    if (billingHistory.length === 0) {
        return (_jsxs("div", { className: "text-center py-8", children: [_jsx(CreditCard, { className: "h-12 w-12 text-muted-foreground mx-auto mb-4" }), _jsx("p", { className: "text-muted-foreground", children: "No billing history yet" })] }));
    }
    return (_jsx("div", { className: "space-y-4", children: billingHistory.map(item => (_jsxs("div", { className: "flex items-center justify-between py-3 border-b border-border last:border-0", children: [_jsxs("div", { className: "flex items-center gap-4", children: [_jsx("div", { className: "w-10 h-10 rounded-lg bg-muted flex items-center justify-center", children: _jsx(CreditCard, { className: "h-5 w-5 text-muted-foreground" }) }), _jsxs("div", { children: [_jsx("p", { className: "text-sm font-medium text-foreground", children: item.description }), _jsx("p", { className: "text-xs text-muted-foreground", children: new Date(item.date).toLocaleDateString() })] })] }), _jsxs("div", { className: "text-right", children: [_jsxs("p", { className: "text-sm font-medium text-foreground", children: ["\u20AC", item.amount.toFixed(2)] }), _jsxs("div", { className: "flex items-center gap-1", children: [_jsx("div", { className: `w-2 h-2 rounded-full ${item.status === 'paid' ? 'bg-green-500' : 'bg-orange-500'}` }), _jsx("span", { className: "text-xs text-muted-foreground capitalize", children: item.status })] })] })] }, item.id))) }));
}
