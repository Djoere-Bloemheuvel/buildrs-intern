import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@newbuildrs/ui';
import { Button } from '@newbuildrs/ui';
import { Badge } from '@newbuildrs/ui';
import { Input } from '@newbuildrs/ui';
import { CreditCard, ArrowRight, AlertCircle, CheckCircle } from 'lucide-react';
import { useLeadAllocation } from '../hooks/useLeadAllocation';
import { useTenant } from '../../../contexts/TenantContext';
// import { toast } from '@newbuildrs/ui';

interface LeadAllocationCardProps {
  campaignId: string;
  campaignName: string;
  availableLeadsInSegments: number;
  selectedSegmentIds: string[];
  onAllocationComplete?: (allocatedCount: number) => void;
  className?: string;
}

export const LeadAllocationCard: React.FC<LeadAllocationCardProps> = ({
  campaignId,
  campaignName,
  availableLeadsInSegments,
  selectedSegmentIds,
  onAllocationComplete,
  className
}) => {
  const { activeClientId } = useTenant();
  const { 
    status, 
    allocateLeads, 
    deallocateLeads, 
    canAllocateLeads, 
    getCampaignAllocatedLeads,
    refreshStatus 
  } = useLeadAllocation(activeClientId);

  const [requestedAmount, setRequestedAmount] = useState<number>(0);
  const [currentlyAllocated, setCurrentlyAllocated] = useState<number>(0);
  const [isAllocating, setIsAllocating] = useState(false);
  const [isDeallocating, setIsDeallocating] = useState(false);
  const [validationMessage, setValidationMessage] = useState<string>('');

  // Fetch currently allocated leads for this campaign
  useEffect(() => {
    const fetchAllocated = async () => {
      if (campaignId && activeClientId) {
        const allocated = await getCampaignAllocatedLeads(campaignId);
        setCurrentlyAllocated(allocated);
      }
    };
    
    fetchAllocated();
  }, [campaignId, activeClientId, getCampaignAllocatedLeads]);

  // Validate requested amount
  useEffect(() => {
    const validateAmount = async () => {
      if (requestedAmount <= 0) {
        setValidationMessage('');
        return;
      }

      if (requestedAmount > availableLeadsInSegments) {
        setValidationMessage(`Maximaal ${availableLeadsInSegments.toLocaleString('nl-NL')} leads beschikbaar in geselecteerde segmenten`);
        return;
      }

      if (activeClientId) {
        const result = await canAllocateLeads(requestedAmount);
        if (!result.canAllocate) {
          setValidationMessage(result.message || 'Niet genoeg credits beschikbaar');
        } else {
          setValidationMessage('');
        }
      }
    };

    validateAmount();
  }, [requestedAmount, availableLeadsInSegments, activeClientId, canAllocateLeads]);

  const handleAllocate = async () => {
    if (!activeClientId || requestedAmount <= 0) return;

    setIsAllocating(true);
    try {
      const result = await allocateLeads(
        campaignId,
        campaignName,
        requestedAmount,
        selectedSegmentIds
      );

      if (result.success) {
        console.log('✅ Leads toegewezen:', result.message);
        
        setCurrentlyAllocated(prev => prev + requestedAmount);
        setRequestedAmount(0);
        onAllocationComplete?.(requestedAmount);
      } else {
        console.error('❌ Fout bij toewijzen:', result.message);
      }
    } catch (error) {
      console.error('❌ Onverwachte fout bij toewijzen:', error);
    } finally {
      setIsAllocating(false);
    }
  };

  const handleDeallocate = async () => {
    if (!activeClientId || currentlyAllocated <= 0) return;

    setIsDeallocating(true);
    try {
      const result = await deallocateLeads(
        campaignId,
        currentlyAllocated,
        'manual_adjustment'
      );

      if (result.success) {
        console.log('✅ Leads teruggekregen:', result.message);
        
        setCurrentlyAllocated(0);
      } else {
        console.error('❌ Fout bij terugkrijgen:', result.message);
      }
    } catch (error) {
      console.error('❌ Onverwachte fout bij terugkrijgen:', error);
    } finally {
      setIsDeallocating(false);
    }
  };

  const canAllocateRequested = validationMessage === '' && requestedAmount > 0;
  const availableCredits = status?.today.leadsRemaining || 0;
  const maxAllowable = Math.min(availableCredits, availableLeadsInSegments);

  return (
    <Card className={className}>
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-muted-foreground" />
            <CardTitle className="text-sm font-medium">
              Lead Credits Toewijzen
            </CardTitle>
          </div>
          {currentlyAllocated > 0 && (
            <Badge variant="secondary" className="text-xs">
              {currentlyAllocated.toLocaleString('nl-NL')} toegewezen
            </Badge>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Current allocation status */}
        {currentlyAllocated > 0 && (
          <div className="bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-800 rounded-lg p-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-green-600 dark:text-green-400" />
                <span className="text-sm text-green-700 dark:text-green-300">
                  {currentlyAllocated.toLocaleString('nl-NL')} leads toegewezen aan deze campagne
                </span>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={handleDeallocate}
                disabled={isDeallocating}
                className="text-xs"
              >
                {isDeallocating ? 'Bezig...' : 'Terugkrijgen'}
              </Button>
            </div>
          </div>
        )}

        {/* Allocation form */}
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <div className="flex-1">
              <Input
                type="number"
                placeholder="Aantal leads"
                value={requestedAmount || ''}
                onChange={(e) => setRequestedAmount(parseInt(e.target.value) || 0)}
                min={0}
                max={maxAllowable}
                className="text-sm"
              />
            </div>
            <Button
              onClick={handleAllocate}
              disabled={!canAllocateRequested || isAllocating}
              size="sm"
              className="whitespace-nowrap"
            >
              {isAllocating ? 'Bezig...' : (
                <>
                  Toewijzen
                  <ArrowRight className="w-3 h-3 ml-1" />
                </>
              )}
            </Button>
          </div>

          {/* Quick allocation buttons */}
          <div className="flex gap-2">
            {[50, 100, 200].map((amount) => (
              <Button
                key={amount}
                variant="outline"
                size="sm"
                onClick={() => setRequestedAmount(Math.min(amount, maxAllowable))}
                disabled={amount > maxAllowable}
                className="text-xs flex-1"
              >
                {amount}
              </Button>
            ))}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setRequestedAmount(maxAllowable)}
              disabled={maxAllowable <= 0}
              className="text-xs flex-1"
            >
              Max
            </Button>
          </div>

          {/* Validation message */}
          {validationMessage && (
            <div className="flex items-center gap-2 text-xs text-amber-600 dark:text-amber-400">
              <AlertCircle className="w-3 h-3" />
              <span>{validationMessage}</span>
            </div>
          )}

          {/* Info */}
          <div className="text-xs text-muted-foreground space-y-1">
            <div>• Beschikbare credits vandaag: {availableCredits.toLocaleString('nl-NL')}</div>
            <div>• Leads in segmenten: {availableLeadsInSegments.toLocaleString('nl-NL')}</div>
            <div>• Maximaal toe te wijzen: {maxAllowable.toLocaleString('nl-NL')}</div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};