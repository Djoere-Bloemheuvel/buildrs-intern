import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Button } from '@newbuildrs/ui';
export function GradientBorderButton({ children, onClick, disabled = false, className = '', icon: Icon, iconPosition = 'left', variant = 'light', size = 'md', type = 'button', loading = false }) {
    const sizeClasses = {
        sm: 'px-4 py-1.5 text-sm',
        md: 'px-6 py-2 text-sm',
        lg: 'px-8 py-2.5 text-base'
    };
    const gradientClasses = variant === 'dark'
        ? 'bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 p-[2px]'
        : 'bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 p-[1px]';
    const backgroundClasses = variant === 'dark'
        ? 'bg-gray-900 hover:bg-gray-800'
        : 'bg-background hover:bg-muted';
    const textClasses = variant === 'dark'
        ? 'text-white'
        : 'text-foreground';
    const borderRadius = size === 'lg' ? 'rounded-lg' : 'rounded-md';
    return (_jsxs("div", { className: "relative", children: [_jsx("div", { className: `absolute inset-0 ${borderRadius} ${gradientClasses}`, children: _jsx("div", { className: `h-full w-full ${borderRadius} ${backgroundClasses}` }) }), _jsx(Button, { type: type, onClick: onClick, disabled: disabled || loading, className: `
          relative 
          ${sizeClasses[size]} 
          font-semibold 
          ${backgroundClasses}
          ${textClasses}
          border-0 
          ${borderRadius} 
          transition-colors 
          disabled:opacity-50
          ${className}
        `, children: loading ? (_jsxs("div", { className: "flex items-center", children: [_jsx("div", { className: "w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin mr-2" }), children] })) : (_jsxs("div", { className: "flex items-center", children: [Icon && iconPosition === 'left' && (_jsx(Icon, { className: "h-4 w-4 mr-2" })), children, Icon && iconPosition === 'right' && (_jsx(Icon, { className: "h-4 w-4 ml-2" }))] })) })] }));
}
