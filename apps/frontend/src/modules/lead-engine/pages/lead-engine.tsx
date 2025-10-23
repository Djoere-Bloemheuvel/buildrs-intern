import { LeadEngineHeader } from '../components/lead-engine-header';
import { LeadEngineTabs } from '../components/lead-engine-tabs';
import { KpiCards } from '../components/kpi-cards';
import { CampaignsTable } from '../components/campaigns-table';
import { EmptyState } from '../components/empty-state';
import { NewCampaignModal } from '../components/new-campaign-modal';
import { useLeadEngine } from '../hooks/use-lead-engine';
import { CampaignService } from '../services/campaignService';
import { useTenant } from '../../../contexts/TenantContext';
import { useState } from 'react';
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@newbuildrs/ui';
import { AlertTriangle, ChevronDown, Filter, CheckCircle, Send } from 'lucide-react';
import { acceptAndStartCampaign, canCampaignBeStarted } from '../services/instantlyIntegrationApi';

export function LeadEnginePage() {
  const {
    campaigns,
    metrics,
    pagination,
    isLoading,
    currentTab,
    filters,
    setCurrentTab,
    setFilters,
    setPage,
    refetch,
  } = useLeadEngine();

  const { activeClientId } = useTenant();
  
  // Debug logging for activeClientId
  console.log('🔍 LeadEnginePage: activeClientId from useTenant:', activeClientId);

  // Modal state
  const [showNewCampaignModal, setShowNewCampaignModal] = useState(false);
  const [deletingCampaign, setDeletingCampaign] = useState<string | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [campaignToDelete, setCampaignToDelete] = useState<{ id: string; name: string } | null>(null);
  
  // Accept & Start state
  const [acceptingCampaignId, setAcceptingCampaignId] = useState<string | null>(null);

  const handleNewCampaign = () => {
    setShowNewCampaignModal(true);
  };

  const handleCampaignSubmit = (campaignData: any) => {
    console.log('Creating new campaign with data:', campaignData);
    // Navigate to editor after campaign creation
    if (campaignData?.id) {
      window.location.href = `/lead-engine/campaign/${campaignData.id}`;
    }
  };

  const handleSearchChange = (search: string) => {
    setFilters({ search });
  };

  // Find draft campaigns that can be started
  const startableCampaigns = campaigns.filter(campaign => 
    canCampaignBeStarted({
      id: campaign.id,
      name: campaign.name,
      status: campaign.status,
      channel: campaign.channel || 'email',
      audience_filter: campaign.audience_filter || {},
      subject_a: campaign.subject_a || null,
      subject_b: campaign.subject_b || null,
      subject_c: campaign.subject_c || null,
      email_a: campaign.email_a || null,
      email_b: campaign.email_b || null,
      email_c: campaign.email_c || null,
      created_at: campaign.createdAt.toISOString()
    })
  );

  // Handle Accept & Start for first available draft campaign
  const handleAcceptAndStart = async (campaignId?: string) => {
    const targetCampaign = campaignId ? 
      campaigns.find(c => c.id === campaignId) : 
      startableCampaigns[0];
      
    if (!targetCampaign || !activeClientId) {
      showToast('Geen geschikte campagne gevonden', 'error');
      return;
    }

    setAcceptingCampaignId(targetCampaign.id);

    try {
      // Step 1: Get full campaign data
      const campaignData = await CampaignService.getCampaignForIntegration(targetCampaign.id, activeClientId);
      if (!campaignData) {
        showToast('Campagne data niet gevonden', 'error');
        return;
      }

      // Step 2: Send to n8n/Instantly
      const integrationResult = await acceptAndStartCampaign(campaignData, activeClientId);
      
      if (!integrationResult.success) {
        showToast(integrationResult.message, 'error');
        return;
      }

      // Step 3: Update status in database
      const activationResult = await CampaignService.activateCampaign(targetCampaign.id, activeClientId);
      
      if (!activationResult.success) {
        showToast(`Webhook succesvol, maar status update gefaald: ${activationResult.error}`, 'warning');
        return;
      }

      // Step 4: Trigger automatic lead assignment
      showToast('Campagne geactiveerd! Leads worden toegewezen...', 'success');
      
      // Trigger lead assignment in background
      LeadAssignmentService.triggerAutoAssignment()
        .then(assignmentResult => {
          if (assignmentResult.success && assignmentResult.totalAssigned > 0) {
            showToast(`${assignmentResult.totalAssigned} leads automatisch toegewezen!`, 'success');
          } else if (assignmentResult.success) {
            showToast('Campagne actief - geen nieuwe leads gevonden om toe te wijzen', 'warning');
          } else {
            showToast(`Lead toewijzing gefaald: ${assignmentResult.error}`, 'warning');
          }
          // Refresh after lead assignment
          refetch();
        })
        .catch(error => {
          console.error('Lead assignment error:', error);
          showToast('Lead toewijzing gefaald', 'warning');
        });

      // Step 5: Initial refresh
      await refetch();

    } catch (error: any) {
      console.error('Error in Accept & Start:', error);
      showToast(`Onverwachte fout: ${error.message}`, 'error');
    } finally {
      setAcceptingCampaignId(null);
    }
  };

  // Simple toast implementation
  const showToast = (message: string, type: 'success' | 'error' | 'warning' = 'success') => {
    const toast = document.createElement('div');
    toast.textContent = message;
    
    const bgColor = type === 'success' ? 'bg-green-600' : 
                   type === 'warning' ? 'bg-orange-600' : 'bg-red-600';
    
    toast.className = `fixed top-4 right-4 ${bgColor} text-white px-4 py-3 rounded-md shadow-lg z-50 text-sm font-medium max-w-md`;
    document.body.appendChild(toast);
    
    setTimeout(() => {
      if (document.body.contains(toast)) {
        document.body.removeChild(toast);
      }
    }, 4000);
  };

  const handleCampaignAction = async (campaignId: string, action: 'edit' | 'pause' | 'resume' | 'delete' | 'refresh') => {
    console.log(`Campaign action: ${action} for campaign ${campaignId}`);
    
    if (action === 'edit') {
      window.location.href = `/lead-engine/campaign/${campaignId}`;
      return;
    }

    if (action === 'refresh') {
      // Refresh campaigns data after Accept & Start success
      await refetch();
      return;
    }

    if (action === 'delete') {
      const campaign = campaigns.find(c => c.id === campaignId);
      if (!campaign) return;

      // Store campaign info and show confirmation modal
      setCampaignToDelete({ id: campaignId, name: campaign.name });
      setShowDeleteConfirm(true);
      return;
    }

    // TODO: Implement pause/resume actions
    if (action === 'pause') {
      try {
        if (!activeClientId) return;
        await CampaignService.pauseCampaign(campaignId, activeClientId);
        await refetch();
      } catch (error) {
        console.error('Error pausing campaign:', error);
        // Will be replaced with proper toast notification
      }
      return;
    }

    if (action === 'resume') {
      try {
        if (!activeClientId) return;
        await CampaignService.resumeCampaign(campaignId, activeClientId);
        await refetch();
      } catch (error) {
        console.error('Error resuming campaign:', error);
        // Will be replaced with proper toast notification
      }
      return;
    }
  };

  const handleConfirmDelete = async () => {
    if (!campaignToDelete || !activeClientId) return;
    
    setDeletingCampaign(campaignToDelete.id);
    setShowDeleteConfirm(false);
    
    try {
      await CampaignService.deleteCampaign(campaignToDelete.id, activeClientId);
      await refetch();
      setCampaignToDelete(null);
    } catch (error) {
      console.error('Error deleting campaign:', error);
      // Will be replaced with proper toast notification
    } finally {
      setDeletingCampaign(null);
    }
  };

  const renderTabContent = () => {
    switch (currentTab) {
      case 'campaigns':
        return (
          <div className="space-y-0">
            <KpiCards metrics={metrics} isLoading={isLoading} />
            
            {/* Campaign Management Section */}
            <div className="px-6 py-4 border-b border-border">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-lg font-semibold text-foreground">E-mail Campagnes</h2>
                  <p className="text-sm text-muted-foreground">
                    Beheer en volg je lopende outreach campagnes • {campaigns.length} {campaigns.length === 1 ? 'campagne' : 'campagnes'}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  {/* Status Filter Dropdown */}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button
                        className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium border border-border rounded-lg hover:bg-muted/50 transition-colors"
                      >
                        <Filter className="w-4 h-4" />
                        <span>Status</span>
                        {filters.status && filters.status.length > 0 && (
                          <span className="inline-flex items-center justify-center w-5 h-5 text-xs font-bold bg-primary text-primary-foreground rounded-full">
                            {filters.status.length}
                          </span>
                        )}
                        <ChevronDown className="w-3 h-3 ml-1" />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent 
                      align="end" 
                      className="w-56 p-1 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl shadow-xl"
                    >
                      {[
                        { value: 'concept', label: 'Concept', icon: '📝' },
                        { value: 'planned', label: 'Gepland', icon: '📅' },
                        { value: 'running', label: 'Actief', icon: '🚀' },
                        { value: 'paused', label: 'Gepauzeerd', icon: '⏸️' },
                        { value: 'completed', label: 'Voltooid', icon: '✅' },
                        { value: 'stopped', label: 'Gestopt', icon: '🛑' },
                      ].map((option) => {
                        const isSelected = filters.status?.includes(option.value as any) || false;
                        return (
                          <DropdownMenuItem
                            key={option.value}
                            onClick={() => {
                              const currentStatuses = filters.status || [];
                              const newStatuses = isSelected
                                ? currentStatuses.filter(s => s !== option.value)
                                : [...currentStatuses, option.value as any];
                              setFilters({ status: newStatuses.length > 0 ? newStatuses : undefined });
                            }}
                            className={`flex items-center gap-2.5 px-3 py-2 rounded-lg cursor-pointer transition-all mb-0.5 last:mb-0 ${
                              isSelected 
                                ? 'bg-primary/10 text-primary hover:bg-primary/20' 
                                : 'hover:bg-gray-100 dark:hover:bg-gray-800'
                            }`}
                          >
                            <span className="text-base">{option.icon}</span>
                            <span className="flex-1 font-medium">{option.label}</span>
                            {isSelected && (
                              <CheckCircle className="w-4 h-4 text-primary" />
                            )}
                          </DropdownMenuItem>
                        );
                      })}
                      {filters.status && filters.status.length > 0 && (
                        <>
                          <div className="my-1 border-t border-gray-200 dark:border-gray-700" />
                          <DropdownMenuItem
                            onClick={() => setFilters({ status: undefined })}
                            className="flex items-center gap-2.5 px-3 py-2 rounded-lg cursor-pointer transition-all text-sm text-muted-foreground hover:bg-gray-100 dark:hover:bg-gray-800"
                          >
                            <span className="flex-1">Wis filters</span>
                          </DropdownMenuItem>
                        </>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>

                  {/* Search Bar */}
                  <div className="relative">
                    <svg className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                    <input
                      type="text"
                      placeholder="Zoek campagnes..."
                      value={filters.search || ''}
                      onChange={(e) => handleSearchChange(e.target.value)}
                      className="pl-10 pr-4 py-2 w-64 text-sm border border-border rounded-md bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary"
                      autoComplete="off"
                    />
                  </div>
                  
                  
                  <button onClick={handleNewCampaign} className="flex items-center gap-2 px-4 py-2 text-sm font-medium bg-primary text-primary-foreground hover:bg-primary/90 rounded-md transition-colors">
                    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    Nieuwe Smart Campagne
                  </button>
                </div>
              </div>
            </div>
            
            <div className="px-6 py-6">
              {campaigns.length === 0 && !isLoading ? (
                <EmptyState onNewCampaign={handleNewCampaign} />
              ) : (
                <CampaignsTable
                  campaigns={campaigns}
                  isLoading={isLoading}
                  pagination={pagination}
                  onPageChange={setPage}
                  onCampaignAction={handleCampaignAction}
                  deletingCampaignId={deletingCampaign}
                />
              )}
            </div>
          </div>
        );
        
      case 'analytics':
        return (
          <div className="p-6">
            <div className="bg-background border border-border rounded-lg p-12 text-center">
              <h3 className="text-lg font-medium text-foreground mb-2">
                Analytics Dashboard
              </h3>
              <p className="text-muted-foreground">
                Performance rapporten en analytics worden hier weergegeven.
              </p>
            </div>
          </div>
        );
        
      case 'smart-assign':
        return (
          <div className="p-6">
            <div className="bg-background border border-border rounded-lg p-12 text-center">
              <h3 className="text-lg font-medium text-foreground mb-2">
                Smart Assign
              </h3>
              <p className="text-muted-foreground">
                Automatische lead toewijzing configuratie komt hier.
              </p>
            </div>
          </div>
        );
        
      case 'settings':
        return (
          <div className="p-6">
            <div className="bg-background border border-border rounded-lg p-12 text-center">
              <h3 className="text-lg font-medium text-foreground mb-2">
                Instellingen
              </h3>
              <p className="text-muted-foreground">
                Lead engine configuratie en instellingen.
              </p>
            </div>
          </div>
        );
        
      default:
        return null;
    }
  };

  return (
    <div className="h-full flex flex-col bg-background">
      <LeadEngineHeader
        onNewCampaign={handleNewCampaign}
        searchQuery={filters.search || ''}
        onSearchChange={handleSearchChange}
      />
      
      <LeadEngineTabs
        currentTab={currentTab}
        onTabChange={setCurrentTab}
      />
      
      <div className="flex-1 overflow-auto">
        {renderTabContent()}
      </div>

      {/* New Campaign Modal */}
      <NewCampaignModal
        open={showNewCampaignModal}
        onOpenChange={setShowNewCampaignModal}
        onSubmit={handleCampaignSubmit}
      />

      {/* Delete Confirmation Modal */}
      <Dialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              Campagne Verwijderen
            </DialogTitle>
            <DialogDescription className="pt-2">
              Weet je zeker dat je de campagne <span className="font-medium text-foreground">"{campaignToDelete?.name}"</span> wilt verwijderen?
              Deze actie kan niet ongedaan gemaakt worden.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => {
                setShowDeleteConfirm(false);
                setCampaignToDelete(null);
              }}
            >
              Annuleren
            </Button>
            <Button
              variant="destructive"
              onClick={handleConfirmDelete}
              disabled={deletingCampaign !== null}
            >
              {deletingCampaign ? 'Verwijderen...' : 'Verwijderen'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
