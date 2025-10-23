import { useState } from 'react';
import { Plus, Settings, Trash2, Edit2 } from 'lucide-react';
import {
  Button,
  useToast,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Badge
} from '@newbuildrs/ui';
import { FullscreenPipelineWizard } from './FullscreenPipelineWizard';
import { FullscreenStageEditor } from './FullscreenStageEditor';
import type { Pipeline, PipelineStage } from '../../../services/deals';

interface PipelineManagementProps {
  pipelines: Pipeline[];
  selectedPipelineId: string;
  onPipelineChange: (pipelineId: string) => void;
  stages: PipelineStage[];
  createPipeline: (data: { clientId: string; name: string }) => void;
  updatePipeline: (data: { pipelineId: string; updates: { name?: string } }) => void;
  deletePipeline: (pipelineId: string) => void;
  clientId: string;
  onPipelineCreated: () => void;
  onStageUpdated: () => void;
}

export const PipelineManagement: React.FC<PipelineManagementProps> = ({
  pipelines,
  selectedPipelineId,
  onPipelineChange,
  stages,
  createPipeline,
  updatePipeline,
  deletePipeline,
  clientId,
  onPipelineCreated,
  onStageUpdated
}) => {
  const { toast } = useToast();
  
  const [isPipelineWizardOpen, setIsPipelineWizardOpen] = useState(false);
  const [isStageEditorOpen, setIsStageEditorOpen] = useState(false);
  const [selectedStage, setSelectedStage] = useState<PipelineStage | null>(null);

  const selectedPipeline = pipelines.find(p => p.id === selectedPipelineId);

  const handleEditStage = (stage: PipelineStage) => {
    setSelectedStage(stage);
    setIsStageEditorOpen(true);
  };

  const handleStageUpdated = () => {
    onStageUpdated();
    setIsStageEditorOpen(false);
    setSelectedStage(null);
  };

  const handlePipelineCreated = () => {
    onPipelineCreated();
    setIsPipelineWizardOpen(false);
  };

  const handleDeletePipeline = (pipelineId: string, pipelineName: string) => {
    const confirmed = window.confirm(
      `Weet je zeker dat je pipeline "${pipelineName}" wilt verwijderen? Dit kan niet ongedaan gemaakt worden.`
    );
    
    if (confirmed) {
      deletePipeline(pipelineId);
    }
  };

  return (
    <div className="space-y-6">
      {/* Quick Actions */}
      <div className="flex items-center gap-2">
        <Button
          onClick={() => setIsPipelineWizardOpen(true)}
          className="gap-2"
          size="sm"
        >
          <Plus className="h-4 w-4" />
          Nieuwe Pipeline
        </Button>
      </div>

      {/* Pipeline Overview */}
      {selectedPipeline && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-4 w-4" />
                {selectedPipeline.name}
              </CardTitle>
              <Button
                variant="destructive"
                size="sm"
                onClick={() => handleDeletePipeline(selectedPipeline.id, selectedPipeline.name)}
                className="gap-2"
              >
                <Trash2 className="h-4 w-4" />
                Verwijderen
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <h4 className="font-medium mb-3">Stages ({stages.length})</h4>
              <div className="space-y-2">
                {stages.map((stage, index) => (
                  <div
                    key={stage.id}
                    className="flex items-center justify-between p-3 border border-border rounded-lg hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-sm text-muted-foreground">#{index + 1}</span>
                      <div 
                        className="w-3 h-3 rounded-full" 
                        style={{ backgroundColor: stage.color }}
                      />
                      <span className="font-medium">{stage.name}</span>
                      <Badge variant="outline" className="text-xs">
                        Order: {stage.orderIndex}
                      </Badge>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleEditStage(stage)}
                      className="gap-2"
                    >
                      <Edit2 className="h-4 w-4" />
                      Bewerken
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* All Pipelines */}
      <Card>
        <CardHeader>
          <CardTitle>Alle Pipelines</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {pipelines.map((pipeline) => (
              <div
                key={pipeline.id}
                className={`flex items-center justify-between p-3 border rounded-lg cursor-pointer transition-colors ${
                  pipeline.id === selectedPipelineId
                    ? 'border-primary bg-primary/5'
                    : 'border-border hover:border-muted-foreground'
                }`}
                onClick={() => onPipelineChange(pipeline.id)}
              >
                <div>
                  <p className="font-medium">{pipeline.name}</p>
                  <p className="text-sm text-muted-foreground">
                    Aangemaakt: {new Date(pipeline.createdAt).toLocaleDateString('nl-NL')}
                  </p>
                </div>
                {pipeline.id === selectedPipelineId && (
                  <Badge>Actief</Badge>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Fullscreen Modals */}
      <FullscreenPipelineWizard
        isOpen={isPipelineWizardOpen}
        onClose={() => setIsPipelineWizardOpen(false)}
        onPipelineCreated={handlePipelineCreated}
        clientId={clientId}
      />

      <FullscreenStageEditor
        isOpen={isStageEditorOpen}
        onClose={() => {
          setIsStageEditorOpen(false);
          setSelectedStage(null);
        }}
        stage={selectedStage}
        onStageUpdated={handleStageUpdated}
      />
    </div>
  );
};