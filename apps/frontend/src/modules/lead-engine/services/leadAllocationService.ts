import { supabase } from '../../../services/supabase';

export interface DailyLeadAllocation {
  id: string;
  clientId: string;
  date: string; // YYYY-MM-DD
  dailyLimit: number;
  leadsAllocated: number;
  leadsRemaining: number;
  isWeekday: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface LeadAllocationHistory {
  id: string;
  clientId: string;
  campaignId: string;
  leadsAllocated: number;
  allocationDate: string;
  campaignName: string;
  segmentIds: string[];
  createdAt: string;
}

export interface LeadAllocationStatus {
  today: {
    date: string;
    dailyLimit: number;
    leadsAllocated: number;
    leadsRemaining: number;
    isWeekday: boolean;
  };
  canAllocate: boolean;
  maxAllowedToday: number;
  currentUsage: {
    thisWeek: number;
    thisMonth: number;
  };
}

class LeadAllocationService {
  // TEMPORARY: Mock storage for campaign allocations per client
  private mockCampaignAllocations = new Map<string, Map<string, number>>();

  /**
   * Get current day's lead allocation status for a client
   */
  async getTodaysAllocationStatus(clientId: string): Promise<LeadAllocationStatus> {
    const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
    const isWeekday = this.isWeekday(new Date());
    
    // TEMPORARY: Since tables don't exist yet, return mock data
    console.log('⚠️ TEMP: Using mock lead allocation data - tables not yet created');
    
    // Mock daily limit based on clientId (can be made configurable later)
    const dailyLimit = 300; // Default to medium package

    // Calculate total allocated from all campaigns for this client
    const clientAllocations = this.mockCampaignAllocations.get(clientId) || new Map();
    const totalAllocated = Array.from(clientAllocations.values()).reduce((sum, allocated) => sum + allocated, 0);

    // Mock today's allocation data
    const mockAllocation = {
      client_id: clientId,
      date: today,
      daily_limit: dailyLimit,
      leads_allocated: totalAllocated,
      leads_remaining: dailyLimit - totalAllocated,
      is_weekday: isWeekday ? 'true' : 'false'
    };

    // TEMPORARY: Use mock allocation until tables exist
    const allocation = mockAllocation;

    // Mock usage statistics
    const thisWeek = 245; // Mock weekly usage
    const thisMonth = 890; // Mock monthly usage

    return {
      today: {
        date: today,
        dailyLimit: allocation.daily_limit,
        leadsAllocated: allocation.leads_allocated,
        leadsRemaining: allocation.leads_remaining,
        isWeekday
      },
      canAllocate: allocation.leads_remaining > 0 && isWeekday,
      maxAllowedToday: allocation.leads_remaining,
      currentUsage: {
        thisWeek,
        thisMonth
      }
    };
  }

  /**
   * Allocate leads to a campaign
   */
  async allocateLeads(
    clientId: string,
    campaignId: string,
    campaignName: string,
    leadsCount: number,
    segmentIds: string[]
  ): Promise<{ success: boolean; message: string; remainingLeads?: number }> {
    // TEMPORARY: Mock allocation until tables exist
    console.log('⚠️ TEMP: Mock allocating leads - tables not yet created', {
      clientId,
      campaignId,
      campaignName,
      leadsCount,
      segmentIds
    });

    const status = await this.getTodaysAllocationStatus(clientId);
    
    if (!status.canAllocate) {
      return {
        success: false,
        message: status.today.isWeekday 
          ? 'Dagelijkse lead limiet bereikt'
          : 'Leads kunnen alleen toegewezen worden op werkdagen'
      };
    }

    if (leadsCount > status.maxAllowedToday) {
      return {
        success: false,
        message: `Je kunt vandaag maximaal ${status.maxAllowedToday} leads toewijzen. Je vraagt om ${leadsCount} leads.`
      };
    }

    // TEMPORARY: Store allocation in mock storage
    let clientAllocations = this.mockCampaignAllocations.get(clientId);
    if (!clientAllocations) {
      clientAllocations = new Map();
      this.mockCampaignAllocations.set(clientId, clientAllocations);
    }
    
    // Add or update allocation for this campaign
    const currentlyAllocated = clientAllocations.get(campaignId) || 0;
    clientAllocations.set(campaignId, currentlyAllocated + leadsCount);
    
    console.log(`📊 MOCK: Campaign ${campaignId} now has ${currentlyAllocated + leadsCount} leads allocated`);
    console.log(`📊 MOCK: Client ${clientId} total allocations:`, Object.fromEntries(clientAllocations));

    // Mock successful allocation
    return {
      success: true,
      message: `${leadsCount} leads succesvol toegewezen aan campagne`,
      remainingLeads: status.today.leadsRemaining - leadsCount
    };
  }

  /**
   * Get allocation history for a client
   */
  async getAllocationHistory(
    clientId: string,
    days: number = 30
  ): Promise<LeadAllocationHistory[]> {
    // TEMPORARY: Return mock history data
    console.log('⚠️ TEMP: Using mock allocation history - tables not yet created');
    
    return [
      {
        id: '1',
        clientId,
        campaignId: 'campaign-1',
        leadsAllocated: 100,
        allocationDate: new Date().toISOString().split('T')[0],
        campaignName: 'Test Campaign 1',
        segmentIds: ['segment-1'],
        createdAt: new Date().toISOString()
      },
      {
        id: '2',
        clientId,
        campaignId: 'campaign-2',
        leadsAllocated: 145,
        allocationDate: new Date(Date.now() - 86400000).toISOString().split('T')[0],
        campaignName: 'Test Campaign 2',
        segmentIds: ['segment-2', 'segment-3'],
        createdAt: new Date(Date.now() - 86400000).toISOString()
      }
    ];
  }

