import { Campaign, CampaignMetrics, CampaignsResponse, CampaignFilters, PaginationInfo } from '../types';
import { supabase } from '../../../services/supabase';

// Mock data voor realistische campaigns
const mockCampaigns: Campaign[] = [
  {
    id: '1',
    name: 'SaaS Outreach Q1 2025',
    status: 'actief',
    isActive: true,
    emailsSent: 1247,
    replyRate: 12.4,
    replies: 154,
    conversions: 23,
    createdAt: new Date('2024-12-15'),
    updatedAt: new Date('2025-01-06'),
    description: 'Cold outreach campagne gericht op SaaS bedrijven',
    targetAudience: 'Tech CEOs, CTOs',
    template: 'SaaS Demo Template'
  },
  {
    id: '2',
    name: 'E-commerce Partnership',
    status: 'actief',
    isActive: true,
    emailsSent: 892,
    replyRate: 8.7,
    replies: 78,
    conversions: 12,
    createdAt: new Date('2024-12-20'),
    updatedAt: new Date('2025-01-05'),
    description: 'Partnership opportunities voor e-commerce platforms',
    targetAudience: 'E-commerce Directors',
    template: 'Partnership Template'
  },
  {
    id: '3',
    name: 'Fintech Lead Generation',
    status: 'gepauzeerd',
    isActive: false,
    emailsSent: 634,
    replyRate: 15.2,
    replies: 96,
    conversions: 31,
    createdAt: new Date('2024-12-01'),
    updatedAt: new Date('2024-12-28'),
    description: 'Lead generatie voor fintech startups',
    targetAudience: 'Fintech Founders',
    template: 'Fintech Intro Template'
  },
  {
    id: '4',
    name: 'Healthcare Solutions',
    status: 'voltooid',
    isActive: false,
    emailsSent: 2156,
    replyRate: 6.8,
    replies: 147,
    conversions: 18,
    createdAt: new Date('2024-11-15'),
    updatedAt: new Date('2024-12-15'),
    description: 'Healthcare technology solutions campagne',
    targetAudience: 'Healthcare IT Managers',
    template: 'Healthcare Template'
  },
  {
    id: '5',
    name: 'Enterprise Security',
    status: 'concept',
    isActive: false,
    emailsSent: 0,
    replyRate: 0,
    replies: 0,
    conversions: 0,
    createdAt: new Date('2024-12-30'),
    updatedAt: new Date('2025-01-02'),
    description: 'Security solutions voor enterprise klanten',
    targetAudience: 'CISOs, Security Managers',
    template: 'Security Template'
  },
  {
    id: '6',
    name: 'Retail Technology',
    status: 'actief',
    isActive: true,
    emailsSent: 1789,
    replyRate: 9.3,
    replies: 166,
    conversions: 28,
    createdAt: new Date('2024-11-28'),
    updatedAt: new Date('2025-01-06'),
    description: 'Retail tech solutions en POS systemen',
    targetAudience: 'Retail IT Directors',
    template: 'Retail Template'
  },
  {
    id: '7',
    name: 'AI & Machine Learning',
    status: 'gestopt',
    isActive: false,
    emailsSent: 445,
    replyRate: 4.2,
    replies: 19,
    conversions: 3,
    createdAt: new Date('2024-10-15'),
    updatedAt: new Date('2024-11-20'),
    description: 'AI en ML solutions voor bedrijven',
    targetAudience: 'Data Scientists, AI Engineers',
    template: 'AI Template'
  },
  {
    id: '8',
    name: 'Manufacturing IoT',
    status: 'actief',
    isActive: true,
    emailsSent: 1023,
    replyRate: 11.7,
    replies: 119,
    conversions: 19,
    createdAt: new Date('2024-12-10'),
    updatedAt: new Date('2025-01-04'),
    description: 'IoT solutions voor manufacturing industrie',
    targetAudience: 'Manufacturing Directors',
    template: 'Manufacturing Template'
  }
];

// Utility functies
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

