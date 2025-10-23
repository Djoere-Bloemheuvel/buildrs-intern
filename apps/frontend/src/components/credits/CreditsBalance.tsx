import { Mail, Users, AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from '@newbuildrs/ui';
import { useCredits } from '../../hooks/useCredits';

export function CreditsBalance() {
  const { credits, refresh, isLowBalance, formatNumber, isLoading, hasError } = useCredits();

  if (isLoading && !credits.lastUpdated) {
    return (
      <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-muted/50">
        <RefreshCw className="h-4 w-4 animate-spin text-muted-foreground" />
        <span className="text-sm text-muted-foreground">Loading...</span>
      </div>
    );
  }

  if (hasError) {
    return (
      <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-destructive/10 border border-destructive/20">
        <AlertTriangle className="h-4 w-4 text-destructive" />
        <Button 
          variant="ghost" 
          size="sm" 
          onClick={refresh}
          className="text-xs text-destructive hover:text-destructive p-0 h-auto"
        >
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3">
      {/* Email Credits */}
      <div className={`
        flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors
        ${isLowBalance(credits.email, 'email') 
          ? 'bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800' 
          : 'bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800'
        }
      `}>
        <Mail className={`h-4 w-4 ${
          isLowBalance(credits.email, 'email') 
            ? 'text-orange-600 dark:text-orange-400' 
            : 'text-blue-600 dark:text-blue-400'
        }`} />
        <span className={`text-sm font-semibold ${
          isLowBalance(credits.email, 'email') 
            ? 'text-orange-900 dark:text-orange-100' 
            : 'text-blue-900 dark:text-blue-100'
        }`}>
          {formatNumber(credits.email)}
        </span>
        {isLowBalance(credits.email, 'email') && (
          <AlertTriangle className="h-3 w-3 text-orange-500" />
        )}
      </div>

      {/* Lead Conversion Credits */}
      <div className={`
        flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors
        ${isLowBalance(credits.lead_conversion, 'lead_conversion') 
          ? 'bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800' 
          : 'bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800'
        }
      `}>
        <Users className={`h-4 w-4 ${
          isLowBalance(credits.lead_conversion, 'lead_conversion') 
            ? 'text-orange-600 dark:text-orange-400' 
            : 'text-green-600 dark:text-green-400'
        }`} />
        <span className={`text-sm font-semibold ${
          isLowBalance(credits.lead_conversion, 'lead_conversion') 
            ? 'text-orange-900 dark:text-orange-100' 
            : 'text-green-900 dark:text-green-100'
        }`}>
          {formatNumber(credits.lead_conversion)}
        </span>
        {isLowBalance(credits.lead_conversion, 'lead_conversion') && (
          <AlertTriangle className="h-3 w-3 text-orange-500" />
        )}
      </div>

      {/* Refresh Button */}
      <Button
        variant="ghost"
        size="sm"
        onClick={refresh}
        disabled={isLoading}
        className="h-8 w-8 p-0 hover:bg-muted"
        title="Refresh credits balance"
      >
        <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
      </Button>
    </div>
  );
}