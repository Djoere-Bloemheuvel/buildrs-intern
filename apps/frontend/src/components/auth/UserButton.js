import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { Button, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@newbuildrs/ui';
import { useAuth } from '../../contexts/AuthContext';
import { User, LogOut, Settings } from 'lucide-react';
export const UserButton = () => {
    const { session, signOut } = useAuth();
    const [loading, setLoading] = useState(false);
    if (!session)
        return null;
    const handleSignOut = async () => {
        setLoading(true);
        try {
            await signOut();
        }
        finally {
            setLoading(false);
        }
    };
    const displayName = session.user.fullName || session.user.email;
    const initials = displayName
        .split(' ')
        .map(n => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2);
    return (_jsxs(DropdownMenu, { children: [_jsx(DropdownMenuTrigger, { asChild: true, children: _jsx(Button, { variant: "outline", size: "sm", className: "relative h-8 w-8 rounded-full", children: _jsx("div", { className: "flex h-full w-full items-center justify-center text-xs font-medium", children: initials }) }) }), _jsxs(DropdownMenuContent, { className: "w-56", align: "end", forceMount: true, children: [_jsx(DropdownMenuLabel, { className: "font-normal", children: _jsxs("div", { className: "flex flex-col space-y-1", children: [_jsx("p", { className: "text-sm font-medium leading-none", children: session.user.fullName || 'User' }), _jsx("p", { className: "text-xs leading-none text-muted-foreground", children: session.user.email })] }) }), _jsx(DropdownMenuSeparator, {}), _jsxs(DropdownMenuItem, { children: [_jsx(User, { className: "mr-2 h-4 w-4" }), _jsx("span", { children: "Profile" })] }), _jsxs(DropdownMenuItem, { children: [_jsx(Settings, { className: "mr-2 h-4 w-4" }), _jsx("span", { children: "Settings" })] }), _jsx(DropdownMenuSeparator, {}), _jsxs(DropdownMenuItem, { onClick: handleSignOut, disabled: loading, children: [_jsx(LogOut, { className: "mr-2 h-4 w-4" }), _jsx("span", { children: loading ? 'Signing out...' : 'Sign out' })] })] })] }));
};
