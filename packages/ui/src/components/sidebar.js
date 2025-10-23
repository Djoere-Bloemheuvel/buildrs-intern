import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { X } from 'lucide-react';
import { Button } from './button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './tooltip';
import { cn } from '../lib/utils';
export function Sidebar({ isOpen = true, onClose, children, className }) {
    return (_jsxs(_Fragment, { children: [isOpen && onClose && (_jsx("div", { className: "fixed inset-0 z-40 bg-background/80 backdrop-blur-sm md:hidden", onClick: onClose })), _jsx("aside", { className: cn('fixed inset-y-0 left-0 z-50 w-16 border-r bg-background transition-transform duration-300 ease-in-out md:translate-x-0', isOpen ? 'translate-x-0' : '-translate-x-full', className), children: _jsxs("div", { className: "flex h-full flex-col", children: [onClose && (_jsx("div", { className: "flex h-14 items-center justify-end px-4 md:hidden", children: _jsx(Button, { variant: "ghost", size: "icon", onClick: onClose, "aria-label": "Close sidebar", children: _jsx(X, { className: "h-5 w-5" }) }) })), _jsx("div", { className: "flex-1 overflow-auto p-2", children: children })] }) })] }));
}
export function SidebarNav({ items, className }) {
    return (_jsx(TooltipProvider, { delayDuration: 300, children: _jsx("nav", { className: cn('space-y-2', className), children: items.map((item, index) => (_jsxs(Tooltip, { children: [_jsx(TooltipTrigger, { asChild: true, children: _jsx("a", { href: item.href, className: cn('flex items-center justify-center w-12 h-12 rounded-lg transition-all duration-200 hover:bg-accent hover:text-accent-foreground hover:scale-105', item.isActive && 'bg-accent text-accent-foreground shadow-sm'), "aria-current": item.isActive ? 'page' : undefined, "aria-label": item.title, children: item.icon && _jsx(item.icon, { className: "h-5 w-5" }) }) }), _jsx(TooltipContent, { side: "right", sideOffset: 8, className: "bg-popover text-popover-foreground border shadow-md", children: _jsx("p", { className: "font-medium", children: item.title }) })] }, index))) }) }));
}
