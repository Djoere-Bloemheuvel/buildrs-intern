import { supabase } from '../../../services/supabase';
import { tenantService } from '../../../services/tenant';
import { logger } from '@newbuildrs/utils';

// Types
export interface AutomationListItem {
  id: string;
  name: string;
  description?: string;
  is_enabled: boolean;
  template_id: string;
  schedule_cron?: string;
  last_run_at?: string;
  created_at: string;
  updated_at: string;
  action_config?: {
    daily_limit?: number;
    concurrent_runs?: number;
    timeout_minutes?: number;
  };
  filter?: any;
  automation_templates?: {
    id: string;
    type: string;
    display_name: string;
    category: string;
  };
  // Aggregated stats
  stats?: {
    total_runs: number;
    success_count: number;
    failure_count: number;
    success_rate: number;
    next_run_at?: string;
    avg_duration_seconds?: number;
  };
  recent_runs?: Array<{
    id: string;
    status: 'succeeded' | 'failed' | 'running' | 'queued';
    started_at: string;
    completed_at?: string;
    duration_seconds?: number;
    processed_count?: number;
    error_message?: string;
  }>;
}

export interface CreateAutomationRequest {
  name: string;
  description?: string;
  template_id: string;
  filter: any;
  schedule_cron?: string;
  action_config: {
    daily_limit: number;
    concurrent_runs?: number;
    timeout_minutes?: number;
  };
  is_enabled?: boolean;
}

export interface UpdateAutomationRequest {
  name?: string;
  description?: string;
  filter?: any;
  schedule_cron?: string;
  action_config?: {
    daily_limit?: number;
    concurrent_runs?: number;
    timeout_minutes?: number;
  };
  is_enabled?: boolean;
}

export interface ListAutomationsOptions {
  search?: string;
  status?: 'all' | 'active' | 'paused';
  type?: string;
  sort_by?: string;
  sort_direction?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export interface AutomationStats {
  total: number;
  active: number;
  errors: number; // failed runs in last 24h
  todayScheduled: number;
  successRate: number; // % success in last 7 days
}

// Error handling helper
const handleSupabaseError = (error: any, context: string): never => {
  logger.error(`${context}:`, error);
  
  // Map specific errors to user-friendly messages
  if (error.code === 'PGRST116') {
    throw new Error('Geen toegang tot deze resource');
  }
  if (error.code === '23503') {
    if (error.message.includes('template_version')) {
      throw new Error('Ongeldige template versie geselecteerd');
    }
    if (error.message.includes('client_id')) {
      throw new Error('Selecteer eerst een geldige workspace');
    }
    throw new Error('Ontbrekende referentie gegevens');
  }
  if (error.code === '23502') {
    if (error.message.includes('template_version')) {
      throw new Error('Template versie is verplicht');
    }
    if (error.message.includes('client_id')) {
      throw new Error('Client ID is verplicht');
    }
    throw new Error('Verplichte gegevens ontbreken');
  }
  if (error.message?.includes('RLS')) {
    throw new Error('Geen toegang voor deze client');
  }
  
  // Generic fallback
  throw new Error('Er is een fout opgetreden bij het verwerken van de aanvraag');
};

// Singleton client ID cache for services
let cachedClientId: string | null = null;
let clientIdPromise: Promise<string | null> | null = null;

const getActiveClientId = async (): Promise<string | null> => {
  // Return cached value if available and recent
  if (cachedClientId) {
    return cachedClientId;
  }
  
  // Prevent concurrent calls
  if (clientIdPromise) {
    return clientIdPromise;
  }
  
  clientIdPromise = (async () => {
    try {
      // Get current user from Supabase auth
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user?.id) {
        throw new Error('Geen gebruiker sessie');
      }
      
      // Get active client ID via tenant service
      const clientId = await tenantService.getActiveClientId(user.id);
      
      if (!clientId) {
        throw new Error('Geen actieve workspace gevonden');
      }
      
      cachedClientId = clientId;
      return clientId;
    } catch (error) {
      logger.error('Error getting active client ID:', error);
      handleSupabaseError(error, 'Operation failed');
    } finally {
      clientIdPromise = null;
    }
  })();
  
  return clientIdPromise;
};

// Clear cache when needed
export const clearClientIdCache = () => {
  cachedClientId = null;
  clientIdPromise = null;
};

// API Service Class
export class AutomationsApiService {
  
