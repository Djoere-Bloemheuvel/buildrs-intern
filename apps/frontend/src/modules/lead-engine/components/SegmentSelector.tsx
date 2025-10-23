import React, { useState, useMemo } from 'react';
import { Input, Button } from '@newbuildrs/ui';
import { Search, Users, Loader2, RefreshCw, Plus, Sparkles } from 'lucide-react';
import { SegmentPreviewCard } from './SegmentPreviewCard';
import { CreateSegmentModal } from '../../segments/components/CreateSegmentModal';
import { useCombinedSegmentCount } from '../hooks/useCombinedSegmentCount';
import { useTenant } from '../../../contexts/TenantContext';
import type { SegmentWithUsage } from '../../segments/types/segments.types';

interface SegmentSelectorProps {
  segments: SegmentWithUsage[];
  selectedSegments: SegmentWithUsage[];
  onSelectionChange: (segments: SegmentWithUsage[]) => void;
  isLoading?: boolean;
  onRefresh?: () => void;
  maxSegments?: number;
  onSegmentCreated?: (newSegment: SegmentWithUsage) => void;
}

export const SegmentSelector: React.FC<SegmentSelectorProps> = ({
  segments,
  selectedSegments,
  onSelectionChange,
  isLoading = false,
  onRefresh,
  maxSegments = 1,
  onSegmentCreated
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  
  const { activeClientId } = useTenant();

  // Combined lead count for selected segments
  const { 
    count: combinedLeadCount, 
    isLoading: isLoadingCount,
    refresh: refreshCount 
  } = useCombinedSegmentCount(selectedSegments);

  // Filter segments based on search term
  const filteredSegments = useMemo(() => {
    if (!searchTerm.trim()) return segments;
    
    const lowerSearch = searchTerm.toLowerCase();
    return segments.filter(segment => 
      segment.name.toLowerCase().includes(lowerSearch) ||
      segment.description?.toLowerCase().includes(lowerSearch)
    );
  }, [segments, searchTerm]);

  // Sort segments: selected first, then by lead count descending
  const sortedSegments = useMemo(() => {
    return [...filteredSegments].sort((a, b) => {
      const aSelected = selectedSegments.some(s => s.id === a.id);
      const bSelected = selectedSegments.some(s => s.id === b.id);
      
      // Selected segments first
      if (aSelected && !bSelected) return -1;
      if (!aSelected && bSelected) return 1;
      
      // Then by lead count descending
      return b.lead_count - a.lead_count;
    });
  }, [filteredSegments, selectedSegments]);

  const handleSelect = (segment: SegmentWithUsage) => {
    if (maxSegments === 1) {
      // Voor max 1 segment: vervang de huidige selectie
      onSelectionChange([segment]);
    } else {
      // Voor meerdere segmenten: voeg toe (legacy gedrag)
      const newSelection = [...selectedSegments, segment];
      onSelectionChange(newSelection);
    }
  };

  const handleDeselect = (segment: SegmentWithUsage) => {
    const newSelection = selectedSegments.filter(s => s.id !== segment.id);
    onSelectionChange(newSelection);
  };

  const handleSelectAll = () => {
    if (maxSegments === 1) {
      // Voor single segment: selecteer het eerste segment
      if (filteredSegments.length > 0) {
        onSelectionChange([filteredSegments[0]]);
      }
    } else {
      // Voor meerdere segmenten: selecteer alles
      onSelectionChange(filteredSegments);
    }
  };

  const handleDeselectAll = () => {
    onSelectionChange([]);
  };

  const isSelected = (segment: SegmentWithUsage) => {
    return selectedSegments.some(s => s.id === segment.id);
  };

  const selectedFilteredCount = filteredSegments.filter(segment => isSelected(segment)).length;
  const canSelectAll = maxSegments === 1 ? selectedSegments.length === 0 && filteredSegments.length > 0 : selectedFilteredCount < filteredSegments.length;
  const canDeselectAll = selectedSegments.length > 0;

  // Handle segment creation
  const handleSegmentCreated = (newSegment: any) => {
    setShowCreateModal(false);
    
    // Convert to SegmentWithUsage format if needed
    const segmentWithUsage: SegmentWithUsage = {
      id: newSegment.id,
      name: newSegment.name,
      description: newSegment.description,
      filters: newSegment.filters,
      client_id: newSegment.client_id,
      created_at: newSegment.created_at,
      updated_at: newSegment.updated_at,
      lead_count: 0, // Will be calculated
      usage_count: 0
    };
    
    // Auto-select the new segment if we have room
    if (maxSegments === 1) {
      onSelectionChange([segmentWithUsage]);
    } else if (selectedSegments.length < maxSegments) {
      onSelectionChange([...selectedSegments, segmentWithUsage]);
    }
    
    // Notify parent
    onSegmentCreated?.(segmentWithUsage);
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Clean Header - matching CreateSegmentModal style */}
      <div className="px-8 py-6 border-b border-border bg-card/50 flex-shrink-0">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold text-foreground mb-2">
              {maxSegments === 1 ? 'Selecteer segment' : 'Selecteer segmenten'}
            </h2>
            <p className="text-lg text-muted-foreground">
              {maxSegments === 1 
                ? 'Kies het segment dat je wilt targeten met deze campagne'
                : 'Combineer meerdere segmenten voor je doelgroep'
              }
            </p>
          </div>
          
          <div className="flex items-center gap-3">
            {onRefresh && (
              <Button
                variant="outline"
                size="sm"
                onClick={onRefresh}
                disabled={isLoading}
                className="gap-2"
              >
                <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
                Vernieuwen
              </Button>
            )}
            
            <Button
              onClick={() => setShowCreateModal(true)}
              className="gap-2 bg-blue-600 hover:bg-blue-700 text-white"
            >
              <Plus className="h-4 w-4" />
              Nieuw segment
            </Button>
          </div>
        </div>
      </div>

      {/* Main Content - scrollable like CreateSegmentModal */}
      <div className="flex-1 overflow-auto p-8">
        <div className="space-y-8">
          {/* Search & Controls */}
          <div className="space-y-6">
            {/* Search Bar */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Zoek segmenten op naam of beschrijving..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>

            {/* Selection Status & Controls */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="text-sm text-muted-foreground">
                  {maxSegments === 1 
                    ? selectedSegments.length === 0 
                      ? 'Geen segment geselecteerd'
                      : `${selectedSegments[0].name} geselecteerd`
                    : `${selectedSegments.length} van ${segments.length} geselecteerd`
                  }
                </span>
                
                {filteredSegments.length < segments.length && (
                  <span className="text-xs text-muted-foreground">
                    ({filteredSegments.length} gefilterd)
                  </span>
                )}
              </div>
              
              <div className="flex items-center gap-2">
                {canSelectAll && filteredSegments.length > 0 && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleSelectAll}
                    className="text-xs"
                  >
                    {maxSegments === 1 ? 'Eerste selecteren' : 'Alles selecteren'}
                  </Button>
                )}
                
                {canDeselectAll && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleDeselectAll}
                    className="text-xs"
                  >
                    Deselecteer alles
                  </Button>
                )}
              </div>
            </div>
          </div>

          {/* Lead Count Summary */}
          {selectedSegments.length > 0 && (
            <div className="bg-blue-100 dark:bg-blue-900 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center space-x-3">
                    <Users className="h-6 w-6 text-blue-600" />
                    <span className="text-3xl font-bold text-foreground">
                      {isLoadingCount ? (
                        <span className="flex items-center gap-2">
                          <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
                          <span className="text-lg font-semibold">Berekenen...</span>
                        </span>
                      ) : (
                        combinedLeadCount.toLocaleString('nl-NL')
                      )}
                    </span>
                    <span className="text-muted-foreground">
                      {maxSegments === 1 ? 'leads' : 'unieke leads'}
                    </span>
                  </div>
                  {!isLoadingCount && maxSegments > 1 && (
                    <div className="text-sm text-muted-foreground mt-1">
                      uit {selectedSegments.length} segment{selectedSegments.length > 1 ? 'en' : ''}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Segments Grid */}
          <div>
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <div className="flex items-center space-x-2 text-muted-foreground">
                  <Loader2 className="h-6 w-6 animate-spin" />
                  <span>Segmenten laden...</span>
                </div>
              </div>
            ) : filteredSegments.length === 0 ? (
              <div className="text-center py-12">
                <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-blue-100 dark:bg-blue-900 flex items-center justify-center">
                  <Users className="h-8 w-8 text-blue-600" />
                </div>
                <h3 className="text-xl font-semibold text-foreground mb-2">
                  {searchTerm ? 'Geen segmenten gevonden' : 'Geen segmenten beschikbaar'}
                </h3>
                <p className="text-muted-foreground mb-6">
                  {searchTerm 
                    ? 'Probeer een andere zoekterm of maak een nieuw segment aan.'
                    : 'Maak je eerste segment aan om te beginnen met gerichte campagnes.'
                  }
                </p>
                <div className="flex items-center justify-center gap-3">
                  {searchTerm && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSearchTerm('')}
                    >
                      Wis zoekopdracht
                    </Button>
                  )}
                  <Button
                    onClick={() => setShowCreateModal(true)}
                    className="bg-blue-600 hover:bg-blue-700 text-white"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Nieuw segment maken
                  </Button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {sortedSegments.map((segment) => (
                  <SegmentPreviewCard
                    key={segment.id}
                    segment={segment}
                    isSelected={isSelected(segment)}
                    onSelect={handleSelect}
                    onDeselect={handleDeselect}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Create Segment Modal */}
      <CreateSegmentModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSubmit={handleSegmentCreated}
        clientId={activeClientId || ''}
        isEditMode={false}
      />
    </div>
  );
};