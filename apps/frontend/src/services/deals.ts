import { supabase } from './supabase';

export interface Deal {
  id: string;
  pipelineId: string;
  stageId: string;
  contactId?: string;
  companyId?: string;
  clientId: string;
  title: string;
  value?: string;
  probability?: string;
  expectedCloseDate?: string;
  ownerUserId?: string;
  labels?: string[];
  nextStep?: string;
  status: string;
  lastActivityAt: string;
  stageEnteredAt: string;
  createdAt: string;
  // Related data
  contact?: {
    id: string;
    firstName?: string;
    lastName?: string;
    email?: string;
  };
  company?: {
    id: string;
    name: string;
  };
}

export interface Pipeline {
  id: string;
  clientId: string;
  name: string;
  createdAt: string;
}

export interface PipelineStage {
  id: string;
  pipelineId: string;
  name: string;
  orderIndex: number;
  color?: string;
  closePercentage?: number;
  stageType?: 'open' | 'won' | 'lost';
  createdAt: string;
}

export const dealsService = {
  // Get all pipelines for a client
  async getPipelines(clientId: string): Promise<Pipeline[]> {
    const { data, error } = await supabase
      .from('pipelines')
      .select('*')
      .eq('client_id', clientId)
      .order('created_at', { ascending: true });

    if (error) throw error;
    
    // Transform snake_case database fields to camelCase frontend fields
    return (data || []).map(pipeline => ({
      id: pipeline.id,
      clientId: pipeline.client_id,
      name: pipeline.name,
      createdAt: pipeline.created_at
    }));
  },

  // Create a new pipeline
  async createPipeline(pipeline: { clientId: string; name: string }): Promise<Pipeline> {
    const { data, error } = await supabase
      .from('pipelines')
      .insert([{
        client_id: pipeline.clientId,
        name: pipeline.name,
      }])
      .select()
      .single();

    if (error) throw error;
    
    // Create default stages for the new pipeline
    const defaultStages = [
      { name: 'Lead', order_index: 1, color: '#3B82F6', close_percentage: '10', stage_type: 'open' },
      { name: 'Qualified', order_index: 2, color: '#8B5CF6', close_percentage: '25', stage_type: 'open' },
      { name: 'Proposal', order_index: 3, color: '#F59E0B', close_percentage: '50', stage_type: 'open' },
      { name: 'Negotiation', order_index: 4, color: '#EF4444', close_percentage: '75', stage_type: 'open' },
      { name: 'Won', order_index: 5, color: '#10B981', close_percentage: '100', stage_type: 'won' },
      { name: 'Lost', order_index: 6, color: '#6B7280', close_percentage: '0', stage_type: 'lost' }
    ];

    await supabase
      .from('pipeline_stages')
      .insert(defaultStages.map(stage => ({
        pipeline_id: data.id,
        ...stage
      })));

    return data;
  },

  // Update pipeline
  async updatePipeline(pipelineId: string, updates: { name?: string }): Promise<Pipeline> {
    const { data, error } = await supabase
      .from('pipelines')
      .update(updates)
      .eq('id', pipelineId)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  // Delete pipeline
  async deletePipeline(pipelineId: string): Promise<void> {
    const { error } = await supabase
      .from('pipelines')
      .delete()
      .eq('id', pipelineId);

    if (error) throw error;
  },

  // Get pipeline stages for a pipeline
  async getPipelineStages(pipelineId: string): Promise<PipelineStage[]> {
    const { data, error } = await supabase
      .from('pipeline_stages')
      .select('*')
      .eq('pipeline_id', pipelineId)
      .order('order_index', { ascending: true });

    if (error) throw error;
    
    // Transform snake_case database fields to camelCase frontend fields
    return (data || []).map(stage => ({
      id: stage.id,
      pipelineId: stage.pipeline_id,
      name: stage.name,
      orderIndex: stage.order_index,
      color: stage.color,
      closePercentage: stage.close_percentage ? parseFloat(stage.close_percentage) : 0,
      stageType: stage.stage_type || 'open',
      createdAt: stage.created_at
    }));
  },

  // Get deals for a pipeline with related data
  async getDeals(pipelineId: string): Promise<Deal[]> {
    const { data, error } = await supabase
      .from('deals')
      .select('*')
      .eq('pipeline_id', pipelineId)
      .eq('status', 'open')
      .order('created_at', { ascending: false });

    if (error) throw error;
    
    // Transform snake_case database fields to camelCase frontend fields
    return (data || []).map(deal => ({
      id: deal.id,
      pipelineId: deal.pipeline_id,
      stageId: deal.stage_id,
      contactId: deal.contact_id,
      companyId: deal.company_id,
      clientId: deal.client_id,
      title: deal.title,
      value: deal.value,
      probability: deal.probability,
      expectedCloseDate: deal.expected_close_date,
      ownerUserId: deal.owner_user_id,
      labels: deal.labels,
      nextStep: deal.next_step,
      status: deal.status,
      lastActivityAt: deal.last_activity_at,
      stageEnteredAt: deal.stage_entered_at,
      createdAt: deal.created_at
    }));
  },

  // Create a new deal
  async createDeal(deal: Omit<Deal, 'id' | 'createdAt' | 'lastActivityAt' | 'stageEnteredAt'>): Promise<Deal> {
    const { data, error } = await supabase
      .from('deals')
      .insert([{
        pipeline_id: deal.pipelineId,
        stage_id: deal.stageId,
        contact_id: deal.contactId,
        company_id: deal.companyId,
        client_id: deal.clientId,
        title: deal.title,
        value: deal.value,
        probability: deal.probability,
        expected_close_date: deal.expectedCloseDate,
        owner_user_id: deal.ownerUserId,
        labels: deal.labels,
        next_step: deal.nextStep,
        status: deal.status || 'open'
      }])
      .select()
      .single();

    if (error) throw error;
    
    // Transform snake_case database fields to camelCase frontend fields
    return {
      id: data.id,
      pipelineId: data.pipeline_id,
      stageId: data.stage_id,
      contactId: data.contact_id,
      companyId: data.company_id,
      clientId: data.client_id,
      title: data.title,
      value: data.value,
      probability: data.probability,
      expectedCloseDate: data.expected_close_date,
      ownerUserId: data.owner_user_id,
      labels: data.labels,
      nextStep: data.next_step,
      status: data.status,
      lastActivityAt: data.last_activity_at,
      stageEnteredAt: data.stage_entered_at,
      createdAt: data.created_at
    };
  },

  // Update deal stage (for drag & drop)
  async updateDealStage(dealId: string, stageId: string): Promise<void> {
    const { error } = await supabase
      .from('deals')
      .update({ 
        stage_id: stageId,
        stage_entered_at: new Date().toISOString(),
        last_activity_at: new Date().toISOString()
      })
      .eq('id', dealId);

    if (error) throw error;
  },

  // Update deal
  async updateDeal(dealId: string, updates: Partial<Deal>): Promise<Deal> {
    const { data, error } = await supabase
      .from('deals')
      .update({
        title: updates.title,
        value: updates.value,
        probability: updates.probability,
        expected_close_date: updates.expectedCloseDate,
        owner_user_id: updates.ownerUserId,
        labels: updates.labels,
        next_step: updates.nextStep,
        last_activity_at: new Date().toISOString()
      })
      .eq('id', dealId)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  // Delete deal
  async deleteDeal(dealId: string): Promise<void> {
    const { error } = await supabase
      .from('deals')
      .delete()
      .eq('id', dealId);

    if (error) throw error;
  },

  // Update pipeline stage
  async updatePipelineStage(stageId: string, updates: { 
    name?: string; 
    color?: string; 
    closePercentage?: number; 
    stageType?: 'open' | 'won' | 'lost' 
  }): Promise<PipelineStage> {
    const updateData: any = {};
    
    if (updates.name !== undefined) {
      updateData.name = updates.name;
    }
    if (updates.color !== undefined) {
      updateData.color = updates.color;
    }
    if (updates.closePercentage !== undefined) {
      updateData.close_percentage = updates.closePercentage.toString();
    }
    if (updates.stageType !== undefined) {
      updateData.stage_type = updates.stageType;
    }

    const { data, error } = await supabase
      .from('pipeline_stages')
      .update(updateData)
      .eq('id', stageId)
      .select()
      .single();

    if (error) throw error;
    
    // Transform snake_case database fields to camelCase frontend fields
    return {
      id: data.id,
      pipelineId: data.pipeline_id,
      name: data.name,
      orderIndex: data.order_index,
      color: data.color,
      createdAt: data.created_at
    };
  }
};