const filterCampaigns = (campaigns: Campaign[], filters: CampaignFilters): Campaign[] => {
  return campaigns.filter(campaign => {
    // Search filter
    if (filters.search) {
      const searchTerm = filters.search.toLowerCase();
      if (!campaign.name.toLowerCase().includes(searchTerm) && 
          !campaign.description?.toLowerCase().includes(searchTerm) &&
          !campaign.targetAudience?.toLowerCase().includes(searchTerm)) {
        return false;
      }
    }

    // Status filter
    if (filters.status && filters.status.length > 0) {
      if (!filters.status.includes(campaign.status)) {
        return false;
      }
    }

    // Active filter
    if (filters.isActive !== undefined) {
      if (campaign.isActive !== filters.isActive) {
        return false;
      }
    }

    // Date range filter
    if (filters.dateRange) {
      const campaignDate = campaign.createdAt;
      if (campaignDate < filters.dateRange.from || campaignDate > filters.dateRange.to) {
        return false;
      }
    }

    return true;
  });
};

const calculateMetrics = (campaigns: Campaign[]): CampaignMetrics => {
  const totalCampaigns = campaigns.length;
  
  return {
    totalEmailsSent: campaigns.reduce((sum, c) => sum + c.emailsSent, 0),
    averageReplyRate: totalCampaigns > 0 
      ? campaigns.reduce((sum, c) => sum + c.replyRate, 0) / totalCampaigns 
      : 0,
    totalReplies: campaigns.reduce((sum, c) => sum + c.replies, 0),
    totalConversions: campaigns.reduce((sum, c) => sum + c.conversions, 0),
  };
};

const paginateData = <T>(data: T[], page: number, pageSize: number): { items: T[]; pagination: PaginationInfo } => {
  const total = data.length;
  const totalPages = Math.ceil(total / pageSize);
  const startIndex = (page - 1) * pageSize;
  const items = data.slice(startIndex, startIndex + pageSize);

  return {
    items,
    pagination: {
      page,
      pageSize,
      total,
      totalPages,
    }
  };
};

// Service class
export class CampaignService {
  static async getCampaigns(
    clientId: string,
    filters: CampaignFilters = {},
    page: number = 1,
    pageSize: number = 10
  ): Promise<CampaignsResponse> {
    console.log('🔍 CampaignService.getCampaigns called with:', { clientId, filters, page, pageSize });
    
    try {
      // Build query with filters
      let query = supabase
        .from('campaigns')
        .select('id, name, status, channel, subject_a, subject_b, subject_c, email_a, email_b, email_c, audience_filter, created_at, client_id')
        .eq('client_id', clientId)
        .order('created_at', { ascending: false });
      
      console.log('📊 Base query built for client_id:', clientId);

      // Apply filters
      if (filters.search) {
        query = query.or(`name.ilike.%${filters.search}%`);
      }

      if (filters.status && filters.status.length > 0) {
        query = query.in('status', filters.status);
      }

      // Execute query
      const { data: campaigns, error, count } = await query
        .range((page - 1) * pageSize, page * pageSize - 1);

      console.log('📊 Supabase query result:', { campaigns, error, count });

      if (error) throw error;

      // Transform database data to frontend format
      const transformedCampaigns: Campaign[] = (campaigns || []).map(campaign => ({
        id: campaign.id,
        name: campaign.name,
        status: campaign.status,
        isActive: campaign.status === 'active',
        emailsSent: 0, // TODO: Get from campaign metrics
        replyRate: 0, // TODO: Calculate from responses
        replies: 0, // TODO: Get from campaign metrics
        conversions: 0, // TODO: Get from campaign metrics
        createdAt: new Date(campaign.created_at),
        updatedAt: new Date(campaign.created_at),
        description: `${campaign.channel} campagne`,
        targetAudience: campaign.audience_filter ? 
          Object.keys(campaign.audience_filter).join(', ') : 
          'Algemeen',
        template: `${campaign.channel} template`,
        // Include additional fields for Accept & Start
        channel: campaign.channel,
        subject_a: campaign.subject_a,
        subject_b: campaign.subject_b,
        subject_c: campaign.subject_c,
        email_a: campaign.email_a,
        email_b: campaign.email_b,
        email_c: campaign.email_c,
        audience_filter: campaign.audience_filter
      }));

      // Calculate basic metrics
      const metrics: CampaignMetrics = {
        totalEmailsSent: transformedCampaigns.reduce((sum, c) => sum + c.emailsSent, 0),
        averageReplyRate: transformedCampaigns.length > 0 
          ? transformedCampaigns.reduce((sum, c) => sum + c.replyRate, 0) / transformedCampaigns.length 
          : 0,
        totalReplies: transformedCampaigns.reduce((sum, c) => sum + c.replies, 0),
        totalConversions: transformedCampaigns.reduce((sum, c) => sum + c.conversions, 0),
      };

      const pagination: PaginationInfo = {
        page,
        pageSize,
        total: count || 0,
        totalPages: Math.ceil((count || 0) / pageSize),
      };

      return {
        campaigns: transformedCampaigns,
        metrics,
        pagination,
      };

    } catch (error) {
      console.error('Error fetching campaigns:', error);
      // Fallback to empty response
      return {
        campaigns: [],
        metrics: {
          totalEmailsSent: 0,
          averageReplyRate: 0,
          totalReplies: 0,
          totalConversions: 0,
        },
        pagination: {
          page,
          pageSize,
          total: 0,
          totalPages: 0,
        },
      };
    }
  }

