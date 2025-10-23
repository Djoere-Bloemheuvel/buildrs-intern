import { Search, Plus } from 'lucide-react';
import { Button } from '@newbuildrs/ui';
import { GradientBorderButton } from '../../_shared/components/GradientBorderButton';
import { LeadEngineHeaderProps } from '../types';

export function LeadEngineHeader({ 
  onNewCampaign, 
  searchQuery, 
  onSearchChange 
}: LeadEngineHeaderProps) {
  return (
    <div className="bg-background border-b border-border px-6 py-6">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <h1 className="text-2xl font-semibold text-foreground mb-1">
            Email Campaigns
          </h1>
          <p className="text-sm text-muted-foreground mb-6">
            Geautomatiseerde email outreach en lead nurturing
          </p>
        </div>
        
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Zoek campagnes, doelgroepen..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className="w-80 pl-10 pr-4 py-2 text-sm border border-border rounded-md bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary"
            />
          </div>
          
          <GradientBorderButton 
            onClick={onNewCampaign}
            icon={Plus}
            iconPosition="left"
            size="md"
          >
            Nieuwe Campagne
          </GradientBorderButton>
        </div>
      </div>
    </div>
  );
}