import { useEffect, useState } from 'react';
import { Button, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@newbuildrs/ui';
import { ChevronDown, Building2, Plus } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { tenantService, type Client } from '../../services/tenant';
import { logger } from '@newbuildrs/utils';

interface TenantSwitcherProps {
  onClientChange?: (clientId: string) => void;
}

export const TenantSwitcher = ({ onClientChange }: TenantSwitcherProps) => {
  const { session } = useAuth();
  const [clients, setClients] = useState<Client[]>([]);
  const [activeClientId, setActiveClientId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadClients = async () => {
    if (!session) return;
    
    setLoading(true);
    try {
      const [clientData, currentClientId] = await Promise.all([
        tenantService.getUserClients(session.user.id),
        tenantService.getActiveClientId(session.user.id)
      ]);
      
      setClients(clientData);
      setActiveClientId(currentClientId);
      
      // If no active client but has clients, set first as active
      if (!currentClientId && clientData.length > 0) {
        const firstClient = clientData[0];
        await tenantService.switchActiveClient(session.user.id, firstClient.id);
        setActiveClientId(firstClient.id);
        onClientChange?.(firstClient.id);
      }
    } catch (error) {
      logger.error('Error loading clients:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadClients();
  }, [session]);

  const handleSwitchClient = async (clientId: string) => {
    if (!session || clientId === activeClientId) return;
    
    setLoading(true);
    try {
      const success = await tenantService.switchActiveClient(session.user.id, clientId);
      if (success) {
        setActiveClientId(clientId);
        onClientChange?.(clientId);
      }
    } catch (error) {
      logger.error('Error switching client:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!session || loading) {
    return (
      <Button variant="outline" size="sm" disabled>
        <Building2 className="mr-2 h-4 w-4" />
        Loading...
      </Button>
    );
  }

  const activeClient = clients.find(c => c.id === activeClientId);

  if (clients.length === 0) {
    return null; // User provisioning will handle this
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm">
          <Building2 className="mr-2 h-4 w-4" />
          {activeClient?.company_name || 'Select Client'}
          <ChevronDown className="ml-2 h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuLabel>Switch Client</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {clients.map((client) => (
          <DropdownMenuItem
            key={client.id}
            onClick={() => handleSwitchClient(client.id)}
            className={activeClientId === client.id ? 'bg-accent' : ''}
          >
            <Building2 className="mr-2 h-4 w-4" />
            <div className="flex flex-col">
              <span>{client.company_name}</span>
              <span className="text-xs text-muted-foreground">
                Owner
              </span>
            </div>
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem>
          <Plus className="mr-2 h-4 w-4" />
          New Organization
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};