import { ChevronLeft, ChevronRight, MoreHorizontal, Play, Pause, Square, Edit, Trash2, Send } from 'lucide-react';
import { Button } from '@newbuildrs/ui';
import { CampaignsTableProps, Campaign } from '../types';
import { useState } from 'react';
import { CampaignService } from '../services/campaignService';
import { useTenant } from '../../../contexts/TenantContext';

const getStatusBadge = (status: Campaign['status']) => {
  const statusConfig = {
    // Professional status mappings
    active: { 
      label: 'Live',
      icon: '●',
      bgColor: 'bg-emerald-50 dark:bg-emerald-950/20',
      textColor: 'text-emerald-700 dark:text-emerald-300',
      borderColor: 'border-emerald-200 dark:border-emerald-800/50'
    },
    paused: { 
      label: 'Gepauzeerd',
      icon: '○',
      bgColor: 'bg-amber-50 dark:bg-amber-950/20',
      textColor: 'text-amber-700 dark:text-amber-300',
      borderColor: 'border-amber-200 dark:border-amber-800/50'
    },
    planned: { 
      label: 'Concept',
      icon: '◐',
      bgColor: 'bg-slate-50 dark:bg-slate-950/20',
      textColor: 'text-slate-700 dark:text-slate-300',
      borderColor: 'border-slate-200 dark:border-slate-800/50'
    },
    completed: { 
      label: 'Voltooid',
      icon: '◉',
      bgColor: 'bg-violet-50 dark:bg-violet-950/20',
      textColor: 'text-violet-700 dark:text-violet-300',
      borderColor: 'border-violet-200 dark:border-violet-800/50'
    },
    draft: {
      label: 'Concept',
      icon: '◐',
      bgColor: 'bg-slate-50 dark:bg-slate-950/20',
      textColor: 'text-slate-700 dark:text-slate-300',
      borderColor: 'border-slate-200 dark:border-slate-800/50'
    },
    running: {
      label: 'Live', 
      icon: '●',
      bgColor: 'bg-emerald-50 dark:bg-emerald-950/20',
      textColor: 'text-emerald-700 dark:text-emerald-300',
      borderColor: 'border-emerald-200 dark:border-emerald-800/50'
    },
    stopped: {
      label: 'Gestopt',
      icon: '◌',
      bgColor: 'bg-red-50 dark:bg-red-950/20',
      textColor: 'text-red-700 dark:text-red-300',
      borderColor: 'border-red-200 dark:border-red-800/50'
    },
    // Legacy values for backwards compatibility
    actief: { 
      label: 'Live',
      icon: '●',
      bgColor: 'bg-emerald-50 dark:bg-emerald-950/20',
      textColor: 'text-emerald-700 dark:text-emerald-300',
      borderColor: 'border-emerald-200 dark:border-emerald-800/50'
    },
    gepauzeerd: { 
      label: 'Gepauzeerd',
      icon: '○',
      bgColor: 'bg-amber-50 dark:bg-amber-950/20',
      textColor: 'text-amber-700 dark:text-amber-300',
      borderColor: 'border-amber-200 dark:border-amber-800/50'
    },
    concept: { 
      label: 'Concept',
      icon: '◐',
      bgColor: 'bg-slate-50 dark:bg-slate-950/20',
      textColor: 'text-slate-700 dark:text-slate-300',
      borderColor: 'border-slate-200 dark:border-slate-800/50'
    },
    gestopt: { 
      label: 'Gestopt',
      icon: '◌',
      bgColor: 'bg-red-50 dark:bg-red-950/20',
      textColor: 'text-red-700 dark:text-red-300',
      borderColor: 'border-red-200 dark:border-red-800/50'
    },
    voltooid: { 
      label: 'Voltooid',
      icon: '◉',
      bgColor: 'bg-violet-50 dark:bg-violet-950/20',
      textColor: 'text-violet-700 dark:text-violet-300',
      borderColor: 'border-violet-200 dark:border-violet-800/50'
    }
  };

  const config = statusConfig[status as keyof typeof statusConfig];
  
  // Fallback if status is not found
  if (!config) {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-gray-50 dark:bg-gray-950/20 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-800/50">
        {status}
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold ${config.bgColor} ${config.textColor} border ${config.borderColor}`}>
      <span>{config.icon}</span>
      {config.label}
    </span>
  );
};

const ActionButton = ({ 
  icon: Icon, 
  label, 
  onClick, 
  variant = 'ghost' 
}: { 
  icon: any; 
  label: string; 
  onClick: () => void; 
  variant?: 'ghost' | 'destructive' 
}) => (
  <button
    onClick={onClick}
    className={`flex items-center gap-2 px-3 py-2 text-sm rounded-md transition-colors ${
      variant === 'destructive'
        ? 'text-red-600 hover:bg-red-50'
        : 'text-muted-foreground hover:bg-muted hover:text-foreground'
    }`}
  >
    <Icon className="h-4 w-4" />
    {label}
  </button>
);

export function CampaignsTable({ 
  campaigns, 
  isLoading = false, 
  pagination, 
  onPageChange, 
  onCampaignAction,
  deletingCampaignId
}: CampaignsTableProps & { deletingCampaignId?: string | null }) {
  const { activeClientId } = useTenant();
  const [acceptingCampaignId, setAcceptingCampaignId] = useState<string | null>(null);
  const startIndex = (pagination.page - 1) * pagination.pageSize + 1;
  const endIndex = Math.min(pagination.page * pagination.pageSize, pagination.total);

  // Enhanced toggle handler using the new service method
  const handleToggleCampaign = async (campaignId: string, currentStatus: string) => {
    if (!activeClientId) {
      showToast('Geen actieve client gevonden', 'error');
      return;
    }

    setAcceptingCampaignId(campaignId);

    try {
      // Use the new centralized toggle method
      const result = await CampaignService.toggleCampaignStatus(campaignId, activeClientId);
      
      if (!result.success) {
        showToast(result.message, 'error');
        return;
      }

      // Show success message
      showToast(result.message, 'success');
      
      // Trigger refresh to update the table
      if (onCampaignAction) {
        onCampaignAction(campaignId, 'refresh' as any);
      }

    } catch (error: any) {
      console.error('Error in toggle campaign:', error);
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

  return (
    <div className="space-y-4">
      {renderTableContent()}
    </div>
  );

  function renderTableContent() {
    if (isLoading) {
      return (
        <div className="bg-background border border-border rounded-lg p-6">
          <div className="space-y-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="animate-pulse flex items-center space-x-4 py-4">
                <div className="h-4 bg-muted rounded w-1/4"></div>
                <div className="h-4 bg-muted rounded w-1/8"></div>
                <div className="h-4 bg-muted rounded w-1/8"></div>
                <div className="h-4 bg-muted rounded w-1/8"></div>
                <div className="h-4 bg-muted rounded w-1/8"></div>
                <div className="h-4 bg-muted rounded w-1/8"></div>
                <div className="h-4 bg-muted rounded w-1/8"></div>
                <div className="h-4 bg-muted rounded w-1/8"></div>
                <div className="h-4 bg-muted rounded w-1/8"></div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    if (campaigns.length === 0) {
      return (
        <div className="bg-background border border-border rounded-lg p-12 text-center">
          <div className="text-muted-foreground mb-4">
            <svg className="h-16 w-16 mx-auto mb-4 text-muted-foreground/50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
            <p className="text-base font-medium">Geen campagnes gevonden</p>
          </div>
        </div>
      );
    }

  return (
    <div className="bg-background border border-border rounded-lg">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-background/95 border-b border-border">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Campagne
              </th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Status
              </th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Beschikbare Leads
              </th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Verstuurde E-mails
              </th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Reply Rate
              </th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Reacties
              </th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Conversies
              </th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Aangemaakt
              </th>
              <th className="px-6 py-3 text-center text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Actief
              </th>
              <th className="px-6 py-3 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Acties
              </th>
            </tr>
          </thead>
          <tbody className="bg-background divide-y divide-border">
            {campaigns.map((campaign) => {
              const isDeleting = deletingCampaignId === campaign.id;
              return (
              <tr 
                key={campaign.id} 
                className={`hover:bg-muted/50 cursor-pointer transition-colors ${
                  isDeleting ? 'opacity-50 pointer-events-none' : ''
                }`}
                onClick={() => !isDeleting && onCampaignAction(campaign.id, 'edit')}
              >
                <td className="px-6 py-4 whitespace-nowrap">
                  <div>
                    <div className="text-sm font-medium text-foreground">
                      {campaign.name}
                    </div>
                    {campaign.description && (
                      <div className="text-sm text-muted-foreground">
                        {campaign.description}
                      </div>
                    )}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  {getStatusBadge(campaign.status)}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-foreground">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-50 dark:bg-blue-950/20 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800/50">
                    {campaign.availableLeads || 0} leads
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-foreground">
                  {campaign.emailsSent.toLocaleString()}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-foreground">
                  {campaign.replyRate.toFixed(1)}%
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-foreground">
                  {campaign.replies}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-foreground">
                  {campaign.conversions}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-muted-foreground">
                  {campaign.createdAt.toLocaleDateString('nl-NL')}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-center" onClick={(e) => e.stopPropagation()}>
                  <div className="flex items-center justify-center">
                    <button
                      type="button"
                      className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 ${
                        campaign.status === 'active' || campaign.status === 'actief'
                          ? 'bg-green-600'
                          : 'bg-slate-200 dark:bg-slate-700'
                      }`}
                      onClick={() => handleToggleCampaign(campaign.id, campaign.status)}
                      disabled={acceptingCampaignId === campaign.id}
                      title={campaign.status === 'active' || campaign.status === 'actief' ? 'Klik om campagne te deactiveren' : 'Klik om campagne te activeren'}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                          campaign.status === 'active' || campaign.status === 'actief'
                            ? 'translate-x-4'
                            : 'translate-x-0.5'
                        }`}
                      >
                        {acceptingCampaignId === campaign.id && (
                          <div className="w-4 h-4 animate-spin border border-slate-300 border-t-transparent rounded-full" />
                        )}
                      </span>
                    </button>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                  <div className="relative group" onClick={(e) => e.stopPropagation()}>
                    <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                    <div className="absolute right-0 top-full mt-1 w-48 bg-background border border-border rounded-md shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50">
                      <div className="py-1">
                        <ActionButton
                          icon={Edit}
                          label="Bewerken"
                          onClick={() => onCampaignAction(campaign.id, 'edit')}
                        />
                        {(campaign.status === 'active' || campaign.status === 'actief') ? (
                          <ActionButton
                            icon={Pause}
                            label="Pauzeren"
                            onClick={() => onCampaignAction(campaign.id, 'pause')}
                          />
                        ) : (campaign.status === 'paused' || campaign.status === 'gepauzeerd') ? (
                          <ActionButton
                            icon={Play}
                            label="Hervatten"
                            onClick={() => onCampaignAction(campaign.id, 'resume')}
                          />
                        ) : null}
                        <ActionButton
                          icon={isDeleting ? () => (
                            <div className="w-4 h-4 animate-spin border-2 border-current border-t-transparent rounded-full" />
                          ) : Trash2}
                          label={isDeleting ? "Verwijderen..." : "Verwijderen"}
                          onClick={() => !isDeleting && onCampaignAction(campaign.id, 'delete')}
                          variant="destructive"
                        />
                      </div>
                    </div>
                  </div>
                </td>
              </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      
      {pagination.totalPages > 1 && (
        <div className="bg-background px-6 py-3 flex items-center justify-between border-t border-border">
          <div className="flex-1 flex justify-between sm:hidden">
            <button
              onClick={() => onPageChange(pagination.page - 1)}
              disabled={pagination.page === 1}
              className="relative inline-flex items-center px-4 py-2 border border-border text-sm font-medium rounded-md text-foreground bg-background hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Vorige
            </button>
            <button
              onClick={() => onPageChange(pagination.page + 1)}
              disabled={pagination.page === pagination.totalPages}
              className="ml-3 relative inline-flex items-center px-4 py-2 border border-border text-sm font-medium rounded-md text-foreground bg-background hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Volgende
            </button>
          </div>
          <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
            <div>
              <p className="text-sm text-muted-foreground">
                Toont <span className="font-medium text-foreground">{startIndex}</span>-<span className="font-medium text-foreground">{endIndex}</span> van{' '}
                <span className="font-medium text-foreground">{pagination.total.toLocaleString()}</span> campagnes
              </p>
            </div>
            <div>
              <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px">
                <button
                  onClick={() => onPageChange(pagination.page - 1)}
                  disabled={pagination.page === 1}
                  className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-border bg-background text-sm font-medium text-muted-foreground hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <span className="sr-only">Vorige</span>
                  <ChevronLeft className="h-5 w-5" />
                </button>
                
                {(() => {
                  const pages = [];
                  const maxVisible = 5;
                  let startPage = Math.max(1, pagination.page - 2);
                  let endPage = Math.min(pagination.totalPages, pagination.page + 2);
                  
                  if (endPage - startPage + 1 < maxVisible) {
                    if (startPage === 1) {
                      endPage = Math.min(pagination.totalPages, startPage + maxVisible - 1);
                    } else if (endPage === pagination.totalPages) {
                      startPage = Math.max(1, endPage - maxVisible + 1);
                    }
                  }
                  
                  for (let page = startPage; page <= endPage; page++) {
                    pages.push(
                      <button
                        key={page}
                        onClick={() => onPageChange(page)}
                        className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium ${
                          page === pagination.page
                            ? 'z-10 bg-primary text-primary-foreground border-primary'
                            : 'bg-background border-border text-muted-foreground hover:bg-muted'
                        }`}
                      >
                        {page}
                      </button>
                    );
                  }
                  
                  return pages;
                })()}
                
                <button
                  onClick={() => onPageChange(pagination.page + 1)}
                  disabled={pagination.page === pagination.totalPages}
                  className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-border bg-background text-sm font-medium text-muted-foreground hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <span className="sr-only">Volgende</span>
                  <ChevronRight className="h-5 w-5" />
                </button>
              </nav>
            </div>
          </div>
        </div>
      )}
    </div>
    );
  }
}