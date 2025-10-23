import React, { useState } from 'react';
import { Save, ArrowLeft, ArrowRight, Plus, Trash2, ChevronRight, Target, TrendingUp, UserCheck, DollarSign } from 'lucide-react';
import { Button, Input, Label, Badge, useToast } from '@newbuildrs/ui';
import { FullscreenModal, FullscreenModalContent } from '../../../components/ui/fullscreen-modal';
import { CompactColorPicker } from '../../../components/ui/color-picker';
import { dealsService } from '../../../services/deals';

interface FullscreenPipelineWizardProps {
  isOpen: boolean;
  onClose: () => void;
  onPipelineCreated: () => void;
  clientId: string;
}

interface StageTemplate {
  name: string;
  color: string;
  closePercentage: number;
  stageType: 'open' | 'won' | 'lost';
}

interface PipelineTemplate {
  id: string;
  name: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  stages: StageTemplate[];
}

const pipelineTemplates: PipelineTemplate[] = [
  {
    id: 'sales',
    name: 'Sales Pipeline',
    description: 'Standaard sales proces van lead tot klant',
    icon: TrendingUp,
    stages: [
      { name: 'Lead', color: '#3B82F6', closePercentage: 10, stageType: 'open' },
      { name: 'Qualified', color: '#8B5CF6', closePercentage: 25, stageType: 'open' },
      { name: 'Proposal', color: '#F59E0B', closePercentage: 50, stageType: 'open' },
      { name: 'Negotiation', color: '#EF4444', closePercentage: 75, stageType: 'open' },
      { name: 'Won', color: '#10B981', closePercentage: 100, stageType: 'won' },
      { name: 'Lost', color: '#6B7280', closePercentage: 0, stageType: 'lost' }
    ]
  },
  {
    id: 'b2b',
    name: 'B2B Enterprise',
    description: 'Complexe B2B verkoop met lange cyclus',
    icon: Target,
    stages: [
      { name: 'Prospect', color: '#3B82F6', closePercentage: 5, stageType: 'open' },
      { name: 'Discovery', color: '#8B5CF6', closePercentage: 15, stageType: 'open' },
      { name: 'Demo', color: '#14B8A6', closePercentage: 30, stageType: 'open' },
      { name: 'Proof of Concept', color: '#F59E0B', closePercentage: 50, stageType: 'open' },
      { name: 'Proposal', color: '#EF4444', closePercentage: 70, stageType: 'open' },
      { name: 'Contract', color: '#EC4899', closePercentage: 85, stageType: 'open' },
      { name: 'Closed Won', color: '#10B981', closePercentage: 100, stageType: 'won' },
      { name: 'Closed Lost', color: '#6B7280', closePercentage: 0, stageType: 'lost' }
    ]
  },
  {
    id: 'subscription',
    name: 'Subscription Sales',
    description: 'SaaS en subscription gebaseerde verkoop',
    icon: UserCheck,
    stages: [
      { name: 'Trial', color: '#3B82F6', closePercentage: 20, stageType: 'open' },
      { name: 'Onboarding', color: '#8B5CF6', closePercentage: 40, stageType: 'open' },
      { name: 'Active Usage', color: '#14B8A6', closePercentage: 60, stageType: 'open' },
      { name: 'Expansion Ready', color: '#F59E0B', closePercentage: 80, stageType: 'open' },
      { name: 'Subscribed', color: '#10B981', closePercentage: 100, stageType: 'won' },
      { name: 'Churned', color: '#6B7280', closePercentage: 0, stageType: 'lost' }
    ]
  },
  {
    id: 'custom',
    name: 'Custom Pipeline',
    description: 'Start met een lege pipeline en bouw je eigen stages',
    icon: DollarSign,
    stages: [
      { name: 'New Stage', color: '#3B82F6', closePercentage: 50, stageType: 'open' }
    ]
  }
];

