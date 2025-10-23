import React from 'react';
import { Calendar, DollarSign, User, Building2, MoreHorizontal, Edit, Trash2 } from 'lucide-react';
import { Badge, Button, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@newbuildrs/ui';
import type { Deal } from '../../../services/deals';

interface DealCardProps {
  deal: Deal;
  onEdit?: (deal: Deal) => void;
  onDelete?: (dealId: string) => void;
}

export const DealCard = ({ deal, onEdit, onDelete }: DealCardProps) => {

  const formatValue = (value?: string) => {
    if (!value) return '';
    const num = parseFloat(value);
    if (isNaN(num)) return value;
    return new Intl.NumberFormat('nl-NL', { 
      style: 'currency', 
      currency: 'EUR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(num);
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return '';
    return new Date(dateString).toLocaleDateString('nl-NL', {
      day: 'numeric',
      month: 'short'
    });
  };

  const getProbabilityColor = (probability?: string) => {
    if (!probability) return 'bg-gray-500';
    const prob = parseFloat(probability);
    if (prob >= 80) return 'bg-green-500';
    if (prob >= 50) return 'bg-yellow-500';
    if (prob >= 25) return 'bg-orange-500';
    return 'bg-red-500';
  };

  return (
    <div 
      className="group relative bg-card border border-border rounded-lg p-4 cursor-grab hover:shadow-md transition-all duration-200"
    >
      {/* Header with title and actions */}
      <div className="flex items-start justify-between mb-3">
        <h3 className="font-semibold text-sm text-card-foreground line-clamp-2 flex-1 mr-2">
          {deal.title}
        </h3>
        
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button 
              variant="ghost" 
              size="sm" 
              className="h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
              onMouseDown={(e) => e.stopPropagation()}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => e.stopPropagation()}
            >
              <MoreHorizontal className="h-3 w-3" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-32">
            <DropdownMenuItem onClick={() => onEdit?.(deal)}>
              <Edit className="mr-2 h-3 w-3" />
              Bewerk
            </DropdownMenuItem>
            <DropdownMenuItem 
              onClick={() => onDelete?.(deal.id)}
              className="text-destructive focus:text-destructive"
            >
              <Trash2 className="mr-2 h-3 w-3" />
              Verwijder
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Value */}
      {deal.value && (
        <div className="flex items-center text-xs text-muted-foreground mb-2">
          <DollarSign className="mr-1 h-3 w-3" />
          <span className="font-medium text-card-foreground">{formatValue(deal.value)}</span>
        </div>
      )}

      {/* Contact/Company */}
      {(deal.contact || deal.company) && (
        <div className="flex items-center text-xs text-muted-foreground mb-2">
          {deal.contact ? (
            <>
              <User className="mr-1 h-3 w-3" />
              <span className="truncate">
                {deal.contact.firstName} {deal.contact.lastName}
              </span>
            </>
          ) : deal.company ? (
            <>
              <Building2 className="mr-1 h-3 w-3" />
              <span className="truncate">{deal.company.name}</span>
            </>
          ) : null}
        </div>
      )}

      {/* Expected close date */}
      {deal.expectedCloseDate && (
        <div className="flex items-center text-xs text-muted-foreground mb-3">
          <Calendar className="mr-1 h-3 w-3" />
          <span>{formatDate(deal.expectedCloseDate)}</span>
        </div>
      )}

      {/* Labels */}
      {deal.labels && deal.labels.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-3">
          {deal.labels.slice(0, 2).map((label, index) => (
            <Badge key={index} variant="secondary" className="text-xs px-1.5 py-0.5">
              {label}
            </Badge>
          ))}
          {deal.labels.length > 2 && (
            <Badge variant="outline" className="text-xs px-1.5 py-0.5">
              +{deal.labels.length - 2}
            </Badge>
          )}
        </div>
      )}

      {/* Bottom row with probability */}
      <div className="flex items-center justify-between">
        <div className="flex items-center text-xs text-muted-foreground">
          {deal.probability && (
            <div className="flex items-center">
              <div 
                className={`w-2 h-2 rounded-full mr-1 ${getProbabilityColor(deal.probability)}`} 
              />
              <span>{deal.probability}%</span>
            </div>
          )}
        </div>
        
        {/* Owner initials or avatar */}
        {deal.ownerUserId && (
          <div className="w-6 h-6 bg-primary text-primary-foreground rounded-full flex items-center justify-center text-xs font-medium">
            {deal.ownerUserId.slice(0, 2).toUpperCase()}
          </div>
        )}
      </div>

      {/* Next step indicator */}
      {deal.nextStep && (
        <div className="mt-2 pt-2 border-t border-border text-xs text-muted-foreground truncate">
          Volgende stap: {deal.nextStep}
        </div>
      )}
    </div>
  );
};