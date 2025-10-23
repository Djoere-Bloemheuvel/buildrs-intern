import { useMemo, useState, useEffect } from 'react';
import { 
  KanbanProvider, 
  KanbanBoard, 
  KanbanCards, 
  KanbanCard,
  type DragEndEvent 
} from '../../../components/kibo-ui/kanban';
import { DealCard } from './DealCard';
import { EditableStageHeader } from './EditableStageHeader';
import { dealsService } from '../../../services/deals';
import type { Deal, PipelineStage } from '../../../services/deals';

interface DealsPipelineProps {
  stages: PipelineStage[];
  deals: Deal[];
  onDealStageChange: (dealId: string, stageId: string) => void;
  onCreateDeal?: (stageId: string) => void;
  onEditDeal?: (deal: Deal) => void;
  onDeleteDeal?: (dealId: string) => void;
  onRefreshDeals?: () => void;
  onRefreshStages?: () => void;
  isLoading?: boolean;
}

// Transform deals for kanban
interface KanbanDeal extends Deal {
  id: string;
  name: string;
  column: string;
}

export const DealsPipeline = ({
  stages,
  deals,
  onDealStageChange,
  onCreateDeal,
  onEditDeal,
  onDeleteDeal,
  onRefreshDeals,
  onRefreshStages,
  isLoading = false
}: DealsPipelineProps) => {
  
  // Transform data for kanban component using React Query deals directly
  const kanbanData = useMemo(() => {
    const columns = stages.map(stage => ({
      id: stage.id,
      name: stage.name,
      color: stage.color
    }));

    const kanbanDeals: KanbanDeal[] = deals.map(deal => ({
      ...deal,
      name: deal.title,
      column: deal.stageId
    }));

    return { columns, deals: kanbanDeals };
  }, [stages, deals]);

  // Handle drag end with React Query only - REALTIME UPDATES
  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    
    if (!over || active.id === over.id) return;

    const activeItem = kanbanData.deals.find(deal => deal.id === active.id);
    if (!activeItem) return;

    // Determine target stage ID
    let targetStageId: string | undefined;
    
    const targetColumn = kanbanData.columns.find(col => col.id === over.id);
    if (targetColumn) {
      targetStageId = targetColumn.id;
    } else {
      const targetCard = kanbanData.deals.find(deal => deal.id === over.id);
      if (targetCard) {
        targetStageId = targetCard.column;
      }
    }

    // Only update if valid and different
    if (targetStageId && targetStageId !== activeItem.column) {
      // Use React Query updateDealStage - has built-in optimistic updates + realtime persistence
      onDealStageChange(activeItem.id, targetStageId);
    }
  };

  // Handle stage name update
  const handleStageNameUpdate = async (stageId: string, newName: string) => {
    try {
      await dealsService.updatePipelineStage(stageId, { name: newName });
      // Refresh stages to get updated data
      onRefreshStages?.();
    } catch (error) {
      console.error('Failed to update stage name:', error);
      throw error; // Re-throw so component can handle UI state
    }
  };

  // Calculate stage totals
  const getStageTotals = (stageId: string) => {
    const stageDeals = deals.filter(deal => deal.stageId === stageId);
    const count = stageDeals.length;
    const value = stageDeals.reduce((sum, deal) => {
      const dealValue = deal.value ? parseFloat(deal.value) : 0;
      return sum + (isNaN(dealValue) ? 0 : dealValue);
    }, 0);
    
    return { count, value };
  };

  const formatValue = (value: number) => {
    return new Intl.NumberFormat('nl-NL', { 
      style: 'currency', 
      currency: 'EUR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
      notation: value >= 1000000 ? 'compact' : 'standard'
    }).format(value);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-x-auto overflow-y-hidden p-2">
      <KanbanProvider
        columns={kanbanData.columns}
        data={kanbanData.deals}
        onDragEnd={handleDragEnd}
        className="gap-4"
      >
        {(column) => {
          const { count, value } = getStageTotals(column.id);
          
          return (
            <KanbanBoard 
              id={column.id} 
              className="bg-card border-border h-full shadow-sm"
            >
              {/* Editable Stage Header */}
              <EditableStageHeader
                stageName={column.name}
                stageColor={column.color}
                dealCount={count}
                onStageNameUpdate={(newName) => handleStageNameUpdate(column.id, newName)}
                onCreateDeal={() => onCreateDeal?.(column.id)}
              />

              {/* Stage Value Summary */}
              {value > 0 && (
                <div className="px-4 py-2 border-b border-border bg-muted/10">
                  <p className="text-xs text-muted-foreground">
                    Totaal: <span className="font-medium text-foreground">{formatValue(value)}</span>
                  </p>
                </div>
              )}

              {/* Deal Cards */}
              <KanbanCards id={column.id} className="p-3 gap-3 flex-1 overflow-hidden">
                {(deal) => (
                  <KanbanCard 
                    key={deal.id}
                    id={deal.id}
                    name={deal.name}
                    className="p-0 bg-card border-border hover:shadow-lg transition-shadow"
                  >
                    <DealCard
                      deal={deal}
                      onEdit={onEditDeal}
                      onDelete={onDeleteDeal}
                    />
                  </KanbanCard>
                )}
              </KanbanCards>
            </KanbanBoard>
          );
        }}
      </KanbanProvider>
    </div>
  );
};