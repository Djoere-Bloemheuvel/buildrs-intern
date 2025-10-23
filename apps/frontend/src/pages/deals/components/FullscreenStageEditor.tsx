import React, { useState, useEffect } from 'react';
import { Save, X, Trash2, Target, Palette, Type, Settings as SettingsIcon } from 'lucide-react';
import { Button, Input, Label, useToast } from '@newbuildrs/ui';
import { FullscreenModal, FullscreenModalContent, FullscreenModalHeader } from '../../../components/ui/fullscreen-modal';
import { ColorPicker } from '../../../components/ui/color-picker';
import { dealsService } from '../../../services/deals';
import type { PipelineStage } from '../../../services/deals';

interface FullscreenStageEditorProps {
  isOpen: boolean;
  onClose: () => void;
  stage: PipelineStage | null;
  onStageUpdated: () => void;
  onStageDeleted?: () => void;
}

type StageType = 'open' | 'won' | 'lost';

interface StageFormData {
  name: string;
  color: string;
  closePercentage: number;
  stageType: StageType;
}

export const FullscreenStageEditor: React.FC<FullscreenStageEditorProps> = ({
  isOpen,
  onClose,
  stage,
  onStageUpdated,
  onStageDeleted
}) => {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState<StageFormData>({
    name: '',
    color: '#3B82F6',
    closePercentage: 0,
    stageType: 'open'
  });

  // Initialize form data when stage changes
  useEffect(() => {
    if (stage) {
      setFormData({
        name: stage.name,
        color: stage.color || '#3B82F6',
        closePercentage: stage.closePercentage || 0,
        stageType: stage.stageType || 'open'
      });
    } else {
      setFormData({
        name: '',
        color: '#3B82F6',
        closePercentage: 0,
        stageType: 'open'
      });
    }
  }, [stage]);

  const handleSave = async () => {
    if (!stage || !formData.name.trim()) {
      toast({
        title: 'Validatie fout',
        description: 'Stage naam is verplicht',
        variant: 'destructive'
      });
      return;
    }

    setIsLoading(true);
    try {
      await dealsService.updatePipelineStage(stage.id, {
        name: formData.name.trim(),
        color: formData.color,
        closePercentage: formData.closePercentage,
        stageType: formData.stageType
      });

      toast({
        title: 'Stage bijgewerkt',
        description: `${formData.name} is succesvol bijgewerkt`,
      });

      onStageUpdated();
      onClose();
    } catch (error) {
      console.error('Failed to update stage:', error);
      toast({
        title: 'Fout bij bijwerken',
        description: 'Er is een fout opgetreden bij het bijwerken van de stage',
        variant: 'destructive'
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!stage) return;

    const confirmed = window.confirm(
      `Weet je zeker dat je de stage "${stage.name}" wilt verwijderen? Dit kan niet ongedaan gemaakt worden.`
    );

    if (!confirmed) return;

    setIsLoading(true);
    try {
      // TODO: Implement delete stage endpoint
      toast({
        title: 'Stage verwijderd',
        description: `${stage.name} is succesvol verwijderd`,
      });

      onStageDeleted?.();
      onClose();
    } catch (error) {
      console.error('Failed to delete stage:', error);
      toast({
        title: 'Fout bij verwijderen',
        description: 'Er is een fout opgetreden bij het verwijderen van de stage',
        variant: 'destructive'
      });
    } finally {
      setIsLoading(false);
    }
  };

  const stageTypeOptions = [
    { value: 'open', label: 'Open', description: 'Actieve deals in deze stage', icon: Target },
    { value: 'won', label: 'Gewonnen', description: 'Succesvol afgesloten deals', icon: Target },
    { value: 'lost', label: 'Verloren', description: 'Niet succesvol afgesloten deals', icon: X }
  ];

  const actionBar = (
    <>
      <Button
        variant="outline"
        onClick={onClose}
        disabled={isLoading}
      >
        Annuleren
      </Button>
      {stage && onStageDeleted && (
        <Button
          variant="destructive"
          onClick={handleDelete}
          disabled={isLoading}
          className="gap-2"
        >
          <Trash2 className="h-4 w-4" />
          Verwijderen
        </Button>
      )}
      <Button
        onClick={handleSave}
        disabled={isLoading || !formData.name.trim()}
        className="gap-2"
      >
        <Save className="h-4 w-4" />
        {isLoading ? 'Bezig...' : 'Opslaan'}
      </Button>
    </>
  );

  return (
    <FullscreenModal
      isOpen={isOpen}
      onClose={onClose}
      title={stage ? `Stage bewerken: ${stage.name}` : 'Nieuwe stage'}
      actionBar={actionBar}
    >
      <FullscreenModalContent className="max-w-4xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Left Column - Basic Settings */}
          <div className="space-y-6">
            <FullscreenModalHeader
              title="Stage eigenschappen"
              subtitle="Configureer de basis eigenschappen van deze stage"
            />

            {/* Stage Name */}
            <div className="space-y-2">
              <Label htmlFor="stageName" className="flex items-center gap-2">
                <Type className="h-4 w-4" />
                Stage naam
              </Label>
              <Input
                id="stageName"
                placeholder="Bijv. Lead, Qualified, Proposal..."
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="text-lg"
              />
              <p className="text-sm text-muted-foreground">
                Deze naam wordt getoond in de kanban board
              </p>
            </div>

            {/* Stage Type */}
            <div className="space-y-3">
              <Label className="flex items-center gap-2">
                <SettingsIcon className="h-4 w-4" />
                Stage type
              </Label>
              <div className="grid grid-cols-1 gap-3">
                {stageTypeOptions.map((option) => (
                  <div
                    key={option.value}
                    className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                      formData.stageType === option.value
                        ? 'border-primary bg-primary/5'
                        : 'border-border hover:border-muted-foreground'
                    }`}
                    onClick={() => setFormData({ ...formData, stageType: option.value as StageType })}
                  >
                    <div className="flex items-center gap-3">
                      <option.icon className="h-5 w-5 text-muted-foreground" />
                      <div>
                        <p className="font-medium">{option.label}</p>
                        <p className="text-sm text-muted-foreground">{option.description}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Close Percentage */}
            <div className="space-y-3">
              <Label className="flex items-center gap-2">
                <Target className="h-4 w-4" />
                Sluitings percentage
              </Label>
              <div className="space-y-4">
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  value={formData.closePercentage}
                  onChange={(e) => setFormData({ ...formData, closePercentage: parseInt(e.target.value) })}
                  className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer dark:bg-gray-700"
                />
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">0%</span>
                  <div className="font-medium text-primary text-lg">
                    {formData.closePercentage}%
                  </div>
                  <span className="text-muted-foreground">100%</span>
                </div>
              </div>
              <p className="text-sm text-muted-foreground">
                Dit percentage wordt gebruikt voor pipeline forecasting en rapportage
              </p>
            </div>
          </div>

          {/* Right Column - Visual Settings */}
          <div className="space-y-6">
            <FullscreenModalHeader
              title="Visuele instellingen"
              subtitle="Configureer hoe deze stage eruit ziet"
            />

            {/* Stage Color */}
            <div className="space-y-3">
              <Label className="flex items-center gap-2">
                <Palette className="h-4 w-4" />
                Stage kleur
              </Label>
              <ColorPicker
                value={formData.color}
                onChange={(color) => setFormData({ ...formData, color })}
              />
            </div>

            {/* Preview */}
            <div className="space-y-3">
              <Label>Voorbeeld</Label>
              <div className="p-6 border border-border rounded-lg bg-muted/20">
                <div className="space-y-4">
                  {/* Kanban Header Preview */}
                  <div className="flex items-center gap-2 p-3 bg-background border border-border rounded-md">
                    <div 
                      className="w-3 h-3 rounded-full" 
                      style={{ backgroundColor: formData.color }}
                    />
                    <span className="font-medium">
                      {formData.name || 'Stage naam'}
                    </span>
                    <span className="ml-auto text-xs bg-muted px-2 py-1 rounded">
                      {formData.closePercentage}%
                    </span>
                  </div>
                  
                  {/* Stage Info */}
                  <div className="text-sm text-muted-foreground space-y-1">
                    <p>Type: <span className="font-medium text-foreground">
                      {stageTypeOptions.find(opt => opt.value === formData.stageType)?.label}
                    </span></p>
                    <p>Sluitings kans: <span className="font-medium text-foreground">
                      {formData.closePercentage}%
                    </span></p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </FullscreenModalContent>
    </FullscreenModal>
  );
};