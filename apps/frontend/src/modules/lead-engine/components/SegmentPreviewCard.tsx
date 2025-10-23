import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, Badge } from '@newbuildrs/ui';
import { Users, Calendar, Check } from 'lucide-react';
import type { SegmentWithUsage } from '../../segments/types/segments.types';

interface SegmentPreviewCardProps {
  segment: SegmentWithUsage;
  isSelected: boolean;
  onSelect: (segment: SegmentWithUsage) => void;
  onDeselect: (segment: SegmentWithUsage) => void;
}

export const SegmentPreviewCard: React.FC<SegmentPreviewCardProps> = ({
  segment,
  isSelected,
  onSelect,
  onDeselect
}) => {
  const handleClick = () => {
    if (isSelected) {
      onDeselect(segment);
    } else {
      onSelect(segment);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('nl-NL', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  const getFilterSummary = () => {
    const filters = segment.filters;
    const parts: string[] = [];
    
    // Add include filters summary
    if (filters.include?.functionGroups?.length) {
      parts.push(`${filters.include.functionGroups.length} functiegroep${filters.include.functionGroups.length > 1 ? 'en' : ''}`);
    }
    if (filters.include?.industries?.length) {
      parts.push(`${filters.include.industries.length} branche${filters.include.industries.length > 1 ? 's' : ''}`);
    }
    if (filters.include?.countries?.length) {
      parts.push(`${filters.include.countries.length} land${filters.include.countries.length > 1 ? 'en' : ''}`);
    }
    if (filters.include?.seniorities?.length) {
      parts.push(`${filters.include.seniorities.length} senioriteit${filters.include.seniorities.length > 1 ? 'en' : ''}`);
    }
    
    return parts.length > 0 ? parts.slice(0, 2).join(', ') + (parts.length > 2 ? '...' : '') : 'Geen filters';
  };

  return (
    <Card 
      className={`relative cursor-pointer transition-all duration-200 hover:shadow-md ${
        isSelected 
          ? 'ring-2 ring-primary bg-primary/5 border-primary' 
          : 'hover:border-primary/50'
      }`}
      onClick={handleClick}
    >
      {/* Selection Indicator */}
      <div className={`absolute top-3 right-3 w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all duration-200 ${
        isSelected 
          ? 'bg-primary border-primary text-primary-foreground' 
          : 'border-border bg-background'
      }`}>
        {isSelected && <Check className="h-3 w-3" />}
      </div>

      <CardHeader className="pb-3 pr-10">
        <div className="space-y-2">
          <CardTitle className="text-lg font-semibold text-foreground truncate">
            {segment.name}
          </CardTitle>
          {segment.description && (
            <p className="text-sm text-muted-foreground line-clamp-2">
              {segment.description}
            </p>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        {/* Lead Count Badge */}
        <div className="flex items-center justify-between">
          <Badge variant="secondary" className="text-sm font-medium">
            <Users className="h-3 w-3 mr-1" />
            {segment.lead_count.toLocaleString('nl-NL')} leads
          </Badge>
          {segment.usage_stats && segment.usage_stats.total_campaigns > 0 && (
            <Badge variant="outline" className="text-xs">
              {segment.usage_stats.total_campaigns} campagne{segment.usage_stats.total_campaigns !== 1 ? 's' : ''}
            </Badge>
          )}
        </div>

        {/* Filter Summary */}
        <div className="space-y-2">
          <div className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
            Filters
          </div>
          <p className="text-sm text-foreground">
            {getFilterSummary()}
          </p>
        </div>

        {/* Creation Date */}
        <div className="flex items-center text-xs text-muted-foreground pt-2 border-t">
          <Calendar className="h-3 w-3 mr-1" />
          <span>Gemaakt: {formatDate(segment.created_at)}</span>
        </div>
      </CardContent>
    </Card>
  );
};