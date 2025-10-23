import { jsx as _jsx } from "react/jsx-runtime";
import * as React from 'react';
import { cn } from '../lib/utils';
const Checkbox = React.forwardRef(({ className, ...props }, ref) => {
    return (_jsx("input", { type: "checkbox", className: cn("h-4 w-4 rounded border border-input bg-background ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50", className), ref: ref, ...props }));
});
Checkbox.displayName = 'Checkbox';
export { Checkbox };