  /**
   * Get list of automations with optional filtering, sorting, and pagination
   */
  async listAutomations(options: ListAutomationsOptions = {}): Promise<{
    data: AutomationListItem[];
    total: number;
    page: number;
    limit: number;
  }> {
    try {
      const clientId = await getActiveClientId();
      const {
        search = '',
        status = 'all',
        type = 'all',
        sort_by = 'created_at',
        sort_direction = 'desc',
        page = 1,
        limit = 50
      } = options;

      let query = supabase
        .from('automations')
        .select(`
          id,
          name,
          description,
          is_enabled,
          template_id,
          schedule_cron,
          last_run_at,
          created_at,
          updated_at,
          action_config,
          filter,
          automation_templates (
            id,
            type,
            display_name,
            category
          )
        `, { count: 'exact' })
        .eq('client_id', clientId);

      // Apply filters
      if (search) {
        query = query.or(`name.ilike.%${search}%,description.ilike.%${search}%`);
      }

      if (status === 'active') {
        query = query.eq('is_enabled', true);
      } else if (status === 'paused') {
        query = query.eq('is_enabled', false);
      }

      if (type !== 'all') {
        // TODO: Implement template type filtering with proper subquery
        // Skipping for now to avoid 400 errors with joined table filters
        logger.warn('Template type filtering not yet implemented');
      }

      // Apply sorting
      query = query.order(sort_by, { ascending: sort_direction === 'asc' });

      // Apply pagination
      const offset = (page - 1) * limit;
      query = query.range(offset, offset + limit - 1);

      const { data, error, count } = await query;

      if (error) {
        handleSupabaseError(error, 'Failed to list automations');
      }

      // TODO: Add aggregated stats and recent runs via RPC call
      const enrichedData = await this.enrichAutomationsWithStats(data || []);

      return {
        data: enrichedData,
        total: count || 0,
        page,
        limit,
      };
    } catch (error) {
      handleSupabaseError(error, 'Failed to list automations');
    }
  }

  /**
   * Get automation statistics for dashboard
   */
  async getAutomationStats(): Promise<AutomationStats> {
    try {
      const clientId = await getActiveClientId();
      
      // Get basic automation counts
      const { data: automations, error: automationError } = await supabase
        .from('automations')
        .select('id, is_enabled, schedule_cron')
        .eq('client_id', clientId);

      if (automationError) throw automationError;

      const total = automations?.length || 0;
      const active = automations?.filter(a => a.is_enabled).length || 0;

      // Get run statistics for last 24h and 7 days
      const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
      const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

      const { data: recentRuns, error: runsError } = await supabase
        .from('automation_runs')
        .select(`
          status,
          started_at,
          automations!inner(client_id)
        `)
        .eq('automations.client_id', clientId)
        .gte('started_at', weekAgo);

      if (runsError) throw runsError;

      // Calculate error count (last 24h)
      const errors = recentRuns?.filter(run => 
        run.status === 'failed' && run.started_at > yesterday
      ).length || 0;

      // Calculate success rate (last 7 days)
      const totalWeekRuns = recentRuns?.length || 0;
      const successfulWeekRuns = recentRuns?.filter(run => 
        run.status === 'succeeded'
      ).length || 0;
      const successRate = totalWeekRuns > 0 
        ? Math.round((successfulWeekRuns / totalWeekRuns) * 100) 
        : 0;

      // Calculate today's scheduled (simplified - could use actual cron parsing)
      const todayScheduled = active;

      return {
        total,
        active,
        errors,
        todayScheduled,
        successRate,
      };
    } catch (error) {
      console.error('Error getting automation stats:', error);
      handleSupabaseError(error, 'Operation failed');
    }
  }

  /**
   * Get all available automation templates
   */
  async getTemplates(): Promise<Array<{
    id: string;
    type: string;
    name: string;
    display_name?: string;
    category?: string;
    description?: string;
    latest_version?: number;
    version?: number;
  }>> {
    try {
      // Try with full fields first, fallback to basic fields if needed
      let { data, error } = await supabase
        .from('automation_templates')
        .select('id, type, name, display_name, description, latest_version, version')
        .eq('is_active', true)
        .order('type');

      if (error && error.code === '42703') {
        // Some columns might not exist, try basic query
        ({ data, error } = await supabase
          .from('automation_templates')
          .select('id, type, name, description, version')
          .eq('is_active', true)
          .order('type'));
      }

      if (error) throw error;

      return data || [];
    } catch (error) {
      logger.error('Error fetching templates:', error);
      handleSupabaseError(error, 'Failed to fetch templates');
    }
  }

