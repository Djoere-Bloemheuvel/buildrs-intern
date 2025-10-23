import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from 'react';
import { Button, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@newbuildrs/ui';
import { ChevronDown, Building2, Plus } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { tenantService } from '../../services/tenant';
import { logger } from '@newbuildrs/utils';
export const TenantSwitcher = ({ onClientChange }) => {
    const { session } = useAuth();
    const [clients, setClients] = useState([]);
    const [activeClientId, setActiveClientId] = useState(null);
    const [loading, setLoading] = useState(true);
    const loadClients = async () => {
        if (!session)
            return;
        setLoading(true);
        try {
            const [clientData, currentClientId] = await Promise.all([
                tenantService.getUserClients(session.user.id),
                tenantService.getActiveClientId(session.user.id)
            ]);
            setClients(clientData);
            setActiveClientId(currentClientId);
            // If no active client but has clients, set first as active
            if (!currentClientId && clientData.length > 0) {
                const firstClient = clientData[0];
                await tenantService.switchActiveClient(session.user.id, firstClient.id);
                setActiveClientId(firstClient.id);
                onClientChange?.(firstClient.id);
            }
        }
        catch (error) {
            logger.error('Error loading clients:', error);
        }
        finally {
            setLoading(false);
        }
    };
    useEffect(() => {
        loadClients();
    }, [session]);
    const handleSwitchClient = async (clientId) => {
        if (!session || clientId === activeClientId)
            return;
        setLoading(true);
        try {
            const success = await tenantService.switchActiveClient(session.user.id, clientId);
            if (success) {
                setActiveClientId(clientId);
                onClientChange?.(clientId);
            }
        }
        catch (error) {
            logger.error('Error switching client:', error);
        }
        finally {
            setLoading(false);
        }
    };
    if (!session || loading) {
        return (_jsxs(Button, { variant: "outline", size: "sm", disabled: true, children: [_jsx(Building2, { className: "mr-2 h-4 w-4" }), "Loading..."] }));
    }
    const activeClient = clients.find(c => c.id === activeClientId);
    if (clients.length === 0) {
        return null; // User provisioning will handle this
    }
    return (_jsxs(DropdownMenu, { children: [_jsx(DropdownMenuTrigger, { asChild: true, children: _jsxs(Button, { variant: "outline", size: "sm", children: [_jsx(Building2, { className: "mr-2 h-4 w-4" }), activeClient?.company_name || 'Select Client', _jsx(ChevronDown, { className: "ml-2 h-4 w-4" })] }) }), _jsxs(DropdownMenuContent, { align: "end", className: "w-48", children: [_jsx(DropdownMenuLabel, { children: "Switch Client" }), _jsx(DropdownMenuSeparator, {}), clients.map((client) => (_jsxs(DropdownMenuItem, { onClick: () => handleSwitchClient(client.id), className: activeClientId === client.id ? 'bg-accent' : '', children: [_jsx(Building2, { className: "mr-2 h-4 w-4" }), _jsxs("div", { className: "flex flex-col", children: [_jsx("span", { children: client.company_name }), _jsx("span", { className: "text-xs text-muted-foreground", children: "Owner" })] })] }, client.id))), _jsx(DropdownMenuSeparator, {}), _jsxs(DropdownMenuItem, { children: [_jsx(Plus, { className: "mr-2 h-4 w-4" }), "New Organization"] })] })] }));
};
