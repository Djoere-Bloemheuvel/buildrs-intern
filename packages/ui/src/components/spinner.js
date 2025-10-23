import { jsx as _jsx } from "react/jsx-runtime";
import * as React from 'react';
import { cva } from 'class-variance-authority';
import { cn } from '../lib/utils';
const spinnerVariants = cva('animate-spin rounded-full border-solid border-current border-r-transparent', {
    variants: {
        size: {
            sm: 'h-4 w-4 border-2',
            md: 'h-6 w-6 border-2',
            lg: 'h-8 w-8 border-3',
            xl: 'h-12 w-12 border-4',
        },
    },
    defaultVariants: {
        size: 'md',
    },
});
const Spinner = React.forwardRef(({ className, size, ...props }, ref) => {
    return (_jsx("div", { ref: ref, className: cn(spinnerVariants({ size }), className), role: "status", "aria-label": "Loading", ...props }));
});
Spinner.displayName = 'Spinner';
export { Spinner, spinnerVariants };
