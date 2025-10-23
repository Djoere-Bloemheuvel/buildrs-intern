import React from 'react';
import { DealsPipeline } from '../../../pages/deals/components/DealsPipeline';
import { dealsService } from '../../../services/deals';
import { useDeals } from '../../../hooks/useDeals';

interface PipelineBoardProps {
  clientId: string;
}

export const PipelineBoard: React.FC<PipelineBoardProps> = ({ clientId }) => {
  // Use the existing useDeals hook with a default pipeline
  // For the Sales Workspace, we'll get the first available pipeline
  const [selectedPipelineId, setSelectedPipelineId] = React.useState<string>('');
  
  const {
    pipelines,
    stages,
    deals,
    isLoadingPipelines,
    isLoadingStages,
    isLoadingDeals,
    updateDealStage,
    deleteDeal
  } = useDeals(selectedPipelineId, clientId);

  // Auto-select first pipeline when pipelines load
  React.useEffect(() => {
    if (pipelines.length > 0 && !selectedPipelineId) {
      setSelectedPipelineId(pipelines[0].id);
    }
  }, [pipelines, selectedPipelineId]);

  const handleDealStageChange = (dealId: string, stageId: string) => {
    updateDealStage({ dealId, stageId });
  };

  const handleDeleteDeal = (dealId: string) => {
    if (confirm('Weet je zeker dat je deze deal wilt verwijderen?')) {
      deleteDeal(dealId, {
        onSuccess: () => {
          // Handle success - maybe show a toast
        },
        onError: (error) => {
          console.error('Failed to delete deal:', error);
        }
      });
    }
  };

  const handleCreateDeal = (stageId?: string) => {
    // This could open a modal or navigate to deal creation
    // For now, we'll just log it
    console.log('Create deal in stage:', stageId);
  };

  if (isLoadingPipelines) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (pipelines.length === 0) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="text-6xl opacity-50">📊</div>
          <div>
            <h3 className="text-lg font-medium text-foreground">Geen pipelines gevonden</h3>
            <p className="text-sm text-muted-foreground">
              Ga naar de Deals sectie om je eerste pipeline aan te maken
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (!selectedPipelineId) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      {/* Pipeline Header */}
      <div className="p-4 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              {pipelines.find(p => p.id === selectedPipelineId)?.name || 'Pipeline'}
            </h2>
            <p className="text-sm text-muted-foreground">
              {deals.length} actieve deals • {stages.length} stages
            </p>
          </div>
          
          {/* Pipeline Selector for Sales Workspace */}
          {pipelines.length > 1 && (
            <select
              value={selectedPipelineId}
              onChange={(e) => setSelectedPipelineId(e.target.value)}
              className="px-3 py-1.5 text-sm border border-border rounded-md bg-background text-foreground"
            >
              {pipelines.map((pipeline) => (
                <option key={pipeline.id} value={pipeline.id}>
                  {pipeline.name}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Pipeline Content */}
      <div className="flex-1 overflow-hidden">
        <DealsPipeline
          stages={stages}
          deals={deals}
          onDealStageChange={handleDealStageChange}
          onCreateDeal={handleCreateDeal}
          onDeleteDeal={handleDeleteDeal}
          onRefreshDeals={() => {}}
          onRefreshStages={() => {}}
          isLoading={isLoadingStages || isLoadingDeals}
        />
      </div>
    </div>
  );
};