import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { SegmentCard } from './SegmentCard.jsx';
import { Loader2, Search } from 'lucide-react';
export const SegmentList = ({ segments, isLoading = false, onEdit, onDelete, onCreateCampaign, onRefreshCount }) => {
    const handleRefreshCount = async (id) => {
        if (onRefreshCount) {
            await onRefreshCount(id);
        }
        else {
            console.log('Refreshing count for segment:', id);
        }
    };
    if (isLoading) {
        return (_jsx("div", { className: "flex items-center justify-center py-12", children: _jsxs("div", { className: "flex items-center space-x-2 text-muted-foreground", children: [_jsx(Loader2, { className: "h-6 w-6 animate-spin" }), _jsx("span", { children: "Segmenten laden..." })] }) }));
    }
    if (segments.length === 0) {
        return (_jsx("div", { className: "flex flex-col items-center justify-center py-12 px-4", children: _jsxs("div", { className: "text-center space-y-4", children: [_jsx("div", { className: "mx-auto w-16 h-16 bg-muted rounded-full flex items-center justify-center", children: _jsx(Search, { className: "h-8 w-8 text-muted-foreground" }) }), _jsxs("div", { className: "space-y-2", children: [_jsx("h3", { className: "text-lg font-semibold text-foreground", children: "Geen segmenten gevonden" }), _jsx("p", { className: "text-muted-foreground max-w-md", children: "Je hebt nog geen doelgroep segmenten gemaakt. Maak je eerste segment om je leads te organiseren en campagnes te kunnen starten." })] })] }) }));
    }
    return (_jsx("div", { className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6", children: segments.map((segment) => (_jsx(SegmentCard, { segment: segment, onEdit: onEdit, onDelete: onDelete, onCreateCampaign: onCreateCampaign, onRefreshCount: handleRefreshCount }, segment.id))) }));
};
