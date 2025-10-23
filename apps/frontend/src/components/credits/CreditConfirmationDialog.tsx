import { useState } from 'react';
import { Button, Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@newbuildrs/ui';
import { Mail, Users, AlertTriangle, Coins } from 'lucide-react';
import { useCredits } from '../../hooks/useCredits';

export interface CreditConfirmationProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void | Promise<void>;
  creditType: 'email' | 'lead_conversion';
  creditAmount: number;
  actionDescription: string;
  itemDescription?: string;
  bulkCount?: number;
}

export function CreditConfirmationDialog({
  open,
  onOpenChange,
  onConfirm,
  creditType,
  creditAmount,
  actionDescription,
  itemDescription,
  bulkCount
}: CreditConfirmationProps) {
  const { credits, isLowBalance, formatNumber } = useCredits();
  const [confirming, setConfirming] = useState(false);

  const currentBalance = creditType === 'email' ? credits.email : credits.lead_conversion;
  const totalCost = creditAmount * (bulkCount || 1);
  const remainingBalance = currentBalance - totalCost;
  const hasInsufficientCredits = remainingBalance < 0;
  const willBeLowBalance = !hasInsufficientCredits && isLowBalance(remainingBalance, creditType);

  const handleConfirm = async () => {
    if (hasInsufficientCredits) return;
    
    setConfirming(true);
    try {
      await onConfirm();
      onOpenChange(false);
    } finally {
      setConfirming(false);
    }
  };

  const getCreditIcon = () => {
    return creditType === 'email' ? Mail : Users;
  };

  const getCreditName = () => {
    return creditType === 'email' ? 'Email' : 'Lead Conversie';
  };

  const getCreditColor = () => {
    if (hasInsufficientCredits) return 'text-red-600 dark:text-red-400';
    if (willBeLowBalance) return 'text-orange-600 dark:text-orange-400';
    return creditType === 'email' ? 'text-blue-600 dark:text-blue-400' : 'text-green-600 dark:text-green-400';
  };

  const getBgColor = () => {
    if (hasInsufficientCredits) return 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800';
    if (willBeLowBalance) return 'bg-orange-50 dark:bg-orange-900/20 border-orange-200 dark:border-orange-800';
    return creditType === 'email' 
      ? 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800'
      : 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800';
  };

  const CreditIcon = getCreditIcon();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Coins className="h-5 w-5 text-primary" />
            Credits Vereist
          </DialogTitle>
          <DialogDescription>
            {actionDescription}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Action Description */}
          <div className="text-center">
            <p className="text-sm text-muted-foreground">
              {actionDescription}
              {itemDescription && (
                <span className="block mt-1 font-medium text-foreground">
                  {itemDescription}
                </span>
              )}
              {bulkCount && bulkCount > 1 && (
                <span className="block mt-1 font-medium text-foreground">
                  {bulkCount} items
                </span>
              )}
            </p>
          </div>

          {/* Credit Cost Display */}
          <div className={`p-4 rounded-lg border ${getBgColor()}`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CreditIcon className={`h-4 w-4 ${getCreditColor()}`} />
                <span className="text-sm font-medium text-foreground">
                  {getCreditName()} Credits
                </span>
              </div>
              <div className="text-right">
                <div className={`text-sm font-semibold ${getCreditColor()}`}>
                  -{formatNumber(totalCost)}
                </div>
                {bulkCount && bulkCount > 1 && (
                  <div className="text-xs text-muted-foreground">
                    {creditAmount} × {bulkCount}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Balance Information */}
          <div className="space-y-2">
            <div className="flex justify-between items-center text-sm">
              <span className="text-muted-foreground">Huidige balans:</span>
              <span className="font-medium">{formatNumber(currentBalance)}</span>
            </div>
            <div className="flex justify-between items-center text-sm">
              <span className="text-muted-foreground">Na deze actie:</span>
              <span className={`font-medium ${
                hasInsufficientCredits 
                  ? 'text-red-600 dark:text-red-400' 
                  : willBeLowBalance 
                  ? 'text-orange-600 dark:text-orange-400'
                  : 'text-foreground'
              }`}>
                {hasInsufficientCredits ? 'Onvoldoende credits' : formatNumber(remainingBalance)}
              </span>
            </div>
          </div>

          {/* Warning Messages */}
          {hasInsufficientCredits && (
            <div className="flex items-start gap-2 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
              <AlertTriangle className="h-4 w-4 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
              <div className="text-sm">
                <p className="text-red-900 dark:text-red-100 font-medium">
                  Onvoldoende credits
                </p>
                <p className="text-red-700 dark:text-red-300 mt-1">
                  Je hebt {formatNumber(Math.abs(remainingBalance))} extra {getCreditName().toLowerCase()} credits nodig.
                </p>
              </div>
            </div>
          )}

          {willBeLowBalance && !hasInsufficientCredits && (
            <div className="flex items-start gap-2 p-3 bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800 rounded-lg">
              <AlertTriangle className="h-4 w-4 text-orange-600 dark:text-orange-400 flex-shrink-0 mt-0.5" />
              <div className="text-sm">
                <p className="text-orange-900 dark:text-orange-100 font-medium">
                  Lage credits balans waarschuwing
                </p>
                <p className="text-orange-700 dark:text-orange-300 mt-1">
                  Na deze actie heb je nog maar {formatNumber(remainingBalance)} credits over. Overweeg om credits bij te vullen.
                </p>
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="gap-2">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={confirming}
          >
            Annuleren
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={hasInsufficientCredits || confirming}
            className={
              hasInsufficientCredits 
                ? 'opacity-50 cursor-not-allowed'
                : willBeLowBalance
                ? 'bg-orange-600 hover:bg-orange-700'
                : ''
            }
          >
            {confirming ? (
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                Bevestigen...
              </div>
            ) : hasInsufficientCredits ? (
              'Onvoldoende Credits'
            ) : (
              'Bevestigen & Uitvoeren'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}