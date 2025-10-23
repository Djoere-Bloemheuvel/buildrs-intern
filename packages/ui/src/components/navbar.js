import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Menu } from 'lucide-react';
import { Button } from './button';
import { Logo } from './logo';
import { ThemeToggle } from './theme-toggle';
import { cn } from '../lib/utils';
export function Navbar({ title = 'Buildrs', onMenuClick, children, className, showLogo = true, rightActions }) {
    return (_jsx("header", { className: cn('fixed top-0 z-50 w-full border-b bg-background', className), children: _jsxs("div", { className: "container flex h-14 items-center", children: [_jsxs("div", { className: "flex items-center space-x-4", children: [onMenuClick && (_jsx(Button, { variant: "ghost", size: "icon", className: "md:hidden", onClick: onMenuClick, "aria-label": "Toggle menu", children: _jsx(Menu, { className: "h-5 w-5" }) })), _jsx("div", { className: "flex items-center space-x-2", children: showLogo ? (_jsx(Logo, { size: "sm" })) : (_jsx("h1", { className: "text-lg font-semibold", children: title })) })] }), _jsxs("div", { className: "flex flex-1 items-center justify-between space-x-2 md:justify-end", children: [_jsx("div", { className: "w-full flex-1 md:w-auto md:flex-none", children: children }), _jsxs("nav", { className: "flex items-center space-x-2", children: [_jsx(ThemeToggle, {}), rightActions] })] })] }) }));
}