  /**
   * Get latest template version
   */
  async getTemplateLatestVersion(templateId: string): Promise<number> {
    try {
      // First try with latest_version field
      let { data, error } = await supabase
        .from('automation_templates')
        .select('latest_version')
        .eq('id', templateId)
        .single();

      if (error && error.code === '42703') {
        // Column doesn't exist, try with version instead
        ({ data, error } = await supabase
          .from('automation_templates')
          .select('version')
          .eq('id', templateId)
          .single());
      }

      if (error) {
        logger.warn('Failed to get template version, defaulting to 1:', error);
        return 1; // Fallback to version 1
      }

      return data?.latest_version || data?.version || 1;
    } catch (error) {
      logger.warn('Error getting template version, defaulting to 1:', error);
      return 1;
    }
  }

  /**
   * Create a new automation
   */
  async createAutomation(data: CreateAutomationRequest): Promise<AutomationListItem> {
    try {
      const clientId = await getActiveClientId();
      
      // Get the latest template version
      const templateVersion = await this.getTemplateLatestVersion(data.template_id);
      
      const automationData = {
        client_id: clientId,
        template_id: data.template_id,
        template_version: templateVersion,
        name: data.name,
        description: data.description,
        filter: data.filter,
        action_config: data.action_config,
        schedule_cron: data.schedule_cron,
        is_enabled: data.is_enabled ?? true,
      };

      const { data: result, error } = await supabase
        .from('automations')
        .insert([automationData])
        .select(`
          id,
          name,
          description,
          is_enabled,
          template_id,
          template_version,
          schedule_cron,
          last_run_at,
          created_at,
          updated_at,
          action_config,
          filter
        `)
        .single();

      if (error) {
        handleSupabaseError(error, 'Failed to create automation');
      }

      return result;
    } catch (error) {
      handleSupabaseError(error, 'Failed to create automation');
    }
  }

