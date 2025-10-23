import { useState } from 'react';
import { Button, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, Input, Label } from '@newbuildrs/ui';
import { tenantService } from '../../services/tenant';

interface ProvisioningModalProps {
  userId: string;
  onComplete: () => void;
}

export const ProvisioningModal = ({ userId, onComplete }: ProvisioningModalProps) => {
  const [companyName, setCompanyName] = useState('');
  const [domain, setDomain] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!companyName.trim()) {
      setError('Company name is required');
      return;
    }
    
    if (!domain.trim()) {
      setError('Domain is required');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const client = await tenantService.provisionDefaultClient(userId, companyName.trim(), domain.trim());
      
      if (client) {
        onComplete();
      } else {
        setError('Failed to create organization. Please try again.');
      }
    } catch (err: any) {
      setError(err.message || 'An error occurred while setting up your organization.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={true}>
      <DialogContent className="sm:max-w-md" onInteractOutside={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle>Welcome to Buildrs!</DialogTitle>
          <DialogDescription>
            Let's get you started by creating your organization. You can always change this later in settings.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="company">Organization Name</Label>
              <Input
                id="company"
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Enter your company or organization name"
                required
                disabled={loading}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="domain">Domain</Label>
              <Input
                id="domain"
                type="text"
                value={domain}
                onChange={(e) => setDomain(e.target.value)}
                placeholder="example.com"
                required
                disabled={loading}
              />
              <p className="text-xs text-muted-foreground">
                Enter your company's website domain (e.g., google.com, buildrs.ai)
              </p>
            </div>
            {error && (
              <div className="text-sm text-destructive">
                {error}
              </div>
            )}
          </div>
          <DialogFooter>
            <Button type="submit" disabled={loading || !companyName.trim() || !domain.trim()}>
              {loading ? 'Creating...' : 'Create Organization'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};