import { supabase } from '../../../services/supabase';
import { logger } from '@newbuildrs/utils';

// Types imported from the database schema
export interface SmartConversionFilters {
  functionGroup?: string[];
  industry?: string[];
  subIndustry?: string[];
  location?: string[];
  marketSegment?: string[];
  businessModel?: string[];
  companySize?: {
    min?: number;
    max?: number;
  };
}

export interface SmartConversionConfig {
  id: string;
  clientId: string;
  isEnabled: boolean;
  dailyLeadQuota: number;
  filters: SmartConversionFilters;
  createdAt: string;
  updatedAt: string;
}

export interface SmartConversionStats {
  claimed_count: number;
  daily_quota: number;
  remaining: number;
  is_enabled: boolean;
}


export interface CreateSmartConversionConfigRequest {
  isEnabled: boolean;
  dailyLeadQuota: number;
  filters: SmartConversionFilters;
}

export interface UpdateSmartConversionConfigRequest {
  isEnabled?: boolean;
  dailyLeadQuota?: number;
  filters?: SmartConversionFilters;
}


// Helper function to get current user's active client ID
async function getActiveClientId(): Promise<string> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    throw new Error('User not authenticated');
  }

  const { data: userData, error } = await supabase
    .from('users')
    .select('active_client_id')
    .eq('id', user.id)
    .single();

  if (error) {
    logger.error('Failed to get user active client:', error);
    throw new Error('Failed to get active client');
  }

  if (!userData?.active_client_id) {
    throw new Error('No active client found');
  }

  return userData.active_client_id;
}

// Error handling helper
const handleSupabaseError = (error: any, context: string): never => {
  logger.error(`${context}:`, error);
  
  // Log detailed error information for debugging
  if (error?.code) {
    logger.error(`Error code: ${error.code}`);
  }
  if (error?.message) {
    logger.error(`Error message: ${error.message}`);
  }
  if (error?.details) {
    logger.error(`Error details: ${error.details}`);
  }
  
  // Handle specific error codes
  if (error?.code === '23505') {
    throw new Error('Er bestaat al een configuratie voor deze workspace');
  }
  if (error?.code === '42501') {
    throw new Error('Onvoldoende rechten om configuratie op te slaan');
  }
  if (error?.code === 'PGRST116') {
    throw new Error('Geen toegang tot Smart Conversion configuratie');
  }
  
  // Generic fallback
  throw new Error(`Er is een fout opgetreden bij ${context}`);
};

// Smart Conversion API Service Class
export class SmartConversionApiService {
  
  /**
   * Get Smart Conversion configuration for the current client
   */
  async getConfig(): Promise<SmartConversionConfig | null> {
    try {
      const clientId = await getActiveClientId();
      
      const { data, error } = await supabase
        .from('smart_conversion')
        .select('*')
        .eq('client_id', clientId)
        .single();

      if (error && error.code !== 'PGRST116') { // Not found is OK
        handleSupabaseError(error, 'het ophalen van de Smart Conversion configuratie');
      }

      if (!data) return null;

      return {
        id: data.id,
        clientId: data.client_id,
        isEnabled: data.is_enabled,
        dailyLeadQuota: data.daily_lead_quota,
        filters: data.filters || {},
        createdAt: data.created_at,
        updatedAt: data.updated_at,
      };
    } catch (error) {
      handleSupabaseError(error, 'het ophalen van de Smart Conversion configuratie');
    }
  }

  /**
   * Create Smart Conversion configuration (allows multiple configs per client)
   */
  async upsertConfig(config: CreateSmartConversionConfigRequest): Promise<void> {
    try {
      const clientId = await getActiveClientId();
      
      const { error } = await supabase
        .from('smart_conversion')
        .insert({
          client_id: clientId,
          is_enabled: config.isEnabled,
          daily_lead_quota: config.dailyLeadQuota,
          filters: config.filters || {}
        })
        .select()
        .single();

      if (error) {
        handleSupabaseError(error, 'het opslaan van de Smart Conversion configuratie');
      }
    } catch (error) {
      handleSupabaseError(error, 'het opslaan van de Smart Conversion configuratie');
    }
  }

  /**
   * Get today's Smart Conversion statistics
   */
  async getTodayStats(): Promise<SmartConversionStats> {
    try {
      const clientId = await getActiveClientId();
      
      // Get configuration
      const { data: config, error: configError } = await supabase
        .from('smart_conversion')
        .select('is_enabled, daily_lead_quota')
        .eq('client_id', clientId)
        .single();

      if (configError && configError.code !== 'PGRST116') {
        handleSupabaseError(configError, 'het ophalen van de configuratie');
      }

      // Count today's claims
      const today = new Date().toISOString().split('T')[0];
      const { count: claimedCount, error: claimsError } = await supabase
        .from('smart_conversion_daily_claims')
        .select('*', { count: 'exact', head: true })
        .eq('client_id', clientId)
        .eq('claimed_on', today);

      if (claimsError) {
        handleSupabaseError(claimsError, 'het ophalen van geclaimde leads');
      }

      const dailyQuota = config?.daily_lead_quota || 0;
      const claimed = claimedCount || 0;
      
      return {
        claimed_count: claimed,
        daily_quota: dailyQuota,
        remaining: Math.max(0, dailyQuota - claimed),
        is_enabled: config?.is_enabled || false
      };
    } catch (error) {
      handleSupabaseError(error, 'het ophalen van de Smart Conversion statistieken');
    }
  }



  /**
   * Get Smart Conversion daily claims for the current client
   */
  async getDailyClaims(date?: string): Promise<any[]> {
    try {
      const clientId = await getActiveClientId();
      const targetDate = date || new Date().toISOString().split('T')[0]; // Today's date in YYYY-MM-DD format
      
      const { data, error } = await supabase
        .from('smart_conversion_daily_claims')
        .select(`
          lead_id,
          claimed_on,
          created_at,
          leads (
            first_name,
            last_name,
            email,
            job_title,
            company_id,
            companies (
              name,
              domain
            )
          )
        `)
        .eq('client_id', clientId)
        .eq('claimed_on', targetDate)
        .order('created_at', { ascending: false });

      if (error) {
        handleSupabaseError(error, 'het ophalen van geclaimde leads');
      }

      return data || [];
    } catch (error) {
      handleSupabaseError(error, 'het ophalen van geclaimde leads');
    }
  }
}

// Export singleton instance
export const smartConversionApi = new SmartConversionApiService();