import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@newbuildrs/ui';
import { Badge } from '@newbuildrs/ui';
import { useLeadAllocation } from '../hooks/useLeadAllocation';
import { useTenant } from '../../../contexts/TenantContext';

interface LeadAllocationStatusProps {
  className?: string;
}

export const LeadAllocationStatus: React.FC<LeadAllocationStatusProps> = ({ 
  className 
}) => {
  const { activeClientId } = useTenant();
  const { status, isLoading, isError, error } = useLeadAllocation(activeClientId);

  console.log('🔍 LeadAllocationStatus render:', {
    activeClientId,
    status,
    isLoading,
    isError,
    error: error?.message
  });

  if (isError) {
    return (
      <Card className={className}>
        <CardContent className="p-4">
          <div className="text-sm text-red-600">
            Error loading lead allocation: {error?.message}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (isLoading) {
    return (
      <Card className={className}>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            Dagelijkse Lead Limiet
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="h-4 bg-muted rounded animate-pulse" />
          <div className="h-2 bg-muted rounded animate-pulse" />
        </CardContent>
      </Card>
    );
  }

  if (!status) {
    console.log('🔍 LeadAllocationStatus: No status, showing fallback');
    return (
      <Card className={className}>
        <CardContent className="p-4">
          <div className="text-sm text-yellow-600">
            DEBUG: Geen status data (activeClientId: {activeClientId || 'null'})
          </div>
        </CardContent>
      </Card>
    );
  }

  const progressPercentage = status.today.dailyLimit > 0 
    ? (status.today.leadsAllocated / status.today.dailyLimit) * 100 
    : 0;

  const getStatusColor = () => {
    if (!status.today.isWeekday) return 'bg-muted';
    if (progressPercentage >= 90) return 'bg-red-500';
    if (progressPercentage >= 70) return 'bg-amber-500';
    return 'bg-emerald-500';
  };

  const getStatusText = () => {
    if (!status.today.isWeekday) return 'Weekend';
    if (!status.canAllocate) return 'Limiet bereikt';
    return 'Beschikbaar';
  };

  const getStatusBadgeVariant = () => {
    if (!status.today.isWeekday) return 'secondary';
    if (!status.canAllocate) return 'destructive';
    return 'default';
  };

  return (
    <Card className={className}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            Dagelijkse Lead Credits
          </CardTitle>
          <Badge variant={getStatusBadgeVariant()} className="text-xs">
            {getStatusText()}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Large available credits display */}
        <div className="text-center py-2">
          <div className="text-3xl font-bold text-foreground">
            {status.today.leadsRemaining}
          </div>
          <div className="text-sm text-muted-foreground">
            credits beschikbaar
          </div>
        </div>
        {/* Progress bar */}
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Gebruikt</span>
            <span className="font-medium">
              {status.today.leadsAllocated} / {status.today.dailyLimit}
            </span>
          </div>
          <div className="w-full bg-muted rounded-full h-2">
            <div 
              className={`h-2 rounded-full transition-all duration-300 ${getStatusColor()}`}
              style={{ width: `${Math.min(progressPercentage, 100)}%` }}
            />
          </div>
        </div>

        {/* Daily limit info */}
        <div className="flex justify-between items-center pt-2 border-t">
          <span className="text-sm text-muted-foreground">
            Dagelijkse limiet
          </span>
          <span className="text-sm font-medium text-foreground">
            {status.today.dailyLimit}
          </span>
        </div>

        {/* Weekend notice */}
        {!status.today.isWeekday && (
          <div className="text-xs text-muted-foreground text-center py-2 border-t">
            Leads kunnen alleen toegewezen worden op werkdagen
          </div>
        )}

        {/* Usage statistics */}
        <div className="grid grid-cols-2 gap-4 pt-2 border-t text-center">
          <div>
            <div className="text-xs text-muted-foreground">Deze week</div>
            <div className="text-sm font-medium">{status.currentUsage.thisWeek}</div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">Deze maand</div>
            <div className="text-sm font-medium">{status.currentUsage.thisMonth}</div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};