export const FullscreenPipelineWizard: React.FC<FullscreenPipelineWizardProps> = ({
  isOpen,
  onClose,
  onPipelineCreated,
  clientId
}) => {
  const { toast } = useToast();
  const [currentStep, setCurrentStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  
  const [pipelineName, setPipelineName] = useState('');
  const [selectedTemplate, setSelectedTemplate] = useState<PipelineTemplate | null>(null);
  const [stages, setStages] = useState<StageTemplate[]>([]);

  const totalSteps = 3;

  const handleTemplateSelect = (template: PipelineTemplate) => {
    setSelectedTemplate(template);
    setStages([...template.stages]);
  };

  const handleAddStage = () => {
    const newStage: StageTemplate = {
      name: 'New Stage',
      color: '#3B82F6',
      closePercentage: 50,
      stageType: 'open'
    };
    setStages([...stages, newStage]);
  };

  const handleRemoveStage = (index: number) => {
    if (stages.length > 1) {
      setStages(stages.filter((_, i) => i !== index));
    }
  };

  const handleStageUpdate = (index: number, updates: Partial<StageTemplate>) => {
    setStages(stages.map((stage, i) => 
      i === index ? { ...stage, ...updates } : stage
    ));
  };

  const handleCreatePipeline = async () => {
    if (!pipelineName.trim() || stages.length === 0) {
      toast({
        title: 'Validatie fout',
        description: 'Pipeline naam en minimaal één stage zijn verplicht',
        variant: 'destructive'
      });
      return;
    }

    setIsLoading(true);
    try {
      // Create pipeline
      const pipeline = await dealsService.createPipeline({
        clientId,
        name: pipelineName.trim()
      });

      toast({
        title: 'Pipeline aangemaakt',
        description: `${pipelineName} is succesvol aangemaakt met ${stages.length} stages`,
      });

      onPipelineCreated();
      onClose();
      
      // Reset form
      setPipelineName('');
      setSelectedTemplate(null);
      setStages([]);
      setCurrentStep(1);
    } catch (error) {
      console.error('Failed to create pipeline:', error);
      toast({
        title: 'Fout bij aanmaken',
        description: 'Er is een fout opgetreden bij het aanmaken van de pipeline',
        variant: 'destructive'
      });
    } finally {
      setIsLoading(false);
    }
  };

  const canGoNext = () => {
    switch (currentStep) {
      case 1: return pipelineName.trim().length > 0;
      case 2: return selectedTemplate !== null;
      case 3: return stages.length > 0;
      default: return false;
    }
  };

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="max-w-2xl mx-auto space-y-6">
            <div className="text-center space-y-4">
              <h2 className="text-3xl font-bold text-foreground">Nieuwe Pipeline</h2>
              <p className="text-lg text-muted-foreground">
                Geef je pipeline een naam die je verkoop proces beschrijft
              </p>
            </div>

            <div className="space-y-3">
              <Label htmlFor="pipelineName" className="text-lg">Pipeline naam</Label>
              <Input
                id="pipelineName"
                placeholder="Bijv. Sales Pipeline, Lead Process, Customer Journey..."
                value={pipelineName}
                onChange={(e) => setPipelineName(e.target.value)}
                className="text-lg h-12"
                autoFocus
              />
              <p className="text-sm text-muted-foreground">
                Kies een naam die duidelijk maakt waar deze pipeline voor gebruikt wordt
              </p>
            </div>
          </div>
        );

      case 2:
        return (
          <div className="max-w-6xl mx-auto space-y-6">
            <div className="text-center space-y-4">
              <h2 className="text-3xl font-bold text-foreground">Kies een template</h2>
              <p className="text-lg text-muted-foreground">
                Start met een bewezen template of bouw je eigen pipeline vanaf nul
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {pipelineTemplates.map((template) => (
                <div
                  key={template.id}
                  className={`p-6 border rounded-xl cursor-pointer transition-all hover:shadow-lg ${
                    selectedTemplate?.id === template.id
                      ? 'border-primary bg-primary/5 shadow-lg'
                      : 'border-border hover:border-muted-foreground'
                  }`}
                  onClick={() => handleTemplateSelect(template)}
                >
                  <div className="space-y-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-primary/10 rounded-lg">
                        <template.icon className="h-6 w-6 text-primary" />
                      </div>
                      <div>
                        <h3 className="text-xl font-semibold text-foreground">{template.name}</h3>
                        <p className="text-muted-foreground">{template.description}</p>
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <p className="text-sm font-medium text-foreground">Stages:</p>
                      <div className="flex flex-wrap gap-2">
                        {template.stages.map((stage, index) => (
                          <div key={index} className="flex items-center gap-1">
                            <div 
                              className="w-3 h-3 rounded-full" 
                              style={{ backgroundColor: stage.color }}
                            />
                            <span className="text-sm text-muted-foreground">{stage.name}</span>
                            {index < template.stages.length - 1 && (
                              <ChevronRight className="h-3 w-3 text-muted-foreground" />
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );

      case 3:
        return (
          <div className="max-w-4xl mx-auto space-y-6">
            <div className="text-center space-y-4">
              <h2 className="text-3xl font-bold text-foreground">Configureer je stages</h2>
              <p className="text-lg text-muted-foreground">
                Pas de stages aan naar jouw specifieke verkoop proces
              </p>
            </div>

            <div className="space-y-4">
              {stages.map((stage, index) => (
                <div key={index} className="p-4 border border-border rounded-lg space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="text-sm text-muted-foreground">#{index + 1}</span>
                      <CompactColorPicker
                        value={stage.color}
                        onChange={(color) => handleStageUpdate(index, { color })}
                      />
                      <Input
                        value={stage.name}
                        onChange={(e) => handleStageUpdate(index, { name: e.target.value })}
                        className="font-medium"
                        placeholder="Stage naam"
                      />
                      <Badge variant="outline">
                        {stage.closePercentage}%
                      </Badge>
                    </div>
                    
                    {stages.length > 1 && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRemoveStage(index)}
                        className="text-destructive hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </div>
              ))}

              <Button
                variant="outline"
                onClick={handleAddStage}
                className="w-full gap-2"
              >
                <Plus className="h-4 w-4" />
                Stage toevoegen
              </Button>
            </div>

            {/* Pipeline Preview */}
            <div className="p-6 bg-muted/20 rounded-lg">
              <h3 className="font-semibold mb-3">Pipeline preview</h3>
              <div className="flex items-center gap-2 overflow-x-auto pb-2">
                {stages.map((stage, index) => (
                  <div key={index} className="flex items-center gap-2 flex-shrink-0">
                    <div className="flex items-center gap-2 px-3 py-2 bg-background border border-border rounded-md">
                      <div 
                        className="w-3 h-3 rounded-full" 
                        style={{ backgroundColor: stage.color }}
                      />
                      <span className="text-sm font-medium">{stage.name}</span>
                      <span className="text-xs text-muted-foreground">{stage.closePercentage}%</span>
                    </div>
                    {index < stages.length - 1 && (
                      <ChevronRight className="h-4 w-4 text-muted-foreground" />
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  const actionBar = (
    <>
      <Button
        variant="outline"
        onClick={onClose}
        disabled={isLoading}
      >
        Annuleren
      </Button>
      
      {currentStep > 1 && (
        <Button
          variant="outline"
          onClick={() => setCurrentStep(currentStep - 1)}
          disabled={isLoading}
          className="gap-2"
        >
          <ArrowLeft className="h-4 w-4" />
          Vorige
        </Button>
      )}
      
      {currentStep < totalSteps ? (
        <Button
          onClick={() => setCurrentStep(currentStep + 1)}
          disabled={!canGoNext() || isLoading}
          className="gap-2"
        >
          Volgende
          <ArrowRight className="h-4 w-4" />
        </Button>
      ) : (
        <Button
          onClick={handleCreatePipeline}
          disabled={!canGoNext() || isLoading}
          className="gap-2"
        >
          <Save className="h-4 w-4" />
          {isLoading ? 'Bezig...' : 'Pipeline aanmaken'}
        </Button>
      )}
    </>
  );

  return (
    <FullscreenModal
      isOpen={isOpen}
      onClose={onClose}
      actionBar={actionBar}
    >
      <FullscreenModalContent>
        {/* Progress Indicator */}
        <div className="mb-8">
          <div className="flex items-center justify-center gap-4">
            {[1, 2, 3].map((step) => (
              <div key={step} className="flex items-center gap-2">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                  step === currentStep 
                    ? 'bg-primary text-primary-foreground' 
                    : step < currentStep 
                      ? 'bg-green-500 text-white' 
                      : 'bg-muted text-muted-foreground'
                }`}>
                  {step}
                </div>
                <span className={`text-sm ${
                  step === currentStep ? 'text-foreground font-medium' : 'text-muted-foreground'
                }`}>
                  {step === 1 ? 'Naam' : step === 2 ? 'Template' : 'Stages'}
                </span>
                {step < 3 && (
                  <ChevronRight className="h-4 w-4 text-muted-foreground ml-2" />
                )}
              </div>
            ))}
          </div>
        </div>

        {renderStep()}
      </FullscreenModalContent>
    </FullscreenModal>
  );
};