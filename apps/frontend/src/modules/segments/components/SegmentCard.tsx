import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, Button, Badge } from '@newbuildrs/ui';
import { Calendar, BarChart3, Zap, MoreHorizontal, Trash2, Edit, RefreshCw } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@newbuildrs/ui';
import type { SegmentCardProps } from '../types/segments.types';

export const SegmentCard: React.FC<SegmentCardProps> = ({
  segment,
  onEdit,
  onDelete,
  onCreateCampaign,
  onRefreshCount
}) => {
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('nl-NL', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  const formatLastUsed = (lastUsed?: string) => {
    if (!lastUsed) return 'Nooit gebruikt';
    const date = new Date(lastUsed);
    const now = new Date();
    const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return 'Vandaag';
    if (diffDays === 1) return 'Gisteren';
    if (diffDays < 7) return `${diffDays} dagen geleden`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} weken geleden`;
    return `${Math.floor(diffDays / 30)} maanden geleden`;
  };

  return (
    <Card className="relative hover:shadow-md transition-shadow">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex-1 min-w-0">
            <CardTitle className="text-lg font-semibold text-foreground truncate">
              {segment.name}
            </CardTitle>
            {segment.description && (
              <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                {segment.description}
              </p>
            )}
          </div>
          
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" className="h-8 w-8 p-0 ml-2">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => onEdit(segment)}>
                <Edit className="h-4 w-4 mr-2" />
                Bewerken
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onRefreshCount(segment.id)}>
                <RefreshCw className="h-4 w-4 mr-2" />
                Aantal vernieuwen
              </DropdownMenuItem>
              <DropdownMenuItem 
                onClick={() => onDelete(segment.id)}
                className="text-destructive focus:text-destructive"
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Verwijderen
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Lead Count Badge */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Badge variant="secondary" className="text-sm font-medium">
              {segment.lead_count.toLocaleString('nl-NL')} leads
            </Badge>
            {segment.usage_stats && segment.usage_stats.total_campaigns > 0 && (
              <Badge variant="outline" className="text-xs">
                {segment.usage_stats.total_campaigns} campagne{segment.usage_stats.total_campaigns !== 1 ? 's' : ''}
              </Badge>
            )}
          </div>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div className="flex items-center text-muted-foreground">
            <Calendar className="h-4 w-4 mr-2" />
            <span className="truncate">
              Gemaakt: {formatDate(segment.created_at)}
            </span>
          </div>
          <div className="flex items-center text-muted-foreground">
            <BarChart3 className="h-4 w-4 mr-2" />
            <span className="truncate">
              Laatst gebruikt: {formatLastUsed(segment.last_used)}
            </span>
          </div>
        </div>

        {/* Action Button */}
        <div className="pt-2 border-t">
          <Button 
            onClick={() => onCreateCampaign(segment)}
            className="w-full"
            variant="default"
            size="sm"
          >
            <Zap className="h-4 w-4 mr-2" />
            Campagne maken
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};