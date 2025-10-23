import { supabase } from '../../../services/supabase';
import { segmentsApi } from './segmentsApi';
import type { Segment } from '../types/segments.types';

export interface CampaignCreationData {
  name: string;
  channel: 'email' | 'linkedin';
  segment_id: string;
  audience_filter: any; // The segment's filters will be used
  client_id: string;
  status: 'draft';
  auto_assign_enabled: boolean;
}

export interface CreateCampaignFromSegmentParams {
  segment: Segment;
  campaignName?: string;
  channel: 'email' | 'linkedin';
  clientId: string;
}

export const campaignIntegration = {
  /**
   * Create a new campaign from a segment
   */
  async createCampaignFromSegment({
    segment,
    campaignName,
    channel = 'email',
    clientId
  }: CreateCampaignFromSegmentParams): Promise<{ success: boolean; campaignId?: string; error?: string }> {
    try {
      // Generate campaign name if not provided
      const finalCampaignName = campaignName || `${segment.name} - ${channel.charAt(0).toUpperCase()}${channel.slice(1)} Campagne`;
      
      // Create campaign data
      const campaignData: CampaignCreationData = {
        name: finalCampaignName,
        channel,
        segment_id: segment.id,
        audience_filter: segment.filters,
        client_id: clientId,
        status: 'draft',
        auto_assign_enabled: false // Will be enabled when campaign is activated
      };

      // Create campaign in database
      const { data: campaign, error: campaignError } = await supabase
        .from('campaigns')
        .insert(campaignData)
        .select()
        .single();

      if (campaignError) {
        console.error('Error creating campaign:', campaignError);
        return { success: false, error: 'Fout bij het maken van de campagne' };
      }

      // Link segment to campaign
      await segmentsApi.linkSegmentToCampaign(segment.id, campaign.id);

      return { success: true, campaignId: campaign.id };
    } catch (error: any) {
      console.error('Error in createCampaignFromSegment:', error);
      return { success: false, error: error.message || 'Onbekende fout' };
    }
  },

  /**
   * Get campaigns linked to a segment
   */
  async getCampaignsForSegment(segmentId: string): Promise<any[]> {
    try {
      return await segmentsApi.getSegmentCampaigns(segmentId);
    } catch (error) {
      console.error('Error fetching campaigns for segment:', error);
      return [];
    }
  },

  /**
   * Update campaign's audience filter when segment filters change
   */
  async syncSegmentFiltersToLinkedCampaigns(segmentId: string, newFilters: any): Promise<void> {
    try {
      // Get all campaigns linked to this segment
      const linkedCampaigns = await this.getCampaignsForSegment(segmentId);
      
      // Update each campaign's audience_filter
      const updatePromises = linkedCampaigns.map(async (campaignUsage: any) => {
        if (campaignUsage.campaign) {
          const { error } = await supabase
            .from('campaigns')
            .update({ audience_filter: newFilters })
            .eq('id', campaignUsage.campaign.id);

          if (error) {
            console.error(`Error updating campaign ${campaignUsage.campaign.id}:`, error);
          }
        }
      });

      await Promise.all(updatePromises);
    } catch (error) {
      console.error('Error syncing segment filters to campaigns:', error);
    }
  },

  /**
   * Navigate to Lead Engine with pre-filled campaign data
   */
  navigateToCreateCampaign(segment: Segment, channel: 'email' | 'linkedin' = 'email'): string {
    const params = new URLSearchParams({
      segment_id: segment.id,
      segment_name: segment.name,
      channel,
      audience_filter: JSON.stringify(segment.filters),
      lead_count: segment.lead_count.toString()
    });

    return `/lead-engine?tab=campaigns&action=create&${params.toString()}`;
  },

  /**
   * Quick campaign creation - creates campaign and navigates to editor
   */
  async quickCreateCampaign(segment: Segment, channel: 'email' | 'linkedin', clientId: string): Promise<string | null> {
    try {
      const result = await this.createCampaignFromSegment({
        segment,
        channel,
        clientId
      });

      if (!result.success || !result.campaignId) {
        throw new Error(result.error || 'Campaign creation failed');
      }

      // Return URL to navigate to campaign editor
      return `/lead-engine?tab=campaigns&campaign_id=${result.campaignId}&action=edit`;
    } catch (error) {
      console.error('Error in quick campaign creation:', error);
      return null;
    }
  }
};