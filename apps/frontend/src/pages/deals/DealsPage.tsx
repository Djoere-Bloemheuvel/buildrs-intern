import { useState, useEffect } from 'react';
import { Plus, TrendingUp, Settings } from 'lucide-react';
import { Button, useToast, DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@newbuildrs/ui';
import { useQueryClient } from '@tanstack/react-query';
import { useDeals } from '../../hooks/useDeals';
import { useTenant } from '../../contexts/TenantContext';
import { DealsPipeline } from './components/DealsPipeline';
import { PipelineSelector } from './components/PipelineSelector';
import { CreateDealModal } from './components/CreateDealModal';
import { PipelineManagement } from './components/PipelineManagement';
import { EmptyState } from './components/EmptyState';
import type { Deal } from '../../services/deals';

export const DealsPage = () => {
  const { activeClientId } = useTenant();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // Temporary fix: Use known client ID from seed data if TenantContext fails
  const effectiveClientId = activeClientId || '550e8400-e29b-41d4-a716-446655440000';
  const [selectedPipelineId, setSelectedPipelineId] = useState<string>('');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [selectedStageId, setSelectedStageId] = useState<string>('');
  const [isCreatePipelineModalOpen, setIsCreatePipelineModalOpen] = useState(false);

  const {
    pipelines,
    stages,
    deals,
    isLoadingPipelines,
    isLoadingStages,
    isLoadingDeals,
    createDeal,
    updateDealStage,
    deleteDeal,
    createPipeline,
    updatePipeline,
    deletePipeline,
    isCreatingDeal,
    isUpdatingDealStage
  } = useDeals(selectedPipelineId, effectiveClientId);

  // Auto-select first pipeline when pipelines load
  useEffect(() => {
    if (pipelines.length > 0 && !selectedPipelineId) {
      setSelectedPipelineId(pipelines[0].id);
    }
  }, [pipelines, selectedPipelineId]);

  // Handle pipeline change
  const handlePipelineChange = (pipelineId: string) => {
    setSelectedPipelineId(pipelineId);
  };

  // Handle create deal
  const handleCreateDeal = (stageId?: string) => {
    if (stageId) {
      setSelectedStageId(stageId);
    }
    setIsCreateModalOpen(true);
  };

  // Handle create pipeline from empty state
  const handleCreatePipelineFromEmpty = () => {
    // This is a simple way to trigger the PipelineManagement create modal
    // We'll simulate a click on the PipelineManagement create button
    const pipelineName = prompt('Voer de naam van je nieuwe pipeline in:');
    
    if (pipelineName?.trim()) {
      createPipeline({
        clientId: effectiveClientId,
        name: pipelineName
      }, {
        onSuccess: () => {
          toast({
            title: 'Pipeline aangemaakt',
            description: `${pipelineName} is succesvol aangemaakt`,
          });
        },
        onError: (error: any) => {
          toast({
            title: 'Fout bij aanmaken pipeline',
            description: error instanceof Error ? error.message : 'Er is een fout opgetreden',
            variant: 'destructive'
          });
        }
      });
    }
  };

  // Handle deal creation submission
  const handleDealSubmit = (dealData: Partial<Deal>) => {
    if (!effectiveClientId || !selectedPipelineId) {
      toast({
        title: 'Fout',
        description: 'Geen actieve client of pipeline geselecteerd',
        variant: 'destructive'
      });
      return;
    }

    createDeal({
      ...dealData,
      clientId: effectiveClientId,
      pipelineId: selectedPipelineId,
      stageId: dealData.stageId || selectedStageId || stages[0]?.id
    }, {
      onSuccess: () => {
        toast({
          title: 'Deal aangemaakt',
          description: `${dealData.title} is succesvol toegevoegd`,
        });
        setIsCreateModalOpen(false);
        setSelectedStageId('');
      },
      onError: (error) => {
        toast({
          title: 'Fout bij aanmaken deal',
          description: error.message || 'Er is een fout opgetreden',
          variant: 'destructive'
        });
      }
    });
  };

  // Handle manual refresh of deals data
  const handleRefreshDeals = () => {
    // Force refresh of deals query without showing loading state
    queryClient.invalidateQueries({ queryKey: ['deals', selectedPipelineId] });
  };

  // Handle manual refresh of stages data
  const handleRefreshStages = () => {
    // Force refresh of stages query without showing loading state
    queryClient.invalidateQueries({ queryKey: ['pipeline-stages', selectedPipelineId] });
  };

  // Handle deal stage change (now handled directly in DealsPipeline)
  const handleDealStageChange = (dealId: string, stageId: string) => {
    // This is now handled directly in DealsPipeline component
    // Kept for compatibility but not used
  };

  // Handle deal deletion
  const handleDeleteDeal = (dealId: string) => {
    if (confirm('Weet je zeker dat je deze deal wilt verwijderen?')) {
      deleteDeal(dealId, {
        onSuccess: () => {
          toast({
            title: 'Deal verwijderd',
            description: 'Deal is succesvol verwijderd',
          });
        },
        onError: (error) => {
          toast({
            title: 'Fout bij verwijderen',
            description: error.message || 'Er is een fout opgetreden',
            variant: 'destructive'
          });
        }
      });
    }
  };

  // Calculate pipeline statistics
  const pipelineStats = {
    totalDeals: deals.length,
    totalValue: deals.reduce((sum, deal) => {
      const value = deal.value ? parseFloat(deal.value) : 0;
      return sum + (isNaN(value) ? 0 : value);
    }, 0),
    averageValue: deals.length > 0 ? deals.reduce((sum, deal) => {
      const value = deal.value ? parseFloat(deal.value) : 0;
      return sum + (isNaN(value) ? 0 : value);
    }, 0) / deals.length : 0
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

  return (
    <div className="flex flex-col h-full bg-background">
      {/* Header */}
      <div className="border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 flex-shrink-0">
        <div className="flex flex-col gap-3 p-4">
          {/* Title and Actions */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary/10 rounded-lg">
                <TrendingUp className="h-5 w-5 text-primary" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-foreground">Deals</h1>
                <p className="text-sm text-muted-foreground">
                  Beheer je sales pipeline en deals
                </p>
              </div>
            </div>

            <Button 
              onClick={() => handleCreateDeal()}
              disabled={!selectedPipelineId}
              className="gap-2"
            >
              <Plus className="h-4 w-4" />
              Nieuwe Deal
            </Button>
          </div>

          {/* Pipeline Controls and Stats */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <PipelineSelector
                pipelines={pipelines}
                selectedPipelineId={selectedPipelineId}
                onPipelineChange={handlePipelineChange}
                isLoading={isLoadingPipelines}
              />
              
              {/* Pipeline Settings Dropdown */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                    <Settings className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-80">
                  <PipelineManagement
                    pipelines={pipelines}
                    selectedPipelineId={selectedPipelineId}
                    onPipelineChange={handlePipelineChange}
                    stages={stages}
                    createPipeline={createPipeline}
                    updatePipeline={updatePipeline}
                    deletePipeline={deletePipeline}
                    clientId={effectiveClientId}
                    onPipelineCreated={() => {
                      queryClient.invalidateQueries({ queryKey: ['pipelines', effectiveClientId] });
                    }}
                    onStageUpdated={() => {
                      queryClient.invalidateQueries({ queryKey: ['pipeline-stages', selectedPipelineId] });
                    }}
                  />
                </DropdownMenuContent>
              </DropdownMenu>

              {/* Compact Stats */}
              {selectedPipelineId && (
                <div className="flex items-center gap-4 text-sm text-muted-foreground ml-4">
                  <span className="font-medium text-foreground">{pipelineStats.totalDeals}</span>
                  <span>deals</span>
                  <span>•</span>
                  <span className="font-medium text-foreground">{formatValue(pipelineStats.totalValue)}</span>
                  <span>totaal</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-hidden">
        {pipelines.length === 0 ? (
          <EmptyState 
            type="no-pipelines" 
            onCreatePipeline={handleCreatePipelineFromEmpty}
          />
        ) : !selectedPipelineId ? (
          <EmptyState type="no-pipeline-selected" />
        ) : deals.length === 0 && !isLoadingDeals ? (
          <EmptyState 
            type="no-deals" 
            onCreateDeal={() => handleCreateDeal()}
          />
        ) : (
          <div className="h-full p-4 overflow-hidden">
            <DealsPipeline
              stages={stages}
              deals={deals}
              onDealStageChange={handleDealStageChange}
              onCreateDeal={handleCreateDeal}
              onDeleteDeal={handleDeleteDeal}
              onRefreshDeals={handleRefreshDeals}
              onRefreshStages={handleRefreshStages}
              isLoading={isLoadingStages || isLoadingDeals}
            />
          </div>
        )}
      </div>

      {/* Create Deal Modal */}
      <CreateDealModal
        isOpen={isCreateModalOpen}
        onClose={() => {
          setIsCreateModalOpen(false);
          setSelectedStageId('');
        }}
        onSubmit={handleDealSubmit}
        stages={stages}
        selectedStageId={selectedStageId}
        isLoading={isCreatingDeal}
      />
    </div>
  );
};