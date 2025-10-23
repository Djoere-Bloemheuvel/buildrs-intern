import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, Button } from '@newbuildrs/ui';
import { Mail, ChevronDown } from 'lucide-react';
import { CreditConfirmationDialog } from '../credits/CreditConfirmationDialog';
import { logger } from '@newbuildrs/utils';
// Mock campagne data - dit zou normaal van een API komen
const mockCampaigns = [
    { id: '1', name: 'SaaS Outreach Q1 2025', status: 'actief' },
    { id: '2', name: 'E-commerce Partnership', status: 'actief' },
    { id: '3', name: 'Fintech Lead Generation', status: 'gepauzeerd' },
    { id: '6', name: 'Retail Technology', status: 'actief' },
    { id: '8', name: 'Manufacturing IoT', status: 'actief' },
];
const activeCampaigns = mockCampaigns.filter(c => c.status === 'actief');
export function CampaignSelectionModal({ open, onOpenChange, selectedContactIds, selectedCount }) {
    const [selectedCampaign, setSelectedCampaign] = useState('');
    const [showConfirmation, setShowConfirmation] = useState(false);
    const handleCampaignSelect = () => {
        if (!selectedCampaign)
            return;
        setShowConfirmation(true);
    };
    const handleConfirmAddToCampaign = async () => {
        try {
            // Hier zou normaal de API call komen om contacten aan campagne toe te voegen
            logger.debug(`Adding ${selectedCount} contacts to campaign ${selectedCampaign}`);
            // Simuleer API delay
            await new Promise(resolve => setTimeout(resolve, 1500));
            // Sluit modals
            setShowConfirmation(false);
            onOpenChange(false);
            // Reset selectie
            setSelectedCampaign('');
            // TODO: Show success toast
            logger.debug('Contacten succesvol toegevoegd aan campagne!');
        }
        catch (error) {
            logger.error('Error adding contacts to campaign:', error);
            // TODO: Show error toast
        }
    };
    const selectedCampaignName = activeCampaigns.find(c => c.id === selectedCampaign)?.name || '';
    const resetForm = () => {
        setSelectedCampaign('');
        setShowConfirmation(false);
    };
    const handleOpenChange = (newOpen) => {
        if (!newOpen) {
            resetForm();
        }
        onOpenChange(newOpen);
    };
    return (_jsxs(_Fragment, { children: [_jsx(Dialog, { open: open, onOpenChange: handleOpenChange, children: _jsxs(DialogContent, { className: "max-w-lg", children: [_jsxs(DialogHeader, { children: [_jsxs(DialogTitle, { className: "flex items-center gap-2", children: [_jsx(Mail, { className: "h-5 w-5 text-primary" }), "Toevoegen aan Campagne"] }), _jsx(DialogDescription, { children: "Selecteer een campagne om de geselecteerde contacten aan toe te voegen" })] }), _jsxs("div", { className: "space-y-6", children: [_jsxs("div", { className: "bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4", children: [_jsxs("div", { className: "flex items-center gap-2 text-blue-900 dark:text-blue-100", children: [_jsx(Mail, { className: "h-4 w-4" }), _jsxs("span", { className: "text-sm font-medium", children: [selectedCount, " contact", selectedCount !== 1 ? 'en' : '', " geselecteerd voor campagne"] })] }), _jsx("p", { className: "text-blue-700 dark:text-blue-300 text-xs mt-1", children: "Deze contacten worden toegevoegd aan de geselecteerde campagne" })] }), _jsxs("div", { children: [_jsx("label", { className: "text-sm font-medium text-foreground mb-2 block", children: "Kies een actieve campagne *" }), _jsxs("div", { className: "relative", children: [_jsxs("select", { value: selectedCampaign, onChange: (e) => setSelectedCampaign(e.target.value), className: "w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground focus:ring-2 focus:ring-primary focus:border-primary appearance-none cursor-pointer", children: [_jsx("option", { value: "", children: "Selecteer campagne..." }), activeCampaigns.map(campaign => (_jsx("option", { value: campaign.id, children: campaign.name }, campaign.id)))] }), _jsx(ChevronDown, { className: "absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" })] }), activeCampaigns.length === 0 && (_jsx("p", { className: "text-orange-600 text-xs mt-1", children: "\u26A0\uFE0F Geen actieve campagnes beschikbaar. Maak eerst een campagne aan." }))] }), _jsxs("div", { className: "flex items-center justify-between pt-4", children: [_jsx(Button, { variant: "ghost", onClick: () => handleOpenChange(false), children: "Annuleren" }), _jsxs(Button, { onClick: handleCampaignSelect, disabled: !selectedCampaign, className: "bg-primary hover:bg-primary/90 text-primary-foreground px-6", children: [_jsx(Mail, { className: "w-4 h-4 mr-2" }), "Toevoegen aan Campagne"] })] })] })] }) }), _jsx(CreditConfirmationDialog, { open: showConfirmation, onOpenChange: setShowConfirmation, onConfirm: handleConfirmAddToCampaign, creditType: "email", creditAmount: 1, bulkCount: selectedCount, actionDescription: "Contacten toevoegen aan campagne", itemDescription: selectedCampaignName })] }));
}
