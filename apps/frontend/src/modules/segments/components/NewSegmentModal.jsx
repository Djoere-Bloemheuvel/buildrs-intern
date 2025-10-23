import React, { useState } from 'react';
import { Button, Input, Label, Card, CardHeader, CardTitle, CardContent } from '@newbuildrs/ui';
import { Loader2, X, ArrowLeft, ArrowRight, Users } from 'lucide-react';
import { createEmptyFilters } from '../types/filters.jsx';
import { FilterBuilder } from './FilterBuilder.jsx';
import { segmentsApi } from '../services/segmentsApi.jsx';

// NEW SIMPLE SEGMENT MODAL
// Uses FilterBuilder with direct array manipulation
export const NewSegmentModal = ({ isOpen, onClose, onSubmit, clientId }) => {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    name: '',
    description: ''
  });
  const [filters, setFilters] = useState(createEmptyFilters());
  const [leadCount, setLeadCount] = useState(0);
  const [isLoadingCount, setIsLoadingCount] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Reset form when modal opens/closes
  React.useEffect(() => {
    if (isOpen) {
      setStep(1);
      setFormData({ name: '', description: '' });
      setFilters(createEmptyFilters());
      setLeadCount(0);
    }
  }, [isOpen]);

  const handleNext = () => {
    if (step < 3) {
      setStep(step + 1);
    }
  };

  const handleBack = () => {
    if (step > 1) {
      setStep(step - 1);
    }
  };

  const handleSave = async () => {
    if (!formData.name.trim()) {
      alert('Segment naam is verplicht');
      return;
    }

    setIsSaving(true);
    try {
      const segmentData = {
        name: formData.name.trim(),
        description: formData.description.trim(),
        filters: filters, // Save new filter format
        client_id: clientId
      };

      const segment = await segmentsApi.createSegment(segmentData);
      onSubmit?.(segment);
      onClose();
    } catch (error) {
      console.error('Error saving segment:', error);
      alert('Fout bij opslaan segment');
    } finally {
      setIsSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-900 rounded-lg shadow-xl max-w-7xl w-full mx-4 max-h-[95vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b">
          <div className="flex items-center gap-4">
            <h2 className="text-xl font-semibold">Nieuw Segment</h2>
            <div className="flex items-center gap-2">
              {[1, 2, 3].map(num => (
                <div
                  key={num}
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                    num === step 
                      ? 'bg-blue-600 text-white' 
                      : num < step 
                        ? 'bg-green-600 text-white'
                        : 'bg-gray-200 text-gray-600'
                  }`}
                >
                  {num}
                </div>
              ))}
            </div>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[calc(95vh-200px)]">
          {/* Step 1: Basic Info */}
          {step === 1 && (
            <div className="max-w-2xl space-y-6">
              <div>
                <h3 className="text-lg font-medium mb-2">Segment Informatie</h3>
                <p className="text-muted-foreground mb-6">Geef je segment een naam en beschrijving</p>
              </div>
              
              <div className="space-y-4">
                <div>
                  <Label htmlFor="name">Segment naam *</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="Bijv. 'Tech bedrijven Nederland'"
                    className="mt-1"
                  />
                </div>
                
                <div>
                  <Label htmlFor="description">Beschrijving</Label>
                  <textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="Optionele beschrijving van dit segment..."
                    rows={3}
                    className="mt-1 w-full border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 rounded-md"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Step 2: Filters */}
          {step === 2 && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-medium">Filters Instellen</h3>
                  <p className="text-muted-foreground">Selecteer wie je wilt includeren of excluderen</p>
                </div>
                
                {/* Lead Count Display */}
                <Card className="p-4">
                  <div className="text-center">
                    <div className="text-sm text-muted-foreground mb-1">Email-ready leads</div>
                    {isLoadingCount ? (
                      <div className="flex items-center justify-center">
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                        <span>Berekenen...</span>
                      </div>
                    ) : (
                      <div className="text-2xl font-bold text-foreground">
                        {leadCount.toLocaleString('nl-NL')}
                      </div>
                    )}
                  </div>
                </Card>
              </div>

              <FilterBuilder
                filters={filters}
                onFiltersChange={setFilters}
                onLeadCountChange={setLeadCount}
                isLoading={isLoadingCount}
              />
            </div>
          )}

          {/* Step 3: Preview */}
          {step === 3 && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-medium">Segment Overzicht</h3>
                <p className="text-muted-foreground">Controleer je segment voordat je het opslaat</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Segment Info */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Segment Informatie</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <div>
                      <span className="text-sm font-medium">Naam:</span>
                      <span className="ml-2 text-sm">{formData.name}</span>
                    </div>
                    {formData.description && (
                      <div>
                        <span className="text-sm font-medium">Beschrijving:</span>
                        <span className="ml-2 text-sm">{formData.description}</span>
                      </div>
                    )}
                    <div className="flex items-center gap-2 pt-2">
                      <Users className="h-4 w-4 text-blue-600" />
                      <span className="text-sm font-medium">
                        {leadCount.toLocaleString('nl-NL')} leads
                      </span>
                    </div>
                  </CardContent>
                </Card>

                {/* Active Filters */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Actieve Filters</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2 text-sm">
                      {/* Include filters */}
                      {Object.entries(filters.include).map(([category, values]) => 
                        values.length > 0 && (
                          <div key={`include-${category}`} className="text-green-700 dark:text-green-300">
                            ✓ Include {values.length} {category}
                          </div>
                        )
                      )}
                      
                      {/* Exclude filters */}
                      {Object.entries(filters.exclude).map(([category, values]) => 
                        values.length > 0 && (
                          <div key={`exclude-${category}`} className="text-red-700 dark:text-red-300">
                            ✗ Exclude {values.length} {category}
                          </div>
                        )
                      )}
                      
                      {/* No filters */}
                      {Object.values(filters.include).every(arr => arr.length === 0) &&
                       Object.values(filters.exclude).every(arr => arr.length === 0) && (
                        <div className="text-muted-foreground">Geen filters actief</div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-6 border-t">
          <div>
            {step > 1 && (
              <Button variant="outline" onClick={handleBack}>
                <ArrowLeft className="h-4 w-4 mr-2" />
                Terug
              </Button>
            )}
          </div>
          
          <div className="flex gap-2">
            {step < 3 ? (
              <Button 
                onClick={handleNext}
                disabled={step === 1 && !formData.name.trim()}
              >
                Volgende
                <ArrowRight className="h-4 w-4 ml-2" />
              </Button>
            ) : (
              <Button onClick={handleSave} disabled={isSaving}>
                {isSaving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    Opslaan...
                  </>
                ) : (
                  'Segment Opslaan'
                )}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};