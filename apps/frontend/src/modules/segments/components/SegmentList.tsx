import React from 'react';
import { SegmentCard } from './SegmentCard';
import { Loader2, Search } from 'lucide-react';
import type { SegmentListProps } from '../types/segments.types';

interface SegmentListPropsExtended extends SegmentListProps {
  onRefreshCount?: (id: string) => Promise<void>;
}

export const SegmentList: React.FC<SegmentListPropsExtended> = ({
  segments,
  isLoading = false,
  onEdit,
  onDelete,
  onCreateCampaign,
  onRefreshCount
}) => {
  const handleRefreshCount = async (id: string) => {
    if (onRefreshCount) {
      await onRefreshCount(id);
    } else {
      console.log('Refreshing count for segment:', id);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="flex items-center space-x-2 text-muted-foreground">
          <Loader2 className="h-6 w-6 animate-spin" />
          <span>Segmenten laden...</span>
        </div>
      </div>
    );
  }

  if (segments.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 px-4">
        <div className="text-center space-y-4">
          <div className="mx-auto w-16 h-16 bg-muted rounded-full flex items-center justify-center">
            <Search className="h-8 w-8 text-muted-foreground" />
          </div>
          <div className="space-y-2">
            <h3 className="text-lg font-semibold text-foreground">
              Geen segmenten gevonden
            </h3>
            <p className="text-muted-foreground max-w-md">
              Je hebt nog geen doelgroep segmenten gemaakt. Maak je eerste segment 
              om je leads te organiseren en campagnes te kunnen starten.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {segments.map((segment) => (
        <SegmentCard
          key={segment.id}
          segment={segment}
          onEdit={onEdit}
          onDelete={onDelete}
          onCreateCampaign={onCreateCampaign}
          onRefreshCount={handleRefreshCount}
        />
      ))}
    </div>
  );
};