  /**
   * Check if date is a weekday (Monday-Friday)
   */
  private isWeekday(date: Date): boolean {
    const day = date.getDay();
    return day >= 1 && day <= 5; // Monday = 1, Friday = 5
  }

  /**
   * Get start of current week (Monday)
   */
  private getWeekStart(date: Date): string {
    const start = new Date(date);
    const day = start.getDay();
    const diff = start.getDate() - day + (day === 0 ? -6 : 1); // Adjust for Sunday
    start.setDate(diff);
    return start.toISOString().split('T')[0];
  }

  /**
   * Deallocate leads from a campaign (when campaign is stopped/deleted)
   */
  async deallocateLeads(
    clientId: string,
    campaignId: string,
    leadsCount: number,
    reason: 'campaign_stopped' | 'campaign_deleted' | 'manual_adjustment' = 'manual_adjustment'
  ): Promise<{ success: boolean; message: string; newRemainingLeads?: number }> {
    // TEMPORARY: Mock deallocation until tables exist
    console.log('⚠️ TEMP: Mock deallocating leads - tables not yet created', {
      clientId,
      campaignId,
      leadsCount,
      reason
    });

    // TEMPORARY: Remove allocation from mock storage
    const clientAllocations = this.mockCampaignAllocations.get(clientId);
    if (clientAllocations && clientAllocations.has(campaignId)) {
      const currentlyAllocated = clientAllocations.get(campaignId) || 0;
      const newAllocated = Math.max(0, currentlyAllocated - leadsCount);
      
      if (newAllocated === 0) {
        clientAllocations.delete(campaignId);
      } else {
        clientAllocations.set(campaignId, newAllocated);
      }
      
      console.log(`📊 MOCK: Campaign ${campaignId} now has ${newAllocated} leads allocated`);
      console.log(`📊 MOCK: Client ${clientId} total allocations:`, Object.fromEntries(clientAllocations));
    }

    const status = await this.getTodaysAllocationStatus(clientId);

    return {
      success: true,
      message: `${leadsCount} leads succesvol teruggekregen van campagne`,
      newRemainingLeads: status.today.leadsRemaining
    };
  }

  /**
   * Get allocated leads for a specific campaign
   */
  async getCampaignAllocatedLeads(
    clientId: string,
    campaignId: string
  ): Promise<number> {
    // TEMPORARY: Get from mock storage
    console.log('⚠️ TEMP: Getting campaign allocated leads from mock storage');
    
    const clientAllocations = this.mockCampaignAllocations.get(clientId);
    if (!clientAllocations) {
      console.log(`📊 MOCK: No allocations found for client ${clientId}`);
      return 0;
    }
    
    const allocated = clientAllocations.get(campaignId) || 0;
    console.log(`📊 MOCK: Campaign ${campaignId} has ${allocated} leads allocated`);
    
    return allocated;
  }

  /**
   * Check if client can allocate specific number of leads
   */
  async canAllocateLeads(
    clientId: string,
    requestedLeads: number
  ): Promise<{ canAllocate: boolean; availableLeads: number; message?: string }> {
    const status = await this.getTodaysAllocationStatus(clientId);
    
    if (!status.today.isWeekday) {
      return {
        canAllocate: false,
        availableLeads: 0,
        message: 'Leads kunnen alleen toegewezen worden op werkdagen'
      };
    }

    if (requestedLeads > status.maxAllowedToday) {
      return {
        canAllocate: false,
        availableLeads: status.maxAllowedToday,
        message: `Je hebt nog ${status.maxAllowedToday} leads beschikbaar vandaag`
      };
    }

    return {
      canAllocate: true,
      availableLeads: status.maxAllowedToday
    };
  }

  /**
   * Reset daily allocations (typically called by a scheduled job)
   */
  async resetDailyAllocations(): Promise<void> {
    const today = new Date().toISOString().split('T')[0];
    const isWeekday = this.isWeekday(new Date());

    if (!isWeekday) {
      console.log('Not a weekday, skipping allocation reset');
      return;
    }

    // Get all active subscriptions
    const { data: subscriptions, error } = await supabase
      .from('client_subscriptions')
      .select(`
        client_id,
        subscription_plans!inner(daily_lead_limit)
      `)
      .eq('status', 'active');

    if (error) {
      console.error('Error fetching subscriptions for reset:', error);
      return;
    }

    // Create or update allocation records for each client
    for (const subscription of subscriptions || []) {
      const dailyLimit = subscription.subscription_plans?.daily_lead_limit || 200;
      
      await supabase
        .from('daily_lead_allocations')
        .upsert({
          client_id: subscription.client_id,
          date: today,
          daily_limit: dailyLimit,
          leads_allocated: 0,
          leads_remaining: dailyLimit,
          is_weekday: 'true'
        }, {
          onConflict: 'client_id,date'
        });
    }

    console.log(`Daily allocations reset for ${subscriptions?.length || 0} clients`);
  }
}

export const leadAllocationService = new LeadAllocationService();