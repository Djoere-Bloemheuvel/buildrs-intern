import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { X, ArrowLeft, ArrowRight, Mail, Users, Target, CheckCircle, Loader2 } from 'lucide-react';
import { Button, Input, Label } from '@newbuildrs/ui';
import { SegmentSelector } from './SegmentSelector';
import { useSegments } from '../../segments/hooks/useSegments';
import { useEnterNavigation } from '../../../hooks/useEnterNavigation';
import { useTenant } from '../../../contexts/TenantContext';
import { supabase } from '../../../services/supabase';
import type { SegmentWithUsage } from '../../segments/types/segments.types';

export interface NewCampaignModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit?: (campaignData: any) => void;
}

export function NewCampaignModal({ open, onOpenChange, onSubmit }: NewCampaignModalProps) {
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  
  // Form state
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedSegments, setSelectedSegments] = useState<SegmentWithUsage[]>([]);
  
  const { activeClientId } = useTenant();
  
  // Load segments
  const {
    segments,
    isLoading: isLoadingSegments,
    refreshSegments
  } = useSegments(activeClientId || '');

  // Reset form when modal opens/closes
  useEffect(() => {
    if (open) {
      setCurrentStep(1);
      setName('');
      setDescription('');
      setSelectedSegments([]);
      setErrors({});
      setLoading(false);
    }
  }, [open]);

  const handleClose = useCallback(() => {
    if (!loading) {
      setCurrentStep(1);
      setName('');
      setDescription('');
      setSelectedSegments([]);
      setErrors({});
      onOpenChange(false);
    }
  }, [loading, onOpenChange]);

  // Step validation
  const canProceedStep1 = name.trim().length > 0;
  const canProceedStep2 = selectedSegments.length > 0;
  
  const canProceedCurrentStep = useMemo(() => {
    switch (currentStep) {
      case 1: return canProceedStep1;
      case 2: return canProceedStep2;
      case 3: return true; // Review step
      default: return false;
    }
  }, [currentStep, canProceedStep1, canProceedStep2]);

  const isFormValid = canProceedStep1 && canProceedStep2;

  // Navigation functions
  const nextStep = useCallback(() => {
    if (currentStep < 3 && canProceedCurrentStep) {
      setCurrentStep(prev => prev + 1);
    }
  }, [currentStep, canProceedCurrentStep]);

  const prevStep = useCallback(() => {
    if (currentStep > 1) {
      setCurrentStep(prev => prev - 1);
    }
  }, [currentStep]);

  // Submit campaign
  const handleSubmit = useCallback(async (e?: React.FormEvent) => {
    if (e) {
      e.preventDefault();
    }
    
    if (!isFormValid || !activeClientId) {
      setErrors({ submit: 'Vul alle verplichte velden in' });
      return;
    }

    setLoading(true);
    
    try {
      // Create combined audience filter from selected segments
      const combinedFilters = {
        include: {
          functionGroups: [] as string[],
          industries: [] as string[],
          subIndustries: [] as string[],
          countries: [] as string[],
          states: [] as string[],
          cities: [] as string[],
          seniorities: [] as string[],
          jobTitles: [] as string[],
          marketSegments: [] as string[],
          businessModels: [] as string[]
        },
        exclude: {
          functionGroups: [] as string[],
          industries: [] as string[],
          subIndustries: [] as string[],
          countries: [] as string[],
          states: [] as string[],
          cities: [] as string[],
          seniorities: [] as string[],
          jobTitles: [] as string[],
          marketSegments: [] as string[],
          businessModels: [] as string[]
        }
      };

      // Collect all include filters from segments (union)
      selectedSegments.forEach(segment => {
        const filters = segment.filters;
        
        // Add include filters
        if (filters.include?.functionGroups?.length) {
          combinedFilters.include.functionGroups.push(...filters.include.functionGroups);
        }
        if (filters.include?.industries?.length) {
          combinedFilters.include.industries.push(...filters.include.industries);
        }
        if (filters.include?.subIndustries?.length) {
          combinedFilters.include.subIndustries.push(...filters.include.subIndustries);
        }
        if (filters.include?.countries?.length) {
          combinedFilters.include.countries.push(...filters.include.countries);
        }
        if (filters.include?.states?.length) {
          combinedFilters.include.states.push(...filters.include.states);
        }
        if (filters.include?.cities?.length) {
          combinedFilters.include.cities.push(...filters.include.cities);
        }
        if (filters.include?.seniorities?.length) {
          combinedFilters.include.seniorities.push(...filters.include.seniorities);
        }
        if (filters.include?.jobTitles?.length) {
          combinedFilters.include.jobTitles.push(...filters.include.jobTitles);
        }
        if (filters.include?.marketSegments?.length) {
          combinedFilters.include.marketSegments.push(...filters.include.marketSegments);
        }
        if (filters.include?.businessModels?.length) {
          combinedFilters.include.businessModels.push(...filters.include.businessModels);
        }
      });

      // Remove duplicates from combined filters
      Object.keys(combinedFilters.include).forEach(key => {
        const filterKey = key as keyof typeof combinedFilters.include;
        combinedFilters.include[filterKey] = [...new Set(combinedFilters.include[filterKey])];
      });

      // Create campaign in database
      const { data, error } = await supabase
        .from('campaigns')
        .insert({
          client_id: activeClientId,
          name: name.trim(),
          description: description.trim() || null,
          channel: 'email',
          status: 'planned',
          priority: 0,
          segment_ids: selectedSegments.map(s => s.id),
          audience_filter: combinedFilters,
          subject_a: null,
          subject_b: null,
          subject_c: null,
          email_a: null,
          email_b: null,
          email_c: null,
        })
        .select()
        .single();

      if (error) throw error;

      // Show success notification
      const toast = document.createElement('div');
      toast.textContent = 'Campagne aangemaakt';
      toast.className = 'fixed top-4 right-4 bg-black text-white px-4 py-2 rounded-md shadow-lg z-50 text-sm font-medium';
      document.body.appendChild(toast);
      
      setTimeout(() => {
        if (document.body.contains(toast)) {
          document.body.removeChild(toast);
        }
      }, 2000);

      // Call onSubmit callback
      onSubmit?.(data);
      
      // Reset and close
      handleClose();
      
    } catch (error) {
      console.error('Failed to create campaign:', error);
      setErrors({ submit: 'Er is een fout opgetreden bij het aanmaken van de campagne' });
    } finally {
      setLoading(false);
    }
  }, [isFormValid, activeClientId, name, description, selectedSegments, onSubmit, handleClose]);

  // Enter key navigation
  useEnterNavigation({
    currentStep,
    totalSteps: 3,
    onNext: nextStep,
    onSubmit: handleSubmit,
    canProceed: canProceedCurrentStep,
    isLoading: loading,
    isOpen: open
  });

  // Step indicator component
  const StepIndicator = ({ step, label, completed, active }: { 
    step: number; 
    label: string; 
    completed: boolean; 
    active: boolean 
  }) => (
    <div className="flex items-center">
      <div className={`flex items-center justify-center w-8 h-8 rounded-full text-sm font-medium transition-all duration-200 ${
        completed ? 'bg-primary text-primary-foreground' : 
        active ? 'bg-primary/20 text-primary border-2 border-primary' : 
        'bg-muted text-muted-foreground'
      }`}>
        {completed ? <CheckCircle className="w-4 h-4" /> : step}
      </div>
      <span className={`ml-2 text-sm font-medium ${active ? 'text-foreground' : 'text-muted-foreground'}`}>
        {label}
      </span>
    </div>
  );

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-background/80 backdrop-blur-sm"
        onClick={handleClose}
      />
      
      {/* Modal Content */}
      <div className="relative w-full h-full bg-background shadow-2xl flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b bg-card/50">
          <div className="flex items-center space-x-3">
            <Mail className="h-6 w-6 text-primary" />
            <div>
              <h1 className="text-xl font-semibold text-foreground">Nieuwe campagne</h1>
              <p className="text-sm text-muted-foreground">
                Maak een nieuwe email campagne gebaseerd op segmenten
              </p>
            </div>
          </div>
          
          <Button
            variant="ghost"
            size="sm"
            onClick={handleClose}
            disabled={loading}
            className="h-8 w-8 p-0 hover:bg-destructive/10 hover:text-destructive"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Step Indicators */}
        <div className="flex items-center justify-center py-6 border-b bg-muted/30">
          <div className="flex items-center space-x-8">
            <StepIndicator step={1} label="Setup" completed={currentStep > 1} active={currentStep === 1} />
            <div className="w-12 h-px bg-border" />
            <StepIndicator step={2} label="Segmenten" completed={currentStep > 2} active={currentStep === 2} />
            <div className="w-12 h-px bg-border" />
            <StepIndicator step={3} label="Review" completed={false} active={currentStep === 3} />
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-auto">
          <div className="max-w-4xl mx-auto p-6">
            {/* Error Banner */}
            {errors.submit && (
              <div className="mb-6 p-4 bg-destructive/10 border border-destructive/20 rounded-lg">
                <p className="text-sm text-destructive">{errors.submit}</p>
              </div>
            )}

            {/* Step 1: Setup */}
            {currentStep === 1 && (
              <div className="space-y-6">
                <div className="text-center space-y-2">
                  <h2 className="text-2xl font-semibold text-foreground">Campagne details</h2>
                  <p className="text-muted-foreground">
                    Geef je campagne een naam en beschrijving
                  </p>
                </div>
                
                <div className="max-w-lg mx-auto space-y-6">
                  <div className="space-y-2">
                    <Label htmlFor="campaign-name" className="text-base font-medium">
                      Campagne naam *
                    </Label>
                    <Input
                      id="campaign-name"
                      placeholder="bijv. Tech Lead Generation Q1 2025"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        if (errors.name) {
                          setErrors(prev => {
                            const { name, ...rest } = prev;
                            return rest;
                          });
                        }
                      }}
                      disabled={loading}
                      className={`h-12 ${errors.name ? 'border-destructive focus-visible:ring-destructive' : ''}`}
                    />
                    {errors.name && (
                      <p className="text-sm text-destructive">{errors.name}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="campaign-description" className="text-base font-medium">
                      Beschrijving <span className="text-muted-foreground text-sm">(optioneel)</span>
                    </Label>
                    <textarea
                      id="campaign-description"
                      placeholder="Beschrijf het doel en de strategie van deze campagne..."
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      disabled={loading}
                      className="min-h-[100px] resize-none flex w-full rounded-md border border-border bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                      rows={4}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Step 2: Segment Selection */}
            {currentStep === 2 && (
              <div className="space-y-6">
                <SegmentSelector
                  segments={segments}
                  selectedSegments={selectedSegments}
                  onSelectionChange={setSelectedSegments}
                  isLoading={isLoadingSegments}
                  onRefresh={refreshSegments}
                  maxSegments={1}
                  onSegmentCreated={(newSegment) => {
                    // Refresh segments list to include the new segment
                    refreshSegments();
                  }}
                />
              </div>
            )}

            {/* Step 3: Review */}
            {currentStep === 3 && (
              <div className="space-y-6">
                <div className="text-center space-y-2">
                  <h2 className="text-2xl font-semibold text-foreground">Campagne review</h2>
                  <p className="text-muted-foreground">
                    Controleer je campagne instellingen voordat je deze aanmaakt
                  </p>
                </div>

                <div className="max-w-2xl mx-auto space-y-6">
                  {/* Campaign Details */}
                  <div className="bg-card rounded-lg p-6 border">
                    <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                      <Mail className="h-5 w-5 text-primary" />
                      Campagne details
                    </h3>
                    <div className="space-y-3">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Naam:</span>
                        <span className="font-medium">{name}</span>
                      </div>
                      {description && (
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Beschrijving:</span>
                          <span className="font-medium text-right max-w-xs">{description}</span>
                        </div>
                      )}
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Kanaal:</span>
                        <span className="font-medium">Email</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Status:</span>
                        <span className="font-medium">Gepland</span>
                      </div>
                    </div>
                  </div>

                  {/* Selected Segments */}
                  <div className="bg-card rounded-lg p-6 border">
                    <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                      <Target className="h-5 w-5 text-primary" />
                      Geselecteerde segmenten
                    </h3>
                    <div className="space-y-3">
                      {selectedSegments.map((segment) => (
                        <div key={segment.id} className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                          <div>
                            <div className="font-medium">{segment.name}</div>
                            {segment.description && (
                              <div className="text-sm text-muted-foreground">{segment.description}</div>
                            )}
                          </div>
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Users className="h-4 w-4" />
                            {segment.lead_count.toLocaleString('nl-NL')} leads
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="border-t bg-card/50 p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                onClick={handleClose}
                disabled={loading}
              >
                Annuleren
              </Button>
              
              {currentStep > 1 && (
                <Button
                  variant="outline"
                  onClick={prevStep}
                  disabled={loading}
                  className="gap-2"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Vorige
                </Button>
              )}
            </div>

            <div className="flex items-center gap-3">
              {currentStep < 3 ? (
                <Button
                  onClick={nextStep}
                  disabled={loading || !canProceedCurrentStep}
                  className="gap-2 min-w-[120px]"
                >
                  Volgende
                  <ArrowRight className="w-4 h-4" />
                </Button>
              ) : (
                <Button
                  onClick={handleSubmit}
                  disabled={loading || !isFormValid}
                  className="min-w-[140px] gap-2 bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 text-primary-foreground border border-primary/20"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Aanmaken...
                    </>
                  ) : (
                    <>
                      <Mail className="w-4 h-4" />
                      Campagne aanmaken
                    </>
                  )}
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}