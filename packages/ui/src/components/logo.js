import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { cn } from '../lib/utils';
export function Logo({ className, size = 'md' }) {
    const sizeClasses = {
        sm: 'h-6 w-6',
        md: 'h-8 w-8',
        lg: 'h-10 w-10',
    };
    const textSizeClasses = {
        sm: 'text-lg',
        md: 'text-xl',
        lg: 'text-2xl',
    };
    return (_jsxs("div", { className: cn('flex items-center space-x-2', className), children: [_jsx("div", { className: cn('flex items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-purple-600 text-white font-bold shadow-md', sizeClasses[size]), children: _jsx("span", { className: cn('font-semibold', textSizeClasses[size]), children: "B" }) }), _jsx("span", { className: cn('font-semibold tracking-tight', textSizeClasses[size]), children: "uildrs" })] }));
}