  /**
   * Update an existing automation
   */
  async updateAutomation(id: string, data: UpdateAutomationRequest): Promise<AutomationListItem> {
    try {
      const clientId = await getActiveClientId();

      const { data: result, error } = await supabase
        .from('automations')
        .update({
          ...data,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)
        .eq('client_id', clientId)
        .select(`
          id,
          name,
          description,
          is_enabled,
          template_id,
          schedule_cron,
          last_run_at,
          created_at,
          updated_at,
          action_config,
          filter,
          automation_templates (
            id,
            type,
            display_name,
            category
          )
        `)
        .single();

      if (error) handleSupabaseError(error, 'Operation failed');

      return result;
    } catch (error) {
      console.error('Error updating automation:', error);
      handleSupabaseError(error, 'Operation failed');
    }
  }

  /**
   * Toggle automation status (enable/disable)
   */
  async toggleAutomationStatus(id: string, enabled: boolean): Promise<void> {
    try {
      const clientId = await getActiveClientId();

      const { error } = await supabase
        .from('automations')
        .update({ 
          is_enabled: enabled,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)
        .eq('client_id', clientId);

      if (error) handleSupabaseError(error, 'Operation failed');
    } catch (error) {
      console.error('Error toggling automation status:', error);
      handleSupabaseError(error, 'Operation failed');
    }
  }

  /**
   * Delete an automation
   */
  async deleteAutomation(id: string): Promise<void> {
    try {
      const clientId = await getActiveClientId();

      const { error } = await supabase
        .from('automations')
        .delete()
        .eq('id', id)
        .eq('client_id', clientId);

      if (error) handleSupabaseError(error, 'Operation failed');
    } catch (error) {
      console.error('Error deleting automation:', error);
      handleSupabaseError(error, 'Operation failed');
    }
  }

  /**
   * Duplicate an automation
   */
  async duplicateAutomation(id: string, newName?: string): Promise<AutomationListItem> {
    try {
      const clientId = await getActiveClientId();

      // First, get the original automation
      const { data: original, error: fetchError } = await supabase
        .from('automations')
        .select('*')
        .eq('id', id)
        .eq('client_id', clientId)
        .single();

      if (fetchError) throw fetchError;

      // Create duplicate with new name
      const duplicateData = {
        client_id: clientId,
        name: newName || `${original.name} (kopie)`,
        description: original.description,
        template_id: original.template_id,
        filter: original.filter,
        schedule_cron: original.schedule_cron,
        action_config: original.action_config,
        is_enabled: false, // Start disabled
      };

      return await this.createAutomation(duplicateData);
    } catch (error) {
      console.error('Error duplicating automation:', error);
      handleSupabaseError(error, 'Operation failed');
    }
  }

  /**
   * Manually run an automation now
   */
  async runAutomationNow(id: string): Promise<{ runId: string }> {
    try {
      const clientId = await getActiveClientId();

      // Verify automation exists and belongs to client
      const { data: automation, error: fetchError } = await supabase
        .from('automations')
        .select('id, name, is_enabled')
        .eq('id', id)
        .eq('client_id', clientId)
        .single();

      if (fetchError) {
        handleSupabaseError(fetchError, 'Failed to find automation');
      }

      if (!automation.is_enabled) {
        throw new Error('Automatisering is uitgeschakeld');
      }

      // Create a manual run record with proper client_id
      const { data: run, error: runError } = await supabase
        .from('automation_runs')
        .insert([{
          client_id: clientId, // CRITICAL FIX: Add missing client_id
          automation_id: id,
          status: 'queued',
          attempt: 1,
          queued_at: new Date().toISOString(),
        }])
        .select('id')
        .single();

      if (runError) {
        handleSupabaseError(runError, 'Failed to queue automation run');
      }

      // TODO: Actually trigger the automation via n8n webhook/API
      // This could be done by calling an RPC function or webhook
      
      return { runId: run.id };
    } catch (error) {
      handleSupabaseError(error, 'Failed to run automation');
    }
  }

  /**
   * Bulk operations on multiple automations
   */
  async bulkUpdateAutomations(
    ids: string[], 
    action: 'enable' | 'disable' | 'delete',
    options?: { newStatus?: boolean }
  ): Promise<void> {
    try {
      const clientId = await getActiveClientId();

      switch (action) {
        case 'enable':
        case 'disable':
          const { error: updateError } = await supabase
            .from('automations')
            .update({ 
              is_enabled: action === 'enable',
              updated_at: new Date().toISOString(),
            })
            .in('id', ids)
            .eq('client_id', clientId);

          if (updateError) throw updateError;
          break;

        case 'delete':
          const { error: deleteError } = await supabase
            .from('automations')
            .delete()
            .in('id', ids)
            .eq('client_id', clientId);

          if (deleteError) throw deleteError;
          break;
      }
    } catch (error) {
      console.error('Error in bulk update:', error);
      handleSupabaseError(error, 'Operation failed');
    }
  }

  /**
   * Get recent runs for an automation (for row expander)
   */
  async getAutomationRuns(automationId: string, limit = 5): Promise<Array<{
    id: string;
    status: 'succeeded' | 'failed' | 'running' | 'queued';
    started_at: string;
    completed_at?: string;
    duration_seconds?: number;
    processed_count?: number;
    error_message?: string;
  }>> {
    try {
      const { data, error } = await supabase
        .from('automation_runs')
        .select(`
          id,
          status,
          started_at,
          completed_at,
          duration_seconds,
          processed_count,
          error_message
        `)
        .eq('automation_id', automationId)
        .order('started_at', { ascending: false })
        .limit(limit);

      if (error) handleSupabaseError(error, 'Operation failed');

      return data || [];
    } catch (error) {
      console.error('Error getting automation runs:', error);
      handleSupabaseError(error, 'Operation failed');
    }
  }

  /**
   * Private helper to enrich automations with stats and recent runs
   */
  private async enrichAutomationsWithStats(automations: any[]): Promise<AutomationListItem[]> {
    // TODO: This could be optimized with RPC functions or bulk queries
    const enriched = await Promise.all(
      automations.map(async (automation) => {
        try {
          // Get recent runs
          const recentRuns = await this.getAutomationRuns(automation.id, 5);
          
          // Calculate basic stats
          const totalRuns = recentRuns.length;
          const successCount = recentRuns.filter(r => r.status === 'succeeded').length;
          const failureCount = recentRuns.filter(r => r.status === 'failed').length;
          const successRate = totalRuns > 0 ? Math.round((successCount / totalRuns) * 100) : 0;
          
          return {
            ...automation,
            stats: {
              total_runs: totalRuns,
              success_count: successCount,
              failure_count: failureCount,
              success_rate: successRate,
            },
            recent_runs: recentRuns,
          };
        } catch (error) {
          console.error(`Error enriching automation ${automation.id}:`, error);
          return automation;
        }
      })
    );

    return enriched;
  }
}

// Export singleton instance
export const automationsApi = new AutomationsApiService();