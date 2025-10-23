import { Button } from '@newbuildrs/ui';
import { useTenant } from '../../contexts/TenantContext';

export const TenantErrorBanner = () => {
  const { error, clearError } = useTenant();

  if (!error) return null;

  return (
    <div className="bg-destructive/10 border border-destructive/20 text-destructive px-4 py-3 rounded-md flex items-center justify-between mb-4">
      <div className="flex-1">
        <p className="text-sm font-medium">Workspace Setup Issue</p>
        <p className="text-sm opacity-90">{error}</p>
      </div>
      <Button
        variant="ghost"
        size="sm"
        onClick={clearError}
        className="text-destructive hover:text-destructive/80"
      >
        Dismiss
      </Button>
    </div>
  );
};