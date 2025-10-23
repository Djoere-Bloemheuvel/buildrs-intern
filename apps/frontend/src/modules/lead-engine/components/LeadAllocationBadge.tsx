import React from 'react';
import { Badge } from '@newbuildrs/ui';
import { CreditCard } from 'lucide-react';
import { useLeadAllocation } from '../hooks/useLeadAllocation';
import { useTenant } from '../../../contexts/TenantContext';

interface LeadAllocationBadgeProps {
  className?: string;
}

export const LeadAllocationBadge: React.FC<LeadAllocationBadgeProps> = ({ 
  className 
}) => {
  const { activeClientId } = useTenant();
  const { status, isLoading, isError } = useLeadAllocation(activeClientId);

  console.log('🔍 LeadAllocationBadge render:', {
    activeClientId,
    status,
    isLoading,
    isError
  });

  if (isError || isLoading) {
    return (
      <div className={`flex items-center gap-2 px-3 py-1.5 rounded-md bg-muted text-muted-foreground ${className}`}>
        <CreditCard className="w-4 h-4" />
        <span className="text-sm">
          {isLoading ? 'Laden...' : 'Error'}
        </span>
      </div>
    );
  }

  if (!status) {
    return (
      <div className={`flex items-center gap-2 px-3 py-1.5 rounded-md bg-yellow-100 text-yellow-800 border border-yellow-200 ${className}`}>
        <CreditCard className="w-4 h-4" />
        <span className="text-sm">
          DEBUG: Geen status (clientId: {activeClientId || 'null'})
        </span>
      </div>
    );
  }

  const getStatusColor = () => {
    if (!status.today.isWeekday) return 'bg-muted text-muted-foreground';
    if (!status.canAllocate) return 'bg-red-500/10 text-red-600 border-red-200';
    if (status.today.leadsRemaining < 50) return 'bg-amber-500/10 text-amber-600 border-amber-200';
    return 'bg-emerald-500/10 text-emerald-600 border-emerald-200';
  };

  const getStatusText = () => {
    if (!status.today.isWeekday) return 'Weekend';
    if (!status.canAllocate) return 'Limiet bereikt';
    return 'Beschikbaar';
  };

  return (
    <div className={`flex items-center gap-3 px-3 py-2 rounded-lg border ${getStatusColor()} ${className}`}>
      <CreditCard className="w-4 h-4" />
      <div className="flex items-center gap-2">
        <span className="text-sm font-medium">
          {status.today.leadsRemaining.toLocaleString('nl-NL')}
        </span>
        <span className="text-xs opacity-70">
          / {status.today.dailyLimit.toLocaleString('nl-NL')} credits
        </span>
      </div>
      <Badge variant="secondary" className="text-xs">
        {getStatusText()}
      </Badge>
    </div>
  );
};