import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { Check, ChevronDown, X, Search } from 'lucide-react';
import { Button, Card, Badge, cn } from '@newbuildrs/ui';
export const MultiSelectCombobox = ({ options, selectedValues, onSelectionChange, placeholder = "Selecteer opties...", loading = false, className, maxDisplayed = 2 }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const filteredOptions = options.filter(option => option.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
        option.value.toLowerCase().includes(searchQuery.toLowerCase()));
    const selectedOptions = options.filter(option => selectedValues.includes(option.value));
    const handleToggleOption = (value) => {
        const newSelection = selectedValues.includes(value)
            ? selectedValues.filter(v => v !== value)
            : [...selectedValues, value];
        onSelectionChange(newSelection);
    };
    const handleRemoveSelection = (value, e) => {
        e.stopPropagation();
        onSelectionChange(selectedValues.filter(v => v !== value));
    };
    const getDisplayText = () => {
        if (selectedValues.length === 0)
            return placeholder;
        if (selectedValues.length === 1)
            return selectedOptions[0]?.label || '';
        return `${selectedValues.length} geselecteerd`;
    };
    const getDisplayBadges = () => {
        if (selectedValues.length <= maxDisplayed) {
            return selectedOptions;
        }
        return selectedOptions.slice(0, maxDisplayed);
    };
    const extraCount = Math.max(0, selectedValues.length - maxDisplayed);
    return (_jsxs("div", { className: cn("relative", className), children: [_jsxs(Button, { variant: "outline", onClick: () => setIsOpen(!isOpen), className: cn("w-full justify-between h-auto min-h-[40px] p-3", "border-2 border-border hover:border-ring/50", "bg-background hover:bg-accent/50", "transition-all duration-200", "focus:ring-2 focus:ring-ring focus:border-ring", isOpen && "border-ring bg-accent/30", selectedValues.length > 0 && "border-blue-200 bg-blue-50/30 dark:border-blue-800 dark:bg-blue-950/30"), disabled: loading, children: [_jsx("div", { className: "flex items-center gap-2 flex-wrap min-h-[20px] w-full", children: selectedValues.length === 0 ? (_jsx("span", { className: "text-muted-foreground", children: placeholder })) : selectedValues.length <= maxDisplayed ? (
                        // Show individual badges for small selections
                        getDisplayBadges().map((option) => (_jsxs(Badge, { variant: "secondary", className: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300 hover:bg-blue-200 dark:hover:bg-blue-800", children: [option.label, option.count && (_jsxs("span", { className: "ml-1 text-xs opacity-70", children: ["(", option.count.toLocaleString('nl-NL'), ")"] })), _jsx("button", { onClick: (e) => handleRemoveSelection(option.value, e), className: "ml-1 hover:bg-blue-200 dark:hover:bg-blue-700 rounded-full p-0.5 transition-colors", children: _jsx(X, { className: "h-3 w-3" }) })] }, option.value)))) : (
                        // Show summary for large selections
                        _jsxs("div", { className: "flex items-center gap-2", children: [_jsxs(Badge, { variant: "secondary", className: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300", children: [selectedValues.length, " geselecteerd"] }), getDisplayBadges().map((option) => (_jsxs(Badge, { variant: "outline", className: "text-xs", children: [option.label, _jsx("button", { onClick: (e) => handleRemoveSelection(option.value, e), className: "ml-1 hover:bg-muted rounded-full p-0.5 transition-colors", children: _jsx(X, { className: "h-2.5 w-2.5" }) })] }, option.value))), extraCount > 0 && (_jsxs("span", { className: "text-xs text-muted-foreground", children: ["+", extraCount, " meer"] }))] })) }), _jsx(ChevronDown, { className: cn("h-4 w-4 shrink-0 opacity-50 transition-transform duration-200", isOpen && "rotate-180") })] }), isOpen && (_jsx(Card, { className: cn("absolute top-full left-0 right-0 mt-2 z-50", "border-2 border-border shadow-lg", "bg-background", "animate-in fade-in-0 zoom-in-95"), children: _jsxs("div", { className: "p-3", children: [_jsxs("div", { className: "relative mb-3", children: [_jsx(Search, { className: "absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" }), _jsx("input", { type: "text", placeholder: "Zoeken...", value: searchQuery, onChange: (e) => setSearchQuery(e.target.value), className: "w-full pl-10 pr-4 py-2 border border-border rounded-md bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring", autoFocus: true })] }), _jsx("div", { className: "max-h-64 overflow-y-auto space-y-1", children: loading ? (_jsxs("div", { className: "flex items-center justify-center py-4", children: [_jsx("div", { className: "animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600" }), _jsx("span", { className: "ml-2 text-sm text-muted-foreground", children: "Laden..." })] })) : filteredOptions.length === 0 ? (_jsx("div", { className: "text-center py-4 text-sm text-muted-foreground", children: "Geen opties gevonden" })) : (filteredOptions.map((option) => {
                                const isSelected = selectedValues.includes(option.value);
                                return (_jsxs("div", { onClick: () => handleToggleOption(option.value), className: cn("flex items-center justify-between p-2 rounded-md cursor-pointer transition-colors", "hover:bg-accent", isSelected && "bg-blue-50 dark:bg-blue-950/50"), children: [_jsxs("div", { className: "flex items-center space-x-3", children: [_jsx("div", { className: cn("w-4 h-4 border-2 rounded flex items-center justify-center transition-colors", isSelected
                                                        ? "bg-blue-600 border-blue-600 text-white"
                                                        : "border-border hover:border-blue-400"), children: isSelected && _jsx(Check, { className: "h-3 w-3" }) }), _jsx("span", { className: "text-sm font-medium", children: option.label })] }), option.count && (_jsx(Badge, { variant: "outline", className: "text-xs", children: option.count.toLocaleString('nl-NL') }))] }, option.value));
                            })) }), selectedValues.length > 0 && (_jsxs("div", { className: "mt-3 pt-3 border-t border-border flex justify-between items-center", children: [_jsxs("span", { className: "text-xs text-muted-foreground", children: [selectedValues.length, " van ", options.length, " geselecteerd"] }), _jsx(Button, { variant: "ghost", size: "sm", onClick: () => onSelectionChange([]), className: "h-7 px-2 text-xs", children: "Wis alles" })] }))] }) })), isOpen && (_jsx("div", { className: "fixed inset-0 z-40", onClick: () => setIsOpen(false) }))] }));
};
