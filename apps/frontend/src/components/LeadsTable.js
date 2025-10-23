import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Button } from '@newbuildrs/ui';
import { MoreHorizontal, CheckCircle, XCircle } from 'lucide-react';
import { useState } from 'react';
// Helper function to extract company logo from website URL with fallbacks
function getCompanyLogoUrl(companyWebsite, companyName) {
    if (!companyWebsite && !companyName)
        return null;
    // Clean website URL to get domain
    let domain = companyWebsite;
    if (domain) {
        domain = domain.replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0];
    }
    // If we have a domain, try Clearbit with domain
    if (domain) {
        return `https://logo.clearbit.com/${domain}`;
    }
    // Fallback: try to construct domain from company name
    if (companyName) {
        const cleanName = companyName.toLowerCase()
            .replace(/[^\w\s-]/g, '') // Remove special chars except spaces and hyphens
            .replace(/\s+/g, '-') // Replace spaces with hyphens
            .replace(/^-+|-+$/g, ''); // Remove leading/trailing hyphens
        return `https://logo.clearbit.com/${cleanName}.com`;
    }
    return null;
}
function LeadsSkeleton() {
    return (_jsxs("div", { className: "bg-card rounded-lg border border-border overflow-hidden", children: [_jsx("div", { className: "bg-muted/50 border-b border-border", children: _jsx("div", { className: "grid grid-cols-8 gap-4 px-6 py-3", children: Array.from({ length: 8 }).map((_, i) => (_jsx("div", { className: "h-4 bg-muted-foreground/20 rounded animate-pulse" }, i))) }) }), _jsx("div", { className: "divide-y divide-border", children: Array.from({ length: 8 }).map((_, i) => (_jsxs("div", { className: "grid grid-cols-8 gap-4 px-6 py-4", children: [_jsxs("div", { className: "flex items-center space-x-3", children: [_jsx("div", { className: "h-8 w-8 bg-muted-foreground/20 rounded-full animate-pulse" }), _jsxs("div", { className: "space-y-2", children: [_jsx("div", { className: "h-4 w-20 bg-muted-foreground/20 rounded animate-pulse" }), _jsx("div", { className: "h-3 w-16 bg-muted-foreground/20 rounded animate-pulse" })] })] }), Array.from({ length: 7 }).map((_, j) => (_jsxs("div", { className: "space-y-2", children: [_jsx("div", { className: "h-4 w-full bg-muted-foreground/20 rounded animate-pulse" }), _jsx("div", { className: "h-3 w-3/4 bg-muted-foreground/20 rounded animate-pulse" })] }, j)))] }, i))) })] }));
}
function LeadsEmptyState({ onResetFilters, hasFilters }) {
    return (_jsx("div", { className: "bg-card rounded-lg border border-border", children: _jsxs("div", { className: "p-12 text-center", children: [_jsx("div", { className: "flex justify-center mb-4", children: _jsx("div", { className: "h-12 w-12 text-muted-foreground/50", children: "\uD83D\uDC65" }) }), _jsx("h3", { className: "text-lg font-medium text-foreground mb-2", children: hasFilters ? 'Geen leads gevonden' : 'Leads database is leeg' }), _jsx("p", { className: "text-muted-foreground mb-6 max-w-sm mx-auto", children: hasFilters
                        ? 'Probeer de filters aan te passen om meer resultaten te vinden.'
                        : 'Er zijn nog geen leads beschikbaar. Voeg eerst leads toe aan het systeem.' }), hasFilters && onResetFilters && (_jsx(Button, { onClick: onResetFilters, variant: "outline", children: "Filters resetten" }))] }) }));
}
export function LeadsTable({ leads, loading = false, currentPage, totalPages, total, onPageChange, onResetFilters, hasActiveFilters, pageSize }) {
    const [selectedLeads, setSelectedLeads] = useState(new Set());
    const handleSelectLead = (leadId, checked) => {
        const newSelected = new Set(selectedLeads);
        if (checked) {
            newSelected.add(leadId);
        }
        else {
            newSelected.delete(leadId);
        }
        setSelectedLeads(newSelected);
    };
    const handleSelectAll = (checked) => {
        if (checked) {
            setSelectedLeads(new Set(leads.map(lead => lead.lead_id)));
        }
        else {
            setSelectedLeads(new Set());
        }
    };
    const isAllSelected = leads.length > 0 && selectedLeads.size === leads.length;
    const isIndeterminate = selectedLeads.size > 0 && selectedLeads.size < leads.length;
    if (loading) {
        return _jsx(LeadsSkeleton, {});
    }
    if (leads.length === 0) {
        return _jsx(LeadsEmptyState, { onResetFilters: onResetFilters, hasFilters: hasActiveFilters });
    }
    const startIndex = (currentPage - 1) * pageSize + 1;
    const endIndex = Math.min(currentPage * pageSize, total);
    return (_jsxs("div", { className: "bg-background border-b border-border h-full flex flex-col", children: [_jsx("div", { className: "flex-1 overflow-auto", children: _jsxs("table", { className: "w-full", style: { tableLayout: 'fixed', minWidth: '1400px' }, children: [_jsx("thead", { className: "bg-background/95 backdrop-blur-sm border-b border-border sticky top-0 z-20", children: _jsxs("tr", { children: [_jsx("th", { className: "px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider sticky left-0 bg-background/95 backdrop-blur-sm z-10", style: { width: '280px' }, children: _jsxs("div", { className: "flex items-center", children: [_jsxs("div", { className: "relative mr-3", children: [_jsx("input", { type: "checkbox", checked: isAllSelected, ref: (el) => {
                                                                if (el)
                                                                    el.indeterminate = isIndeterminate;
                                                            }, onChange: (e) => handleSelectAll(e.target.checked), className: "sr-only peer", id: "select-all-checkbox" }), _jsx("label", { htmlFor: "select-all-checkbox", className: `w-5 h-5 rounded-full border-2 transition-all duration-300 ease-out hover:scale-110 hover:shadow-lg cursor-pointer flex items-center justify-center ${isAllSelected || isIndeterminate
                                                                ? 'bg-gradient-to-r from-blue-500 to-indigo-600 border-transparent'
                                                                : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800'}`, children: _jsx("svg", { className: `w-3 h-3 text-white transition-all duration-200 ${isAllSelected || isIndeterminate ? 'opacity-100 scale-100' : 'opacity-0 scale-75'}`, viewBox: "0 0 12 12", fill: "currentColor", children: isIndeterminate ? (_jsx("rect", { x: "2", y: "5.5", width: "8", height: "1", rx: "0.5" })) : (_jsx("path", { d: "M10.28 2.28L3.989 8.575 1.695 6.28A1 1 0 00.28 7.695l3 3a1 1 0 001.414 0l7-7A1 1 0 0010.28 2.28z" })) }) })] }), "Contactpersoon"] }) }), _jsx("th", { className: "px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider", style: { width: '320px' }, children: "Functie" }), _jsx("th", { className: "px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider", style: { width: '300px' }, children: "Bedrijf" }), _jsx("th", { className: "px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider", style: { width: '100px' }, children: "Grootte" }), _jsx("th", { className: "px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider", style: { width: '320px' }, children: "Industrie" }), _jsx("th", { className: "px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider", style: { width: '350px' }, children: "Locatie" }), _jsx("th", { className: "px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider", style: { width: '120px' }, children: "Geverifieerd" }), _jsx("th", { className: "px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider", style: { width: '100px' }, children: "Acties" })] }) }), _jsx("tbody", { className: "bg-background divide-y divide-border", children: leads.map((lead) => (_jsxs("tr", { className: "group hover:bg-muted", children: [_jsx("td", { className: "px-6 py-4 whitespace-nowrap sticky left-0 bg-background group-hover:bg-muted z-10", children: _jsxs("div", { className: "flex items-center", children: [_jsxs("div", { className: "relative mr-3", children: [_jsx("input", { type: "checkbox", checked: selectedLeads.has(lead.lead_id), onChange: (e) => handleSelectLead(lead.lead_id, e.target.checked), className: "sr-only peer", id: `select-lead-${lead.lead_id}` }), _jsx("label", { htmlFor: `select-lead-${lead.lead_id}`, className: `w-5 h-5 rounded-full border-2 transition-all duration-300 ease-out hover:scale-110 hover:shadow-lg cursor-pointer flex items-center justify-center ${selectedLeads.has(lead.lead_id)
                                                                ? 'bg-gradient-to-r from-blue-500 to-indigo-600 border-transparent'
                                                                : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800'}`, children: _jsx("svg", { className: `w-3 h-3 text-white transition-all duration-200 ${selectedLeads.has(lead.lead_id) ? 'opacity-100 scale-100' : 'opacity-0 scale-75'}`, viewBox: "0 0 12 12", fill: "currentColor", children: _jsx("path", { d: "M10.28 2.28L3.989 8.575 1.695 6.28A1 1 0 00.28 7.695l3 3a1 1 0 001.414 0l7-7A1 1 0 0010.28 2.28z" }) }) })] }), _jsx("div", { className: "flex-shrink-0 h-8 w-8", children: getCompanyLogoUrl(lead.company_website_url, lead.company_name) ? (_jsx("div", { className: "h-8 w-8 rounded-full bg-white dark:bg-gray-100 flex items-center justify-center overflow-hidden", children: _jsx("img", { src: getCompanyLogoUrl(lead.company_website_url, lead.company_name), alt: `${lead.company_name} logo`, className: "h-8 w-8 rounded-full object-cover scale-110", onError: (e) => {
                                                                // Fallback to initials if logo fails to load
                                                                const target = e.target;
                                                                const parent = target.parentElement;
                                                                parent.innerHTML = `<span class="text-xs font-medium text-white">${lead.first_name?.[0] || ''}${lead.last_name?.[0] || ''}</span>`;
                                                                parent.className = "h-8 w-8 rounded-full bg-blue-500 flex items-center justify-center";
                                                            } }) })) : (_jsx("div", { className: "h-8 w-8 rounded-full bg-blue-500 flex items-center justify-center", children: _jsxs("span", { className: "text-xs font-medium text-white", children: [lead.first_name?.[0], lead.last_name?.[0]] }) })) }), _jsxs("div", { className: "ml-3", children: [_jsx("div", { className: "text-sm font-medium text-foreground", children: lead.full_name || `${lead.first_name} ${lead.last_name}` }), lead.linkedin_url && (_jsx("a", { href: lead.linkedin_url, target: "_blank", rel: "noopener noreferrer", className: "text-sm text-blue-600 hover:text-blue-800 dark:text-gray-400 dark:hover:text-gray-200 hover:underline", children: "LinkedIn Profiel" }))] })] }) }), _jsxs("td", { className: "px-6 py-4", style: { maxWidth: '0', overflow: 'hidden' }, children: [_jsx("div", { className: "text-sm text-foreground mb-1 truncate", children: lead.job_title || '-' }), lead.function_group && (_jsx("span", { className: "inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-800/20 dark:text-blue-300 truncate", children: lead.function_group }))] }), _jsxs("td", { className: "px-6 py-4", style: { maxWidth: '0', overflow: 'hidden' }, children: [_jsx("div", { className: "text-sm font-medium text-foreground truncate", children: lead.company_name }), lead.company_website_url && (_jsx("a", { href: lead.company_website_url.startsWith('http') ? lead.company_website_url : `https://${lead.company_website_url}`, target: "_blank", rel: "noopener noreferrer", className: "text-sm text-blue-600 hover:text-blue-800 dark:text-gray-400 dark:hover:text-gray-200 hover:underline block truncate", children: lead.company_website_url.replace(/^https?:\/\//, '') }))] }), _jsx("td", { className: "px-6 py-4 text-sm text-foreground", style: { maxWidth: '0', overflow: 'hidden' }, children: _jsx("span", { className: "truncate block", children: lead.company?.size !== undefined && lead.company.size !== null ? lead.company.size : '-' }) }), _jsxs("td", { className: "px-6 py-4", style: { maxWidth: '0', overflow: 'hidden' }, children: [_jsx("div", { className: "text-sm text-foreground mb-1 truncate", children: lead.company_industry || '-' }), lead.company_sub_industry && (_jsx("span", { className: "inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-800/20 dark:text-blue-300 truncate", children: lead.company_sub_industry }))] }), _jsx("td", { className: "px-6 py-4 text-sm text-foreground", style: { maxWidth: '0', overflow: 'hidden' }, children: _jsx("span", { className: "truncate block", children: lead.company_state && lead.company_location
                                                ? `${lead.company_state}, ${lead.company_location}`
                                                : lead.company_location || lead.company_state || '-' }) }), _jsx("td", { className: "px-6 py-4 whitespace-nowrap", children: _jsxs("div", { className: "flex items-center", children: [lead.verified ? (_jsx(CheckCircle, { className: "h-4 w-4 text-green-500" })) : (_jsx(XCircle, { className: "h-4 w-4 text-red-500" })), _jsx("span", { className: "ml-2 text-sm text-foreground", children: lead.verified ? 'Ja' : 'Nee' })] }) }), _jsx("td", { className: "px-6 py-4 whitespace-nowrap", children: _jsx(Button, { variant: "ghost", size: "sm", children: _jsx(MoreHorizontal, { className: "h-4 w-4" }) }) })] }, lead.lead_id))) })] }) }), totalPages > 1 && (_jsxs("div", { className: "bg-background px-6 py-2 flex items-center justify-between border-t border-border flex-shrink-0", children: [_jsxs("div", { className: "flex-1 flex justify-between sm:hidden", children: [_jsx("button", { onClick: () => onPageChange(currentPage - 1), disabled: currentPage === 1, className: "relative inline-flex items-center px-4 py-2 border border-border text-sm font-medium rounded-md text-foreground bg-background hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed", children: "Vorige" }), _jsx("button", { onClick: () => onPageChange(currentPage + 1), disabled: currentPage === totalPages, className: "ml-3 relative inline-flex items-center px-4 py-2 border border-border text-sm font-medium rounded-md text-foreground bg-background hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed", children: "Volgende" })] }), _jsxs("div", { className: "hidden sm:flex-1 sm:flex sm:items-center sm:justify-between", children: [_jsx("div", { children: _jsxs("p", { className: "text-sm text-muted-foreground", children: ["Toont ", _jsx("span", { className: "font-medium text-foreground", children: startIndex }), "-", _jsx("span", { className: "font-medium text-foreground", children: endIndex }), " van", ' ', _jsx("span", { className: "font-medium text-foreground", children: total.toLocaleString() }), " leads"] }) }), _jsx("div", { children: _jsxs("nav", { className: "relative z-0 inline-flex rounded-md shadow-sm -space-x-px", children: [_jsxs("button", { onClick: () => onPageChange(currentPage - 1), disabled: currentPage === 1, className: "relative inline-flex items-center px-2 py-2 rounded-l-md border border-border bg-background text-sm font-medium text-muted-foreground hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed", children: [_jsx("span", { className: "sr-only", children: "Vorige" }), _jsx("svg", { className: "h-5 w-5", viewBox: "0 0 20 20", fill: "currentColor", children: _jsx("path", { fillRule: "evenodd", d: "M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z", clipRule: "evenodd" }) })] }), (() => {
                                            const pages = [];
                                            const maxVisible = 5;
                                            let startPage = Math.max(1, currentPage - 2);
                                            let endPage = Math.min(totalPages, currentPage + 2);
                                            if (endPage - startPage + 1 < maxVisible) {
                                                if (startPage === 1) {
                                                    endPage = Math.min(totalPages, startPage + maxVisible - 1);
                                                }
                                                else if (endPage === totalPages) {
                                                    startPage = Math.max(1, endPage - maxVisible + 1);
                                                }
                                            }
                                            if (startPage > 1) {
                                                pages.push(_jsx("button", { onClick: () => onPageChange(1), className: "relative inline-flex items-center px-4 py-2 border text-sm font-medium bg-background border-border text-muted-foreground hover:bg-muted", children: "1" }, 1));
                                                if (startPage > 2) {
                                                    pages.push(_jsx("span", { className: "relative inline-flex items-center px-4 py-2 border border-border bg-background text-sm text-muted-foreground", children: "..." }, "ellipsis1"));
                                                }
                                            }
                                            for (let page = startPage; page <= endPage; page++) {
                                                pages.push(_jsx("button", { onClick: () => onPageChange(page), className: `relative inline-flex items-center px-4 py-2 border text-sm font-medium ${page === currentPage
                                                        ? 'z-10 bg-primary text-primary-foreground border-primary'
                                                        : 'bg-background border-border text-muted-foreground hover:bg-muted'}`, children: page }, page));
                                            }
                                            if (endPage < totalPages) {
                                                if (endPage < totalPages - 1) {
                                                    pages.push(_jsx("span", { className: "relative inline-flex items-center px-4 py-2 border border-border bg-background text-sm text-muted-foreground", children: "..." }, "ellipsis2"));
                                                }
                                                pages.push(_jsx("button", { onClick: () => onPageChange(totalPages), className: "relative inline-flex items-center px-4 py-2 border text-sm font-medium bg-background border-border text-muted-foreground hover:bg-muted", children: totalPages }, totalPages));
                                            }
                                            return pages;
                                        })(), _jsxs("button", { onClick: () => onPageChange(currentPage + 1), disabled: currentPage === totalPages, className: "relative inline-flex items-center px-2 py-2 rounded-r-md border border-border bg-background text-sm font-medium text-muted-foreground hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed", children: [_jsx("span", { className: "sr-only", children: "Volgende" }), _jsx("svg", { className: "h-5 w-5", viewBox: "0 0 20 20", fill: "currentColor", children: _jsx("path", { fillRule: "evenodd", d: "M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z", clipRule: "evenodd" }) })] })] }) })] })] }))] }));
}
