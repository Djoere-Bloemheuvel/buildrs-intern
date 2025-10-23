import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, Button } from '@newbuildrs/ui';
import { Mail, X, ChevronDown } from 'lucide-react';
import { CreditConfirmationDialog } from '../credits/CreditConfirmationDialog';
import { logger } from '@newbuildrs/utils';

interface CampaignSelectionModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedContactIds: string[];
  selectedCount: number;
}

// Mock campagne data - dit zou normaal van een API komen
const mockCampaigns = [
  { id: '1', name: 'SaaS Outreach Q1 2025', status: 'actief' },
  { id: '2', name: 'E-commerce Partnership', status: 'actief' },
  { id: '3', name: 'Fintech Lead Generation', status: 'gepauzeerd' },
  { id: '6', name: 'Retail Technology', status: 'actief' },
  { id: '8', name: 'Manufacturing IoT', status: 'actief' },
];

const activeCampaigns = mockCampaigns.filter(c => c.status === 'actief');

export function CampaignSelectionModal({ 
  open, 
  onOpenChange, 
  selectedContactIds, 
  selectedCount 
}: CampaignSelectionModalProps) {
  const [selectedCampaign, setSelectedCampaign] = useState('');
  const [showConfirmation, setShowConfirmation] = useState(false);

  const handleCampaignSelect = () => {
    if (!selectedCampaign) return;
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
    } catch (error) {
      logger.error('Error adding contacts to campaign:', error);
      // TODO: Show error toast
    }
  };

  const selectedCampaignName = activeCampaigns.find(c => c.id === selectedCampaign)?.name || '';

  const resetForm = () => {
    setSelectedCampaign('');
    setShowConfirmation(false);
  };

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen) {
      resetForm();
    }
    onOpenChange(newOpen);
  };

  return (
    <>
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="max-w-lg">
          {/* Header */}
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Mail className="h-5 w-5 text-primary" />
              Toevoegen aan Campagne
            </DialogTitle>
            <DialogDescription>
              Selecteer een campagne om de geselecteerde contacten aan toe te voegen
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6">
            {/* Selection Summary */}
            <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
              <div className="flex items-center gap-2 text-blue-900 dark:text-blue-100">
                <Mail className="h-4 w-4" />
                <span className="text-sm font-medium">
                  {selectedCount} contact{selectedCount !== 1 ? 'en' : ''} geselecteerd voor campagne
                </span>
              </div>
              <p className="text-blue-700 dark:text-blue-300 text-xs mt-1">
                Deze contacten worden toegevoegd aan de geselecteerde campagne
              </p>
            </div>

            {/* Campaign Selection */}
            <div>
              <label className="text-sm font-medium text-foreground mb-2 block">
                Kies een actieve campagne *
              </label>
              <div className="relative">
                <select
                  value={selectedCampaign}
                  onChange={(e) => setSelectedCampaign(e.target.value)}
                  className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground focus:ring-2 focus:ring-primary focus:border-primary appearance-none cursor-pointer"
                >
                  <option value="">Selecteer campagne...</option>
                  {activeCampaigns.map(campaign => (
                    <option key={campaign.id} value={campaign.id}>
                      {campaign.name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
              </div>
              {activeCampaigns.length === 0 && (
                <p className="text-orange-600 text-xs mt-1">
                  ⚠️ Geen actieve campagnes beschikbaar. Maak eerst een campagne aan.
                </p>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-between pt-4">
              <Button 
                variant="ghost" 
                onClick={() => handleOpenChange(false)}
              >
                Annuleren
              </Button>
              
              <Button 
                onClick={handleCampaignSelect}
                disabled={!selectedCampaign}
                className="bg-primary hover:bg-primary/90 text-primary-foreground px-6"
              >
                <Mail className="w-4 h-4 mr-2" />
                Toevoegen aan Campagne
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <CreditConfirmationDialog
        open={showConfirmation}
        onOpenChange={setShowConfirmation}
        onConfirm={handleConfirmAddToCampaign}
        creditType="email"
        creditAmount={1}
        bulkCount={selectedCount}
        actionDescription="Contacten toevoegen aan campagne"
        itemDescription={selectedCampaignName}
      />
    </>
  );
}