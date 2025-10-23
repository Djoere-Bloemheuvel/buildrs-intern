import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Card, CardContent, CardHeader, CardTitle, Button, Badge } from '@newbuildrs/ui';
import { Calendar, BarChart3, Zap, MoreHorizontal, Trash2, Edit, RefreshCw } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@newbuildrs/ui';
export const SegmentCard = ({ segment, onEdit, onDelete, onCreateCampaign, onRefreshCount }) => {
    const formatDate = (dateString) => {
        return new Date(dateString).toLocaleDateString('nl-NL', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        });
    };
    const formatLastUsed = (lastUsed) => {
        if (!lastUsed)
            return 'Nooit gebruikt';
        const date = new Date(lastUsed);
        const now = new Date();
        const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
        if (diffDays === 0)
            return 'Vandaag';
        if (diffDays === 1)
            return 'Gisteren';
        if (diffDays < 7)
            return `${diffDays} dagen geleden`;
        if (diffDays < 30)
            return `${Math.floor(diffDays / 7)} weken geleden`;
        return `${Math.floor(diffDays / 30)} maanden geleden`;
    };
    return (_jsxs(Card, { className: "relative hover:shadow-md transition-shadow", children: [_jsx(CardHeader, { className: "pb-3", children: _jsxs("div", { className: "flex items-start justify-between", children: [_jsxs("div", { className: "flex-1 min-w-0", children: [_jsx(CardTitle, { className: "text-lg font-semibold text-foreground truncate", children: segment.name }), segment.description && (_jsx("p", { className: "text-sm text-muted-foreground mt-1 line-clamp-2", children: segment.description }))] }), _jsxs(DropdownMenu, { children: [_jsx(DropdownMenuTrigger, { asChild: true, children: _jsx(Button, { variant: "ghost", size: "sm", className: "h-8 w-8 p-0 ml-2", children: _jsx(MoreHorizontal, { className: "h-4 w-4" }) }) }), _jsxs(DropdownMenuContent, { align: "end", children: [_jsxs(DropdownMenuItem, { onClick: () => onEdit(segment), children: [_jsx(Edit, { className: "h-4 w-4 mr-2" }), "Bewerken"] }), _jsxs(DropdownMenuItem, { onClick: () => onRefreshCount(segment.id), children: [_jsx(RefreshCw, { className: "h-4 w-4 mr-2" }), "Aantal vernieuwen"] }), _jsxs(DropdownMenuItem, { onClick: () => onDelete(segment.id), className: "text-destructive focus:text-destructive", children: [_jsx(Trash2, { className: "h-4 w-4 mr-2" }), "Verwijderen"] })] })] })] }) }), _jsxs(CardContent, { className: "space-y-4", children: [_jsx("div", { className: "flex items-center justify-between", children: _jsxs("div", { className: "flex items-center space-x-2", children: [_jsxs(Badge, { variant: "secondary", className: "text-sm font-medium", children: [segment.lead_count.toLocaleString('nl-NL'), " leads"] }), segment.usage_stats && segment.usage_stats.total_campaigns > 0 && (_jsxs(Badge, { variant: "outline", className: "text-xs", children: [segment.usage_stats.total_campaigns, " campagne", segment.usage_stats.total_campaigns !== 1 ? 's' : ''] }))] }) }), _jsxs("div", { className: "grid grid-cols-2 gap-3 text-sm", children: [_jsxs("div", { className: "flex items-center text-muted-foreground", children: [_jsx(Calendar, { className: "h-4 w-4 mr-2" }), _jsxs("span", { className: "truncate", children: ["Gemaakt: ", formatDate(segment.created_at)] })] }), _jsxs("div", { className: "flex items-center text-muted-foreground", children: [_jsx(BarChart3, { className: "h-4 w-4 mr-2" }), _jsxs("span", { className: "truncate", children: ["Laatst gebruikt: ", formatLastUsed(segment.last_used)] })] })] }), _jsx("div", { className: "pt-2 border-t", children: _jsxs(Button, { onClick: () => onCreateCampaign(segment), className: "w-full", variant: "default", size: "sm", children: [_jsx(Zap, { className: "h-4 w-4 mr-2" }), "Campagne maken"] }) })] })] }));
};
