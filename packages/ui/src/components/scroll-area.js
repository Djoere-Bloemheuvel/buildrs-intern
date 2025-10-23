import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import * as React from 'react';
import * as ScrollAreaPrimitive from '@radix-ui/react-scroll-area';
import { cn } from '../lib/utils';
const ScrollArea = React.forwardRef(({ className, children, orientation = 'vertical', ...props }, ref) => (_jsxs(ScrollAreaPrimitive.Root, { ref: ref, className: cn('relative overflow-hidden', className), ...props, children: [_jsx(ScrollAreaPrimitive.Viewport, { className: "h-full w-full rounded-[inherit]", children: children }), (orientation === 'vertical' || orientation === 'both') && (_jsx(ScrollBar, { orientation: "vertical" })), (orientation === 'horizontal' || orientation === 'both') && (_jsx(ScrollBar, { orientation: "horizontal" })), _jsx(ScrollAreaPrimitive.Corner, {})] })));
ScrollArea.displayName = 'ScrollArea';
const ScrollBar = React.forwardRef(({ className, orientation = 'vertical', ...props }, ref) => (_jsx(ScrollAreaPrimitive.ScrollAreaScrollbar, { ref: ref, orientation: orientation, className: cn('flex touch-none select-none transition-colors', orientation === 'vertical' && 'h-full w-2.5 border-l border-l-transparent p-[1px]', orientation === 'horizontal' && 'h-2.5 border-t border-t-transparent p-[1px]', className), ...props, children: _jsx(ScrollAreaPrimitive.ScrollAreaThumb, { className: "relative flex-1 rounded-full bg-muted-foreground/30 hover:bg-muted-foreground/40" }) })));
ScrollBar.displayName = 'ScrollBar';
export { ScrollArea, ScrollBar };
