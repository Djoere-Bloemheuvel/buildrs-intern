import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, Button } from '@newbuildrs/ui';
import { Tags, Users, Filter, Target, Plus, Loader2, RefreshCw } from 'lucide-react';
import { GradientBorderButton } from '../../_shared/components/GradientBorderButton';
import { SegmentList } from '../components/SegmentList';
import { CreateSegmentModal } from '../components/CreateSegmentModal';
import { CampaignLinkDialog } from '../components/CampaignLinkDialog';
import { useSegments } from '../hooks/useSegments';
import { useTenant } from '../../../contexts/TenantContext';
import { campaignIntegration } from '../services/campaignIntegration';
import type { CreateSegmentDTO, Segment } from '../types/segments.types';

export function SegmentsPage() {
  const { activeClientId } = useTenant();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showCampaignDialog, setShowCampaignDialog] = useState(false);
  const [selectedSegment, setSelectedSegment] = useState<Segment | null>(null);
  const [editingSegment, setEditingSegment] = useState<Segment | null>(null);
  
  const {
    segments,
    stats,
    isLoading,
    isError,
    error,
    createSegment,
    updateSegment,
    deleteSegment,
    refreshLeadCount,
    manualRefreshAll,
    isAutoUpdating
  } = useSegments(activeClientId || '');

  const handleCreateSegment = async (data: CreateSegmentDTO) => {
    if (editingSegment) {
      // Update existing segment
      await updateSegment(editingSegment.id, {
        name: data.name,
        description: data.description,
        filters: data.filters
      });
    } else {
      // Create new segment
      await createSegment(data);
    }
    setShowCreateModal(false);
    setEditingSegment(null);
  };

  const handleEditSegment = (segment: Segment) => {
    setEditingSegment(segment);
    setShowCreateModal(true);
  };

  const handleDeleteSegment = async (id: string) => {
    if (window.confirm('Weet je zeker dat je dit segment wilt verwijderen?')) {
      await deleteSegment(id);
    }
  };

  const handleCreateCampaign = (segment: Segment) => {
    setSelectedSegment(segment);
    setShowCampaignDialog(true);
  };

  const handleCampaignCreated = async (segment: Segment) => {
    if (!activeClientId) return;
    
    try {
      // Create campaign and redirect to Lead Engine
      const url = await campaignIntegration.quickCreateCampaign(segment, 'email', activeClientId);
      if (url) {
        // Navigate to the campaign editor
        window.location.href = url;
      }
    } catch (error) {
      console.error('Error creating campaign:', error);
      // You could show a toast notification here
    }
  };

  const handleRefreshCount = async (id: string) => {
    await refreshLeadCount(id);
  };

  if (!activeClientId) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center space-y-2">
          <Loader2 className="h-8 w-8 animate-spin mx-auto text-muted-foreground" />
          <p className="text-muted-foreground">Workspace laden...</p>
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center space-y-2">
          <p className="text-destructive">Fout bij het laden van segmenten</p>
          <p className="text-sm text-muted-foreground">{error?.message}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <div className="flex items-center space-x-3">
            <h1 className="text-2xl font-semibold tracking-tight">Segmenten</h1>
            {isAutoUpdating && (
              <div className="flex items-center space-x-2 text-xs text-muted-foreground">
                <Loader2 className="h-3 w-3 animate-spin" />
                <span>Updating counts...</span>
              </div>
            )}
          </div>
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              Maak en beheer doelgroepsegmenten voor gerichte campagnes
            </p>
            <button
              onClick={manualRefreshAll}
              disabled={isAutoUpdating}
              className="text-xs text-muted-foreground hover:text-foreground disabled:opacity-50 flex items-center space-x-1"
              title="Handmatig alle aantallen vernieuwen"
            >
              <RefreshCw className={`h-3 w-3 ${isAutoUpdating ? 'animate-spin' : ''}`} />
              <span>Vernieuwen</span>
            </button>
          </div>
        </div>
        
        <GradientBorderButton 
          onClick={() => setShowCreateModal(true)}
          icon={Plus}
          iconPosition="left"
          size="md"
        >
          Nieuw segment
        </GradientBorderButton>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Actieve segmenten</CardTitle>
            <Tags className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {isLoading ? (
                <Loader2 className="h-6 w-6 animate-spin" />
              ) : (
                stats?.total_segments || 0
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              Segmenten gecreëerd
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Totale leads</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {isLoading ? (
                <Loader2 className="h-6 w-6 animate-spin" />
              ) : (
                (stats?.total_leads_in_segments || 0).toLocaleString('nl-NL')
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              In alle segmenten
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Gemiddeld per segment</CardTitle>
            <Filter className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {isLoading ? (
                <Loader2 className="h-6 w-6 animate-spin" />
              ) : (
                (stats?.avg_leads_per_segment || 0).toLocaleString('nl-NL')
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              Leads per segment
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Meest gebruikt</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold truncate">
              {isLoading ? (
                <Loader2 className="h-6 w-6 animate-spin" />
              ) : stats?.most_used_segment ? (
                <span className="text-sm">{stats.most_used_segment}</span>
              ) : (
                '-'
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              Populairste segment
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Segments List */}
      <Card>
        <CardHeader>
          <CardTitle>Doelgroepsegmenten</CardTitle>
        </CardHeader>
        <CardContent>
          <SegmentList
            segments={segments}
            isLoading={isLoading}
            onEdit={handleEditSegment}
            onDelete={handleDeleteSegment}
            onCreateCampaign={handleCreateCampaign}
            onRefreshCount={handleRefreshCount}
          />
        </CardContent>
      </Card>

      {/* Create/Edit Modal */}
      <CreateSegmentModal
        isOpen={showCreateModal}
        onClose={() => {
          setShowCreateModal(false);
          setEditingSegment(null);
        }}
        onSubmit={handleCreateSegment}
        clientId={activeClientId}
        editingSegment={editingSegment || undefined}
        isEditMode={!!editingSegment}
      />

      {/* Campaign Link Dialog */}
      {selectedSegment && (
        <CampaignLinkDialog
          isOpen={showCampaignDialog}
          onClose={() => {
            setShowCampaignDialog(false);
            setSelectedSegment(null);
          }}
          segment={selectedSegment}
          onCreateCampaign={handleCampaignCreated}
        />
      )}
    </div>
  );
}