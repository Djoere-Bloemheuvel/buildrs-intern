import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState } from 'react';
import { Button } from '@newbuildrs/ui';
import { Mail, Users, X, Zap } from 'lucide-react';
import { CampaignSelectionModal } from './CampaignSelectionModal';
import { SmartConversionModal } from '../../modules/database/components/SmartConversionModal';
import { CreditConfirmationDialog } from '../credits/CreditConfirmationDialog';
import { convertLeads, showConversionToast } from '../../modules/database/services/conversionApi';
import { useCredits } from '../../hooks/useCredits';
import { useTenant } from '../../contexts/TenantContext';
export function BulkActionsBar({ selectedCount, selectedContactIds, onClearSelection, onRefetch }) {
    const [campaignModalOpen, setCampaignModalOpen] = useState(false);
    const [smartConversionOpen, setSmartConversionOpen] = useState(false);
    const [creditDialogOpen, setCreditDialogOpen] = useState(false);
    const [converting, setConverting] = useState(false);
    const { refreshAfterUsage } = useCredits();
    const { activeClientId, loading: tenantLoading } = useTenant();
    // Don't render anything if tenant is still loading or no client is available
    if (tenantLoading || !activeClientId) {
        return null;
    }
    const handleDirectConversion = async () => {
        console.log('🔄 BulkActionsBar.handleDirectConversion()', {
            hasActiveClientId: !!activeClientId,
            activeClientId,
            selectedContactIdsLength: selectedContactIds.length
        });
        if (!activeClientId) {
            console.error('❌ No active client ID available for conversion');
            showConversionToast('Geen actieve client gevonden. Probeer opnieuw in te loggen.', 'error');
            return;
        }
        if (selectedContactIds.length === 0) {
            showConversionToast('Geen contacten geselecteerd', 'error');
            return;
        }
        setConverting(true);
        try {
            const result = await convertLeads(selectedContactIds, activeClientId);
            if (result.success) {
                // Refresh credits after usage
                await refreshAfterUsage(result.count);
                // Show success toast
                showConversionToast(`${result.count} contacten succesvol geconverteerd`, 'success');
                // Clear selection and refresh table
                onClearSelection();
                onRefetch();
            }
            else {
                showConversionToast(result.error || 'Conversie mislukt', 'error');
            }
        }
        catch (error) {
            showConversionToast('Er is een fout opgetreden tijdens de conversie', 'error');
        }
        finally {
            setConverting(false);
        }
    };
    return (_jsxs(_Fragment, { children: [_jsx("div", { className: "fixed bottom-6 left-1/2 transform -translate-x-1/2 z-50", children: _jsxs("div", { className: "bg-primary text-primary-foreground px-6 py-3 rounded-full shadow-lg border border-primary/20 flex items-center gap-4", children: [_jsxs("div", { className: "flex items-center gap-2", children: [_jsx(Users, { className: "h-4 w-4" }), _jsxs("span", { className: "text-sm font-medium", children: [selectedCount, " contact", selectedCount !== 1 ? 'en' : '', " geselecteerd"] })] }), _jsx("div", { className: "h-4 border-l border-primary-foreground/20" }), _jsxs("div", { className: "flex items-center gap-2", children: [_jsxs(Button, { variant: "secondary", size: "sm", onClick: () => setCreditDialogOpen(true), className: "bg-white/90 hover:bg-white dark:bg-white/20 dark:hover:bg-white/30 text-primary dark:text-primary-foreground border-white/50 dark:border-white/20", disabled: selectedCount === 0 || !activeClientId, title: !activeClientId ? 'Geen actieve client beschikbaar' : undefined, children: [_jsx(Zap, { className: "h-4 w-4 mr-2" }), "Converteren"] }), _jsxs(Button, { variant: "secondary", size: "sm", onClick: () => setSmartConversionOpen(true), className: "bg-white/90 hover:bg-white dark:bg-white/20 dark:hover:bg-white/30 text-primary dark:text-primary-foreground border-white/50 dark:border-white/20", children: [_jsx(Zap, { className: "h-4 w-4 mr-2" }), "Smart Conversie"] }), _jsxs(Button, { variant: "secondary", size: "sm", onClick: () => setCampaignModalOpen(true), className: "bg-white/90 hover:bg-white dark:bg-white/20 dark:hover:bg-white/30 text-primary dark:text-primary-foreground border-white/50 dark:border-white/20", children: [_jsx(Mail, { className: "h-4 w-4 mr-2" }), "Toevoegen aan Campagne"] }), _jsx(Button, { variant: "ghost", size: "sm", onClick: onClearSelection, className: "hover:bg-white/10 text-primary-foreground", children: _jsx(X, { className: "h-4 w-4" }) })] })] }) }), _jsx(CampaignSelectionModal, { open: campaignModalOpen, onOpenChange: setCampaignModalOpen, selectedContactIds: selectedContactIds, selectedCount: selectedCount }), _jsx(CreditConfirmationDialog, { open: creditDialogOpen, onOpenChange: setCreditDialogOpen, creditType: "lead_conversion", creditAmount: 1, bulkCount: selectedCount, actionDescription: "Converteer geselecteerde leads naar contacten", onConfirm: handleDirectConversion }), _jsx(SmartConversionModal, { open: smartConversionOpen, onOpenChange: setSmartConversionOpen, selectedContactIds: selectedContactIds })] }));
}
