import { ReactNode, useState } from 'react';
import { AlertTriangle, Crown, Zap, ArrowRight } from 'lucide-react';
import { Button, Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@newbuildrs/ui';
import { useSubscriptionContext } from '../../contexts/SubscriptionContext';

interface SubscriptionGuardProps {
  action: string;
  quantity?: number;
  children: ReactNode;
  fallback?: ReactNode;
  onUpgradeNeeded?: () => void;
}

export function SubscriptionGuard({
  action,
  quantity = 1,
  children,
  fallback,
  onUpgradeNeeded
}: SubscriptionGuardProps) {
  const { canPerformAction, subscription } = useSubscriptionContext();
  const [showUpgradeDialog, setShowUpgradeDialog] = useState(false);

  const actionCheck = canPerformAction(action, quantity);

  // If action is allowed, render children normally
  if (actionCheck.allowed) {
    return <>{children}</>;
  }

  // If no subscription at all, show upgrade needed
  if (!subscription?.subscription) {
    return (
      <div className="opacity-50 pointer-events-none">
        {fallback || children}
      </div>
    );
  }

  // If action requires upgrade, show disabled state with upgrade option
  if (actionCheck.requiresUpgrade) {
    return (
      <>
        <div className="relative">
          <div className="opacity-50 pointer-events-none">
            {fallback || children}
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowUpgradeDialog(true)}
            className="absolute inset-0 opacity-0 hover:opacity-100 transition-opacity bg-gradient-to-r from-orange-500 to-red-500 text-white border-none"
          >
            <Crown className="h-4 w-4 mr-2" />
            Upgrade Required
          </Button>
        </div>

        <UpgradeDialog
          open={showUpgradeDialog}
          onOpenChange={setShowUpgradeDialog}
          reason={actionCheck.reason}
          currentPlan={subscription.subscription.plan.display_name}
          onUpgrade={() => {
            setShowUpgradeDialog(false);
            onUpgradeNeeded?.();
          }}
        />
      </>
    );
  }

  return <>{fallback || children}</>;
}

interface UpgradeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  reason: string;
  currentPlan: string;
  onUpgrade: () => void;
}

function UpgradeDialog({ open, onOpenChange, reason, currentPlan, onUpgrade }: UpgradeDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Crown className="h-5 w-5 text-primary" />
            Upgrade Required
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Current Limitation */}
          <div className="bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800 rounded-lg p-4">
            <div className="flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 text-orange-600 dark:text-orange-400 flex-shrink-0 mt-0.5" />
              <div className="text-sm">
                <p className="text-orange-900 dark:text-orange-100 font-medium">
                  Plan Limit Reached
                </p>
                <p className="text-orange-700 dark:text-orange-300 mt-1">
                  {reason}
                </p>
              </div>
            </div>
          </div>

          {/* Current Plan Info */}
          <div className="text-center py-4">
            <p className="text-sm text-muted-foreground">
              You're currently on the{' '}
              <span className="font-semibold text-foreground">{currentPlan}</span> plan
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Upgrade to unlock more features and higher limits
            </p>
          </div>

          {/* Benefits Preview */}
          <div className="bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 rounded-lg p-4 border border-blue-200 dark:border-blue-800">
            <div className="flex items-center gap-2 mb-2">
              <Zap className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              <span className="text-sm font-medium text-blue-900 dark:text-blue-100">
                Unlock with Upgrade
              </span>
            </div>
            <ul className="text-xs text-blue-700 dark:text-blue-300 space-y-1">
              <li>• Higher credit limits</li>
              <li>• Advanced features</li>
              <li>• Priority support</li>
              <li>• Better performance</li>
            </ul>
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Maybe Later
          </Button>
          <Button
            onClick={onUpgrade}
            className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white"
          >
            View Plans
            <ArrowRight className="h-4 w-4 ml-2" />
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// Usage limiting wrapper for specific actions
interface ActionLimiterProps {
  action: string;
  quantity?: number;
  children: (props: { canPerform: boolean; reason?: string; onAttempt: () => void }) => ReactNode;
  onUpgradeNeeded?: () => void;
}

export function ActionLimiter({ action, quantity = 1, children, onUpgradeNeeded }: ActionLimiterProps) {
  const { canPerformAction } = useSubscriptionContext();
  const [showUpgradeDialog, setShowUpgradeDialog] = useState(false);

  const actionCheck = canPerformAction(action, quantity);

  const handleAttempt = () => {
    if (!actionCheck.allowed && actionCheck.requiresUpgrade) {
      setShowUpgradeDialog(true);
    }
  };

  return (
    <>
      {children({
        canPerform: actionCheck.allowed,
        reason: actionCheck.reason,
        onAttempt: handleAttempt
      })}

      {showUpgradeDialog && (
        <UpgradeDialog
          open={showUpgradeDialog}
          onOpenChange={setShowUpgradeDialog}
          reason={actionCheck.reason || 'Upgrade needed'}
          currentPlan="Current Plan" // This should come from context
          onUpgrade={() => {
            setShowUpgradeDialog(false);
            onUpgradeNeeded?.();
          }}
        />
      )}
    </>
  );
}