import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  Button,
  Label,
  Card,
  CardContent,
  Badge
} from '@newbuildrs/ui';
import { Mail, Users2, Zap, Clock, CheckCircle } from 'lucide-react';
import { campaignIntegration } from '../services/campaignIntegration';
import type { CampaignLinkDialogProps } from '../types/segments.types';

export const CampaignLinkDialog: React.FC<CampaignLinkDialogProps> = ({
  isOpen,
  onClose,
  segment,
  onCreateCampaign
}) => {
  const [selectedChannel, setSelectedChannel] = useState<'email' | 'linkedin'>('email');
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
    } catch (error) {
      console.error('Error creating campaign:', error);
    } finally {
      setIsCreating(false);
    }
  };

  const handleClose = () => {
    setCreated(false);
    setIsCreating(false);
    onClose();
  };

  const getChannelIcon = (channel: 'email' | 'linkedin') => {
    return channel === 'email' ? <Mail className="h-5 w-5" /> : <Users2 className="h-5 w-5" />;
  };

  const getChannelDescription = (channel: 'email' | 'linkedin') => {
    return channel === 'email' 
      ? 'Direct email outreach naar je doelgroep'
      : 'LinkedIn berichten en connectie verzoeken';
  };

  if (created) {
    return (
      <Dialog open={isOpen} onOpenChange={handleClose}>
        <DialogContent className="max-w-md">
          <div className="text-center py-6 space-y-4">
            <div className="mx-auto w-16 h-16 bg-green-100 dark:bg-green-900/20 rounded-full flex items-center justify-center">
              <CheckCircle className="h-8 w-8 text-green-600 dark:text-green-400" />
            </div>
            <div className="space-y-2">
              <h3 className="text-lg font-semibold">Campagne gemaakt!</h3>
              <p className="text-sm text-muted-foreground">
                Je campagne wordt nu voorbereid. Je wordt doorgeleid naar de Lead Engine.
              </p>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <Zap className="h-5 w-5" />
            <span>Campagne maken voor "{segment.name}"</span>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Segment Overview */}
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <h4 className="font-medium">{segment.name}</h4>
                  <p className="text-sm text-muted-foreground">{segment.description}</p>
                </div>
                <Badge variant="secondary" className="flex items-center space-x-1">
                  <Users2 className="h-3 w-3" />
                  <span>{segment.lead_count.toLocaleString('nl-NL')} leads</span>
                </Badge>
              </div>
            </CardContent>
          </Card>

          {/* Channel Selection */}
          <div className="space-y-4">
            <div>
              <Label className="text-base font-medium">Kies je campagne type:</Label>
              <p className="text-sm text-muted-foreground mt-1">
                Selecteer het kanaal waarmee je je doelgroep wilt bereiken
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Email Option */}
              <Card 
                className={`cursor-pointer transition-colors ${selectedChannel === 'email' ? 'ring-2 ring-primary bg-primary/5' : 'hover:bg-muted/50'}`}
                onClick={() => setSelectedChannel('email')}
              >
                <CardContent className="pt-4">
                  <div className="flex items-center space-x-2 mb-3">
                    <div className={`w-4 h-4 rounded-full border-2 ${selectedChannel === 'email' ? 'bg-primary border-primary' : 'border-border'}`}>
                      {selectedChannel === 'email' && <div className="w-2 h-2 bg-white rounded-full mx-auto mt-0.5"></div>}
                    </div>
                    <Label className="flex items-center space-x-2 cursor-pointer">
                      {getChannelIcon('email')}
                      <span className="font-medium">Email Campagne</span>
                    </Label>
                  </div>
                  <p className="text-sm text-muted-foreground pl-6">
                    {getChannelDescription('email')}
                  </p>
                  <div className="flex items-center space-x-4 mt-3 pl-6">
                    <div className="flex items-center space-x-1 text-xs text-muted-foreground">
                      <Clock className="h-3 w-3" />
                      <span>5-10 min setup</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* LinkedIn Option */}
              <Card 
                className={`cursor-pointer transition-colors ${selectedChannel === 'linkedin' ? 'ring-2 ring-primary bg-primary/5' : 'hover:bg-muted/50'}`}
                onClick={() => setSelectedChannel('linkedin')}
              >
                <CardContent className="pt-4">
                  <div className="flex items-center space-x-2 mb-3">
                    <div className={`w-4 h-4 rounded-full border-2 ${selectedChannel === 'linkedin' ? 'bg-primary border-primary' : 'border-border'}`}>
                      {selectedChannel === 'linkedin' && <div className="w-2 h-2 bg-white rounded-full mx-auto mt-0.5"></div>}
                    </div>
                    <Label className="flex items-center space-x-2 cursor-pointer">
                      {getChannelIcon('linkedin')}
                      <span className="font-medium">LinkedIn Campagne</span>
                    </Label>
                  </div>
                  <p className="text-sm text-muted-foreground pl-6">
                    {getChannelDescription('linkedin')}
                  </p>
                  <div className="flex items-center space-x-4 mt-3 pl-6">
                    <div className="flex items-center space-x-1 text-xs text-muted-foreground">
                      <Clock className="h-3 w-3" />
                      <span>10-15 min setup</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleClose} disabled={isCreating}>
            Annuleren
          </Button>
          <Button onClick={handleCreateCampaign} disabled={isCreating}>
            {isCreating ? (
              <>
                <Clock className="h-4 w-4 mr-2 animate-spin" />
                Campagne maken...
              </>
            ) : (
              <>
                <Zap className="h-4 w-4 mr-2" />
                Campagne maken
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};