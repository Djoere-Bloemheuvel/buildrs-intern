import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState, useEffect, useRef } from 'react';
import { ChevronDown, ChevronUp, X } from 'lucide-react';
import { INDUSTRY_TAXONOMY, searchIndustries } from '../constants/industryTaxonomy';
export function TaxonomyIndustryFilter({ filters, setFilters, isOpen, onToggle }) {
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [expandedParents, setExpandedParents] = useState(new Set());
    const [filteredTaxonomy, setFilteredTaxonomy] = useState(INDUSTRY_TAXONOMY);
    const dropdownRef = useRef(null);
    const searchInputRef = useRef(null);
    // Handle search and filtering
    useEffect(() => {
        if (!searchTerm.trim()) {
            setFilteredTaxonomy(INDUSTRY_TAXONOMY);
            return;
        }
        const searchResults = searchIndustries(searchTerm);
        setFilteredTaxonomy(searchResults);
        // Auto-expand parents that have matching children
        const newExpanded = new Set(expandedParents);
        searchResults.forEach(item => {
            // If any children match the search, expand the parent
            if (item.children.some(child => child.toLowerCase().includes(searchTerm.toLowerCase()))) {
                newExpanded.add(item.parent);
            }
        });
        setExpandedParents(newExpanded);
    }, [searchTerm, expandedParents]);
    // Handle parent industry selection (select/deselect all children)
    const handleParentToggle = (parentName) => {
        const parent = INDUSTRY_TAXONOMY.find(p => p.parent === parentName);
        if (!parent)
            return;
        const currentSubIndustries = filters.subIndustry || [];
        // Check if all children are selected
        const allChildrenSelected = parent.children.every(child => currentSubIndustries.includes(child));
        let newSubIndustries;
        if (allChildrenSelected) {
            // Deselect all children of this parent
            newSubIndustries = currentSubIndustries.filter(sub => !parent.children.includes(sub));
        }
        else {
            // Select all children of this parent
            const uniqueSubIndustries = new Set([
                ...currentSubIndustries,
                ...parent.children
            ]);
            newSubIndustries = Array.from(uniqueSubIndustries);
        }
        setFilters({
            ...filters,
            subIndustry: newSubIndustries.length > 0 ? newSubIndustries : undefined
        });
    };
    // Handle individual sub-industry selection
    const handleSubIndustryToggle = (subIndustry) => {
        const currentSubIndustries = filters.subIndustry || [];
        const newSelected = currentSubIndustries.includes(subIndustry)
            ? currentSubIndustries.filter(s => s !== subIndustry)
            : [...currentSubIndustries, subIndustry];
        setFilters({
            ...filters,
            subIndustry: newSelected.length > 0 ? newSelected : undefined
        });
    };
    // Get selection state for a parent (none/partial/all)
    const getParentSelectionState = (parentName) => {
        const parent = INDUSTRY_TAXONOMY.find(p => p.parent === parentName);
        if (!parent)
            return 'none';
        const currentSubIndustries = filters.subIndustry || [];
        const selectedChildrenCount = parent.children.filter(child => currentSubIndustries.includes(child)).length;
        if (selectedChildrenCount === 0)
            return 'none';
        if (selectedChildrenCount === parent.children.length)
            return 'all';
        return 'partial';
    };
    // Toggle parent expand/collapse
    const toggleParentExpanded = (parentName) => {
        const newExpanded = new Set(expandedParents);
        if (newExpanded.has(parentName)) {
            newExpanded.delete(parentName);
        }
        else {
            newExpanded.add(parentName);
        }
        setExpandedParents(newExpanded);
    };
    // Handle dropdown toggle
    const handleDropdownToggle = () => {
        setIsDropdownOpen(!isDropdownOpen);
        if (!isDropdownOpen) {
            setTimeout(() => searchInputRef.current?.focus(), 100);
        }
    };
    // Handle outside clicks
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsDropdownOpen(false);
                setSearchTerm('');
            }
        };
        const handleEscape = (event) => {
            if (event.key === 'Escape') {
                setIsDropdownOpen(false);
                setSearchTerm('');
            }
        };
        if (isDropdownOpen) {
            document.addEventListener('mousedown', handleClickOutside);
            document.addEventListener('keydown', handleEscape);
        }
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('keydown', handleEscape);
        };
    }, [isDropdownOpen]);
    return (_jsxs("div", { className: "mb-6 pb-6 pt-6 border-t border-b border-border", children: [_jsxs("button", { onClick: onToggle, className: "w-full flex items-center justify-between text-left pb-2", children: [_jsx("h3", { className: "text-sm font-medium text-foreground", children: "Industrie & Sub-industrie" }), _jsxs("div", { className: "flex items-center space-x-2", children: [_jsx("span", { className: "text-xs text-muted-foreground", children: filters.subIndustry?.length || 0 }), isOpen ? (_jsx(ChevronUp, { className: "h-4 w-4 text-muted-foreground" })) : (_jsx(ChevronDown, { className: "h-4 w-4 text-muted-foreground" }))] })] }), isOpen && (_jsx("div", { className: "mt-3", children: _jsxs("div", { className: "relative", ref: dropdownRef, children: [_jsxs("button", { type: "button", onClick: handleDropdownToggle, className: "w-full flex items-center justify-between px-4 py-3 bg-card border border-border rounded-lg text-sm text-foreground hover:bg-muted/50 focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all duration-200 shadow-sm hover:shadow-md", children: [_jsx("div", { className: "flex items-center space-x-2 flex-1 min-w-0", children: (filters.subIndustry?.length || 0) === 0 ? (_jsx("span", { className: "text-muted-foreground", children: "Selecteer industrie\u00EBn en sub-industrie\u00EBn" })) : filters.subIndustry?.length === 1 ? (_jsx("span", { className: "truncate", children: filters.subIndustry[0] })) : (_jsxs("span", { className: "truncate", children: [filters.subIndustry?.[0], " +", (filters.subIndustry?.length || 0) - 1, " meer"] })) }), _jsx(ChevronDown, { className: `h-4 w-4 text-muted-foreground transition-transform duration-200 ${isDropdownOpen ? 'rotate-180' : ''}` })] }), isDropdownOpen && (_jsxs("div", { className: "absolute z-50 w-full mt-2 bg-card border border-border rounded-lg shadow-lg max-h-96 overflow-hidden", children: [_jsx("div", { className: "p-3 border-b border-border", children: _jsx("input", { ref: searchInputRef, type: "text", placeholder: "Zoeken in industrie\u00EBn en sub-industrie\u00EBn...", value: searchTerm, onChange: (e) => setSearchTerm(e.target.value), className: "w-full px-3 py-2 text-sm border border-border rounded-md bg-background text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary", onClick: (e) => e.stopPropagation() }) }), filters.subIndustry && filters.subIndustry.length > 0 && (_jsxs("div", { className: "p-3 border-b border-border bg-muted/20", children: [_jsxs("div", { className: "text-xs font-medium text-foreground mb-2", children: ["Geselecteerd (", filters.subIndustry.length, "):"] }), _jsx("div", { className: "flex flex-wrap gap-1 max-h-20 overflow-y-auto", children: filters.subIndustry.map((item) => (_jsxs("span", { className: "inline-flex items-center px-2 py-1 rounded-full text-xs bg-primary/10 text-primary border border-primary/20", children: [item, _jsx("button", { onClick: (e) => {
                                                            e.stopPropagation();
                                                            handleSubIndustryToggle(item);
                                                        }, className: "ml-1 hover:text-primary/70", children: _jsx(X, { className: "h-3 w-3" }) })] }, item))) }), filters.subIndustry.length > 0 && (_jsx("button", { onClick: (e) => {
                                                e.stopPropagation();
                                                setFilters({ ...filters, subIndustry: undefined });
                                            }, className: "text-xs text-muted-foreground hover:text-foreground mt-2", children: "Alles wissen" }))] })), _jsx("div", { className: "max-h-64 overflow-y-auto p-2", children: filteredTaxonomy.length === 0 ? (_jsx("div", { className: "px-3 py-4 text-sm text-muted-foreground text-center", children: searchTerm
                                            ? `Geen industrieën gevonden voor "${searchTerm}"`
                                            : 'Geen industrieën beschikbaar' })) : (filteredTaxonomy.map((industryGroup) => {
                                        const selectionState = getParentSelectionState(industryGroup.parent);
                                        const isExpanded = expandedParents.has(industryGroup.parent);
                                        return (_jsxs("div", { className: "mb-2", children: [_jsxs("div", { className: "flex items-center space-x-2 px-3 py-2 rounded-md hover:bg-muted/50", children: [_jsx("button", { onClick: (e) => {
                                                                e.stopPropagation();
                                                                toggleParentExpanded(industryGroup.parent);
                                                            }, className: "p-0.5 hover:bg-muted/50 rounded", children: _jsx(ChevronDown, { className: `h-3 w-3 text-muted-foreground transition-transform ${isExpanded ? 'rotate-180' : 'rotate-0'}` }) }), _jsxs("button", { onClick: (e) => {
                                                                e.stopPropagation();
                                                                handleParentToggle(industryGroup.parent);
                                                            }, className: "flex items-center space-x-2 flex-1 text-left", children: [_jsxs("div", { className: `w-4 h-4 min-w-[16px] min-h-[16px] rounded border-2 transition-all duration-200 flex items-center justify-center ${selectionState === 'all'
                                                                        ? 'bg-gradient-to-r from-blue-500 to-indigo-600 border-transparent'
                                                                        : selectionState === 'partial'
                                                                            ? 'bg-gradient-to-r from-blue-500 to-indigo-600 border-transparent'
                                                                            : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800'}`, children: [selectionState === 'all' && (_jsx("svg", { className: "w-2.5 h-2.5 text-white", viewBox: "0 0 12 12", fill: "currentColor", children: _jsx("path", { d: "M10.28 2.28L3.989 8.575 1.695 6.28A1 1 0 00.28 7.695l3 3a1 1 0 001.414 0l7-7A1 1 0 0010.28 2.28z" }) })), selectionState === 'partial' && (_jsx("div", { className: "w-1.5 h-1.5 bg-white rounded-full" }))] }), _jsx("span", { className: "text-sm font-medium text-foreground", children: industryGroup.parent }), _jsxs("span", { className: "text-xs text-muted-foreground", children: ["(", industryGroup.children.length, ")"] })] })] }), isExpanded && (_jsx("div", { className: "ml-6 space-y-1", children: industryGroup.children.map((subIndustry) => (_jsxs("div", { className: "flex items-center space-x-3 px-3 py-1.5 rounded-md hover:bg-muted/30 cursor-pointer group transition-colors duration-150", onClick: () => handleSubIndustryToggle(subIndustry), children: [_jsx("div", { className: `w-4 h-4 min-w-[16px] min-h-[16px] rounded border-2 transition-all duration-200 flex items-center justify-center ${filters.subIndustry?.includes(subIndustry)
                                                                    ? 'bg-gradient-to-r from-blue-500 to-indigo-600 border-transparent'
                                                                    : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800'}`, children: _jsx("svg", { className: `w-2.5 h-2.5 text-white transition-all duration-200 ${filters.subIndustry?.includes(subIndustry) ? 'opacity-100 scale-100' : 'opacity-0 scale-75'}`, viewBox: "0 0 12 12", fill: "currentColor", children: _jsx("path", { d: "M10.28 2.28L3.989 8.575 1.695 6.28A1 1 0 00.28 7.695l3 3a1 1 0 001.414 0l7-7A1 1 0 0010.28 2.28z" }) }) }), _jsx("span", { className: "text-sm text-foreground flex-1", children: subIndustry })] }, subIndustry))) }))] }, industryGroup.parent));
                                    })) })] }))] }) }))] }));
}
export default TaxonomyIndustryFilter;