  static async getCampaignById(id: string, clientId: string): Promise<Campaign | null> {
    try {
      const { data: campaign, error } = await supabase
        .from('campaigns')
        .select('*')
        .eq('id', id)
        .eq('client_id', clientId)
        .single();

      if (error) throw error;
      if (!campaign) return null;

      return {
        id: campaign.id,
        name: campaign.name,
        status: campaign.status,
        isActive: campaign.status === 'active',
        emailsSent: 0, // TODO: Get from metrics
        replyRate: 0,
        replies: 0,
        conversions: 0,
        createdAt: new Date(campaign.created_at),
        updatedAt: new Date(campaign.created_at),
        description: `${campaign.channel} campagne`,
        targetAudience: campaign.audience_filter ? 
          Object.keys(campaign.audience_filter).join(', ') : 
          'Algemeen',
        template: `${campaign.channel} template`
      };
    } catch (error) {
      console.error('Error fetching campaign by ID:', error);
      return null;
    }
  }

  static async createCampaign(campaignData: any): Promise<Campaign> {
    try {
      const { data: campaign, error } = await supabase
        .from('campaigns')
        .insert(campaignData)
        .select()
        .single();

      if (error) throw error;

      return {
        id: campaign.id,
        name: campaign.name,
        status: campaign.status,
        isActive: campaign.status === 'active',
        emailsSent: 0,
        replyRate: 0,
        replies: 0,
        conversions: 0,
        createdAt: new Date(campaign.created_at),
        updatedAt: new Date(campaign.created_at),
        description: `${campaign.channel} campagne`,
        targetAudience: campaign.audience_filter ? 
          Object.keys(campaign.audience_filter).join(', ') : 
          'Algemeen',
        template: `${campaign.channel} template`
      };
    } catch (error) {
      console.error('Error creating campaign:', error);
      throw error;
    }
  }

  static async updateCampaign(id: string, updates: any, clientId: string): Promise<Campaign | null> {
    try {
      const { data: campaign, error } = await supabase
        .from('campaigns')
        .update(updates)
        .eq('id', id)
        .eq('client_id', clientId)
        .select()
        .single();

      if (error) throw error;
      if (!campaign) return null;

      return {
        id: campaign.id,
        name: campaign.name,
        status: campaign.status,
        isActive: campaign.status === 'active',
        emailsSent: 0,
        replyRate: 0,
        replies: 0,
        conversions: 0,
        createdAt: new Date(campaign.created_at),
        updatedAt: new Date(campaign.created_at),
        description: `${campaign.channel} campagne`,
        targetAudience: campaign.audience_filter ? 
          Object.keys(campaign.audience_filter).join(', ') : 
          'Algemeen',
        template: `${campaign.channel} template`
      };
    } catch (error) {
      console.error('Error updating campaign:', error);
      return null;
    }
  }

