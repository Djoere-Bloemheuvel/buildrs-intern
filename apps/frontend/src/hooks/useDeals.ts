import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { dealsService, type Deal, type Pipeline, type PipelineStage } from '../services/deals';
import { useTenant } from '../contexts/TenantContext';

export const useDeals = (pipelineId?: string, clientId?: string) => {
  const { activeClientId } = useTenant();
  const queryClient = useQueryClient();
  
  // Use provided clientId or fall back to activeClientId
  const effectiveClientId = clientId || activeClientId;

  // Get pipelines for current client
  const pipelinesQuery = useQuery({
    queryKey: ['pipelines', effectiveClientId],
    queryFn: () => dealsService.getPipelines(effectiveClientId!),
    enabled: !!effectiveClientId,
  });

  // Get pipeline stages
  const stagesQuery = useQuery({
    queryKey: ['pipeline-stages', pipelineId],
    queryFn: () => dealsService.getPipelineStages(pipelineId!),
    enabled: !!pipelineId,
  });

  // Get deals for pipeline
  const dealsQuery = useQuery({
    queryKey: ['deals', pipelineId],
    queryFn: () => dealsService.getDeals(pipelineId!),
    enabled: !!pipelineId,
  });

  // Create deal mutation
  const createDealMutation = useMutation({
    mutationFn: dealsService.createDeal,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['deals', pipelineId] });
    },
  });

  // Update deal stage mutation (for drag & drop) with optimistic updates
  const updateDealStageMutation = useMutation({
    mutationFn: ({ dealId, stageId }: { dealId: string; stageId: string }) =>
      dealsService.updateDealStage(dealId, stageId),
    onMutate: async ({ dealId, stageId }) => {
      // Cancel any outgoing refetches so they don't overwrite our optimistic update
      await queryClient.cancelQueries({ queryKey: ['deals', pipelineId] });

      // Snapshot the previous value
      const previousDeals = queryClient.getQueryData(['deals', pipelineId]);

      // Optimistically update the cache - ensure exact data format match
      queryClient.setQueryData(['deals', pipelineId], (old: Deal[]) => {
        if (!old) return old;
        return old.map((deal: Deal) =>
          deal.id === dealId
            ? {
                ...deal,
                stageId: stageId,
                stageEnteredAt: new Date().toISOString(),
                lastActivityAt: new Date().toISOString()
              }
            : deal
        );
      });

      // Return a context object with the snapshotted value
      return { previousDeals };
    },
    onError: (err, variables, context) => {
      // If the mutation fails, use the context returned from onMutate to roll back
      if (context?.previousDeals) {
        queryClient.setQueryData(['deals', pipelineId], context.previousDeals);
      }
      // Only invalidate on error to sync with server state
      queryClient.invalidateQueries({ queryKey: ['deals', pipelineId] });
    },
    onSuccess: () => {
      // On success, don't invalidate - trust the optimistic update
      // The server state is already reflected in our optimistic update
    },
  });

  // Update deal mutation
  const updateDealMutation = useMutation({
    mutationFn: ({ dealId, updates }: { dealId: string; updates: Partial<Deal> }) =>
      dealsService.updateDeal(dealId, updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['deals', pipelineId] });
    },
  });

  // Delete deal mutation
  const deleteDealMutation = useMutation({
    mutationFn: dealsService.deleteDeal,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['deals', pipelineId] });
    },
  });

  // Pipeline management mutations
  const createPipelineMutation = useMutation({
    mutationFn: dealsService.createPipeline,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pipelines', effectiveClientId] });
    },
  });

  const updatePipelineMutation = useMutation({
    mutationFn: ({ pipelineId, updates }: { pipelineId: string; updates: { name?: string } }) =>
      dealsService.updatePipeline(pipelineId, updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pipelines', effectiveClientId] });
    },
  });

  const deletePipelineMutation = useMutation({
    mutationFn: dealsService.deletePipeline,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pipelines', effectiveClientId] });
    },
  });

  return {
    // Data
    pipelines: pipelinesQuery.data || [],
    stages: stagesQuery.data || [],
    deals: dealsQuery.data || [],
    
    // Loading states
    isLoadingPipelines: pipelinesQuery.isLoading,
    isLoadingStages: stagesQuery.isLoading,
    isLoadingDeals: dealsQuery.isLoading,
    
    // Error states
    pipelinesError: pipelinesQuery.error,
    stagesError: stagesQuery.error,
    dealsError: dealsQuery.error,
    
    // Deal Actions
    createDeal: createDealMutation.mutate,
    updateDealStage: updateDealStageMutation.mutate,
    updateDeal: updateDealMutation.mutate,
    deleteDeal: deleteDealMutation.mutate,
    
    // Pipeline Actions
    createPipeline: createPipelineMutation.mutate,
    updatePipeline: updatePipelineMutation.mutate,
    deletePipeline: deletePipelineMutation.mutate,
    
    // Deal Mutation states
    isCreatingDeal: createDealMutation.isPending,
    isUpdatingDealStage: updateDealStageMutation.isPending,
    isUpdatingDeal: updateDealMutation.isPending,
    isDeletingDeal: deleteDealMutation.isPending,
    
    // Pipeline Mutation states
    isCreatingPipeline: createPipelineMutation.isPending,
    isUpdatingPipeline: updatePipelineMutation.isPending,
    isDeletingPipeline: deletePipelineMutation.isPending,
  };
};