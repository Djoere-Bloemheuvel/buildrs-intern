import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, Button, Label, Card, CardContent, Badge } from '@newbuildrs/ui';
import { Mail, Users2, Zap, Clock, CheckCircle } from 'lucide-react';
export const CampaignLinkDialog = ({ isOpen, onClose, segment, onCreateCampaign }) => {
    const [selectedChannel, setSelectedChannel] = useState('email');
    const [isCreating, setIsCreating] = useState(false);
    const [created, setCreated] = useState(false);
    const handleCreateCampaign = async () => {
        setIsCreating(true);
        try {
            // Call the parent component's handler
            await onCreateCampaign(segment);
            setCreated(true);
            // Auto-close after 2 seconds
            setTimeout(() => {
                handleClose();
            }, 2000);
        }
        catch (error) {
            console.error('Error creating campaign:', error);
        }
        finally {
            setIsCreating(false);
        }
    };
    const handleClose = () => {
        setCreated(false);
        setIsCreating(false);
        onClose();
    };
    const getChannelIcon = (channel) => {
        return channel === 'email' ? _jsx(Mail, { className: "h-5 w-5" }) : _jsx(Users2, { className: "h-5 w-5" });
    };
    const getChannelDescription = (channel) => {
        return channel === 'email'
            ? 'Direct email outreach naar je doelgroep'
            : 'LinkedIn berichten en connectie verzoeken';
    };
    if (created) {
        return (_jsx(Dialog, { open: isOpen, onOpenChange: handleClose, children: _jsx(DialogContent, { className: "max-w-md", children: _jsxs("div", { className: "text-center py-6 space-y-4", children: [_jsx("div", { className: "mx-auto w-16 h-16 bg-green-100 dark:bg-green-900/20 rounded-full flex items-center justify-center", children: _jsx(CheckCircle, { className: "h-8 w-8 text-green-600 dark:text-green-400" }) }), _jsxs("div", { className: "space-y-2", children: [_jsx("h3", { className: "text-lg font-semibold", children: "Campagne gemaakt!" }), _jsx("p", { className: "text-sm text-muted-foreground", children: "Je campagne wordt nu voorbereid. Je wordt doorgeleid naar de Lead Engine." })] })] }) }) }));
    }
    return (_jsx(Dialog, { open: isOpen, onOpenChange: handleClose, children: _jsxs(DialogContent, { className: "max-w-2xl", children: [_jsx(DialogHeader, { children: _jsxs(DialogTitle, { className: "flex items-center space-x-2", children: [_jsx(Zap, { className: "h-5 w-5" }), _jsxs("span", { children: ["Campagne maken voor \"", segment.name, "\""] })] }) }), _jsxs("div", { className: "space-y-6", children: [_jsx(Card, { children: _jsx(CardContent, { className: "pt-6", children: _jsxs("div", { className: "flex items-center justify-between", children: [_jsxs("div", { className: "space-y-1", children: [_jsx("h4", { className: "font-medium", children: segment.name }), _jsx("p", { className: "text-sm text-muted-foreground", children: segment.description })] }), _jsxs(Badge, { variant: "secondary", className: "flex items-center space-x-1", children: [_jsx(Users2, { className: "h-3 w-3" }), _jsxs("span", { children: [segment.lead_count.toLocaleString('nl-NL'), " leads"] })] })] }) }) }), _jsxs("div", { className: "space-y-4", children: [_jsxs("div", { children: [_jsx(Label, { className: "text-base font-medium", children: "Kies je campagne type:" }), _jsx("p", { className: "text-sm text-muted-foreground mt-1", children: "Selecteer het kanaal waarmee je je doelgroep wilt bereiken" })] }), _jsxs("div", { className: "grid grid-cols-1 md:grid-cols-2 gap-4", children: [_jsx(Card, { className: `cursor-pointer transition-colors ${selectedChannel === 'email' ? 'ring-2 ring-primary bg-primary/5' : 'hover:bg-muted/50'}`, onClick: () => setSelectedChannel('email'), children: _jsxs(CardContent, { className: "pt-4", children: [_jsxs("div", { className: "flex items-center space-x-2 mb-3", children: [_jsx("div", { className: `w-4 h-4 rounded-full border-2 ${selectedChannel === 'email' ? 'bg-primary border-primary' : 'border-border'}`, children: selectedChannel === 'email' && _jsx("div", { className: "w-2 h-2 bg-white rounded-full mx-auto mt-0.5" }) }), _jsxs(Label, { className: "flex items-center space-x-2 cursor-pointer", children: [getChannelIcon('email'), _jsx("span", { className: "font-medium", children: "Email Campagne" })] })] }), _jsx("p", { className: "text-sm text-muted-foreground pl-6", children: getChannelDescription('email') }), _jsx("div", { className: "flex items-center space-x-4 mt-3 pl-6", children: _jsxs("div", { className: "flex items-center space-x-1 text-xs text-muted-foreground", children: [_jsx(Clock, { className: "h-3 w-3" }), _jsx("span", { children: "5-10 min setup" })] }) })] }) }), _jsx(Card, { className: `cursor-pointer transition-colors ${selectedChannel === 'linkedin' ? 'ring-2 ring-primary bg-primary/5' : 'hover:bg-muted/50'}`, onClick: () => setSelectedChannel('linkedin'), children: _jsxs(CardContent, { className: "pt-4", children: [_jsxs("div", { className: "flex items-center space-x-2 mb-3", children: [_jsx("div", { className: `w-4 h-4 rounded-full border-2 ${selectedChannel === 'linkedin' ? 'bg-primary border-primary' : 'border-border'}`, children: selectedChannel === 'linkedin' && _jsx("div", { className: "w-2 h-2 bg-white rounded-full mx-auto mt-0.5" }) }), _jsxs(Label, { className: "flex items-center space-x-2 cursor-pointer", children: [getChannelIcon('linkedin'), _jsx("span", { className: "font-medium", children: "LinkedIn Campagne" })] })] }), _jsx("p", { className: "text-sm text-muted-foreground pl-6", children: getChannelDescription('linkedin') }), _jsx("div", { className: "flex items-center space-x-4 mt-3 pl-6", children: _jsxs("div", { className: "flex items-center space-x-1 text-xs text-muted-foreground", children: [_jsx(Clock, { className: "h-3 w-3" }), _jsx("span", { children: "10-15 min setup" })] }) })] }) })] })] })] }), _jsxs(DialogFooter, { children: [_jsx(Button, { variant: "outline", onClick: handleClose, disabled: isCreating, children: "Annuleren" }), _jsx(Button, { onClick: handleCreateCampaign, disabled: isCreating, children: isCreating ? (_jsxs(_Fragment, { children: [_jsx(Clock, { className: "h-4 w-4 mr-2 animate-spin" }), "Campagne maken..."] })) : (_jsxs(_Fragment, { children: [_jsx(Zap, { className: "h-4 w-4 mr-2" }), "Campagne maken"] })) })] })] }) }));
};