  static async deleteCampaign(id: string, clientId: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('campaigns')
        .delete()
        .eq('id', id)
        .eq('client_id', clientId);

      if (error) throw error;
      return true;
    } catch (error) {
      console.error('Error deleting campaign:', error);
      return false;
    }
  }

  // Helper methods voor specifieke acties
  static async pauseCampaign(id: string, clientId: string): Promise<Campaign | null> {
    return this.updateCampaign(id, { status: 'paused' }, clientId);
  }

  static async resumeCampaign(id: string, clientId: string): Promise<Campaign | null> {
    return this.updateCampaign(id, { status: 'active' }, clientId);
  }

  static async stopCampaign(id: string, clientId: string): Promise<Campaign | null> {
    return this.updateCampaign(id, { status: 'completed' }, clientId);
  }

  static async completeCampaign(id: string, clientId: string): Promise<Campaign | null> {
    return this.updateCampaign(id, { status: 'completed' }, clientId);
  }

  // Race-safe campaign activation method with webhook integration
  static async activateCampaign(id: string, clientId: string): Promise<{ success: boolean; campaign?: Campaign; error?: string }> {
    try {
      // Step 1: Get current campaign state to ensure race-safety
      const { data: currentCampaign, error: fetchError } = await supabase
        .from('campaigns')
        .select('*')
        .eq('id', id)
        .eq('client_id', clientId)
        .single();

      if (fetchError) {
        console.error('Error fetching campaign for activation:', fetchError);
        return { success: false, error: 'Campagne niet gevonden' };
      }

      if (!currentCampaign) {
        return { success: false, error: 'Campagne niet gevonden' };
      }

      // Step 2: Validate current status
      const validStartStatuses = ['draft', 'concept', 'planned'];
      if (!validStartStatuses.includes(currentCampaign.status)) {
        return { 
          success: false, 
          error: `Campagne kan niet worden geactiveerd vanuit status "${currentCampaign.status}"` 
        };
      }

      // Step 3: Send webhook to N8N/Instantly first (import here to avoid circular dependency)
      try {
        const { acceptAndStartCampaign } = await import('../services/instantlyIntegrationApi');
        const webhookResult = await acceptAndStartCampaign(currentCampaign, clientId);
        
        if (!webhookResult.success) {
          console.error('Webhook failed during activation:', webhookResult.message);
          return { 
            success: false, 
            error: `Webhook gefaald: ${webhookResult.message}` 
          };
        }
        
        console.log('✅ Webhook successfully sent for campaign activation:', webhookResult.message);
      } catch (webhookError: any) {
        console.error('Error sending webhook during activation:', webhookError);
        return { 
          success: false, 
          error: `Webhook error: ${webhookError.message}` 
        };
      }

      // Step 4: Update status to "active" and enable auto-assign (only after successful webhook)
      const { data: updatedCampaign, error: updateError } = await supabase
        .from('campaigns')
        .update({ 
          status: 'active',
          auto_assign_enabled: true, // Enable automatic lead feeding
        })
        .eq('id', id)
        .eq('client_id', clientId)
        .eq('status', currentCampaign.status) // Ensure status hasn't changed since we fetched it
        .select()
        .single();

      if (updateError) {
        console.error('Error updating campaign status:', updateError);
        return { success: false, error: 'Status update gefaald' };
      }

      if (!updatedCampaign) {
        return { 
          success: false, 
          error: 'Status update gefaald - campagne mogelijk al gewijzigd door ander proces' 
        };
      }

      // Step 5: Transform to frontend format and return
      const transformedCampaign = this.transformCampaignData(updatedCampaign);

      console.log('✅ Campaign successfully activated with webhook:', {
        id: updatedCampaign.id,
        name: updatedCampaign.name,
        status: updatedCampaign.status
      });

      return { success: true, campaign: transformedCampaign };

    } catch (error: any) {
      console.error('❌ Error in activateCampaign:', error);
      return { 
        success: false, 
        error: `Activatie gefaald: ${error.message}` 
      };
    }
  }

  // Helper method to get campaign in database format for integration APIs
  static async getCampaignForIntegration(id: string, clientId: string): Promise<any | null> {
    try {
      const { data: campaign, error } = await supabase
        .from('campaigns')
        .select('*')
        .eq('id', id)
        .eq('client_id', clientId)
        .single();

      if (error) {
        console.error('Error fetching campaign for integration:', error);
        return null;
      }

      return campaign;
    } catch (error) {
      console.error('Error in getCampaignForIntegration:', error);
      return null;
    }
  }

  // Enhanced campaign status toggle with webhook integration
  static async toggleCampaignStatus(
    campaignId: string, 
    clientId: string
  ): Promise<{ success: boolean; message: string; campaign?: Campaign; error?: string }> {
    try {
      // Step 1: Get current campaign state
      const { data: currentCampaign, error: fetchError } = await supabase
        .from('campaigns')
        .select('*')
        .eq('id', campaignId)
        .eq('client_id', clientId)
        .single();

      if (fetchError) {
        console.error('Error fetching campaign for toggle:', fetchError);
        return { success: false, message: 'Campagne niet gevonden', error: fetchError.message };
      }

      if (!currentCampaign) {
        return { success: false, message: 'Campagne niet gevonden' };
      }

      // Step 2: Determine action based on current status
      const isActive = currentCampaign.status === 'active';
      
      if (isActive) {
        // Deactivate: Set to planned (paused state)
        const { data: updatedCampaign, error: updateError } = await supabase
          .from('campaigns')
          .update({ 
            status: 'planned',
            auto_assign_enabled: false
          })
          .eq('id', campaignId)
          .eq('client_id', clientId)
          .select()
          .single();

        if (updateError) {
          console.error('Error updating campaign to planned:', updateError);
          return { success: false, message: 'Status update gefaald', error: updateError.message };
        }

        const transformedCampaign = this.transformCampaignData(updatedCampaign);
        
        console.log('✅ Campaign deactivated:', {
          id: campaignId,
          oldStatus: currentCampaign.status,
          newStatus: updatedCampaign.status
        });

        return { 
          success: true, 
          message: 'Campagne gedeactiveerd',
          campaign: transformedCampaign
        };
      } else {
        // Activate: Need to validate, send webhook, then update status
        const validStartStatuses = ['draft', 'concept', 'planned'];
        
        if (!validStartStatuses.includes(currentCampaign.status)) {
          return { 
            success: false, 
            message: `Campagne kan niet worden geactiveerd vanuit status "${currentCampaign.status}". Alleen draft, concept of planned campagnes kunnen worden gestart.`
          };
        }

        // Step 3: Use the existing activateCampaign method for complex activation logic
        const activationResult = await this.activateCampaign(campaignId, clientId);
        
        if (!activationResult.success) {
          return {
            success: false,
            message: activationResult.error || 'Activatie gefaald',
            error: activationResult.error
          };
        }

        console.log('✅ Campaign activated via toggle:', {
          id: campaignId,
          oldStatus: currentCampaign.status,
          newStatus: 'active'
        });

        return {
          success: true,
          message: 'Campagne geactiveerd',
          campaign: activationResult.campaign
        };
      }

    } catch (error: any) {
      console.error('❌ Error in toggleCampaignStatus:', error);
      return { 
        success: false, 
        message: `Toggle gefaald: ${error.message}`,
        error: error.message
      };
    }
  }

  // Helper method to transform database campaign to frontend format
  private static transformCampaignData(campaign: any): Campaign {
    return {
      id: campaign.id,
      name: campaign.name,
      status: campaign.status,
      isActive: campaign.status === 'active',
      emailsSent: 0, // TODO: Get from metrics
      replyRate: 0,
      replies: 0,
      conversions: 0,
      createdAt: new Date(campaign.created_at),
      updatedAt: new Date(campaign.created_at),
      description: `${campaign.channel} campagne`,
      targetAudience: campaign.audience_filter ? 
        Object.keys(campaign.audience_filter).join(', ') : 
        'Algemeen',
      template: `${campaign.channel} template`,
      channel: campaign.channel,
      subject_a: campaign.subject_a,
      subject_b: campaign.subject_b,
      subject_c: campaign.subject_c,
      email_a: campaign.email_a,
      email_b: campaign.email_b,
      email_c: campaign.email_c,
      audience_filter: campaign.audience_filter
    };
  }
}