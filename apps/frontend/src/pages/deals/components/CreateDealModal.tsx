import { useState } from 'react';
import { X } from 'lucide-react';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle,
  Button,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@newbuildrs/ui';
import type { Deal, PipelineStage } from '../../../services/deals';

interface CreateDealModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (deal: Partial<Deal>) => void;
  stages: PipelineStage[];
  selectedStageId?: string;
  isLoading?: boolean;
}

export const CreateDealModal = ({
  isOpen,
  onClose,
  onSubmit,
  stages,
  selectedStageId,
  isLoading = false
}: CreateDealModalProps) => {
  const [formData, setFormData] = useState({
    title: '',
    value: '',
    probability: '',
    expectedCloseDate: '',
    stageId: selectedStageId || stages[0]?.id || '',
    nextStep: '',
    labels: [] as string[]
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim()) return;

    onSubmit({
      title: formData.title.trim(),
      value: formData.value || undefined,
      probability: formData.probability || undefined,
      expectedCloseDate: formData.expectedCloseDate || undefined,
      stageId: formData.stageId,
      nextStep: formData.nextStep || undefined,
      labels: formData.labels.length > 0 ? formData.labels : undefined
    });

    // Reset form
    setFormData({
      title: '',
      value: '',
      probability: '',
      expectedCloseDate: '',
      stageId: selectedStageId || stages[0]?.id || '',
      nextStep: '',
      labels: []
    });
  };

  const handleLabelsChange = (value: string) => {
    const labels = value.split(',').map(label => label.trim()).filter(Boolean);
    setFormData(prev => ({ ...prev, labels }));
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px] bg-background border-border">
        <DialogHeader>
          <DialogTitle className="text-foreground">Nieuwe Deal</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Title */}
          <div>
            <Label htmlFor="title" className="text-sm font-medium text-foreground">
              Titel *
            </Label>
            <Input
              id="title"
              value={formData.title}
              onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
              placeholder="Deal titel..."
              className="mt-1"
              required
            />
          </div>

          {/* Value and Probability */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="value" className="text-sm font-medium text-foreground">
                Waarde (€)
              </Label>
              <Input
                id="value"
                type="number"
                value={formData.value}
                onChange={(e) => setFormData(prev => ({ ...prev, value: e.target.value }))}
                placeholder="10000"
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="probability" className="text-sm font-medium text-foreground">
                Kans (%)
              </Label>
              <Input
                id="probability"
                type="number"
                min="0"
                max="100"
                value={formData.probability}
                onChange={(e) => setFormData(prev => ({ ...prev, probability: e.target.value }))}
                placeholder="50"
                className="mt-1"
              />
            </div>
          </div>

          {/* Stage and Expected Close Date */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="stage" className="text-sm font-medium text-foreground">
                Stage
              </Label>
              <Select 
                value={formData.stageId} 
                onValueChange={(value) => setFormData(prev => ({ ...prev, stageId: value }))}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Selecteer stage" />
                </SelectTrigger>
                <SelectContent>
                  {stages.map((stage) => (
                    <SelectItem key={stage.id} value={stage.id}>
                      {stage.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="expectedCloseDate" className="text-sm font-medium text-foreground">
                Verwachte sluitdatum
              </Label>
              <Input
                id="expectedCloseDate"
                type="date"
                value={formData.expectedCloseDate}
                onChange={(e) => setFormData(prev => ({ ...prev, expectedCloseDate: e.target.value }))}
                className="mt-1"
              />
            </div>
          </div>

          {/* Next Step */}
          <div>
            <Label htmlFor="nextStep" className="text-sm font-medium text-foreground">
              Volgende stap
            </Label>
            <Input
              id="nextStep"
              value={formData.nextStep}
              onChange={(e) => setFormData(prev => ({ ...prev, nextStep: e.target.value }))}
              placeholder="Beschrijf de volgende stap..."
              className="mt-1"
            />
          </div>

          {/* Labels */}
          <div>
            <Label htmlFor="labels" className="text-sm font-medium text-foreground">
              Labels
            </Label>
            <Input
              id="labels"
              value={formData.labels.join(', ')}
              onChange={(e) => handleLabelsChange(e.target.value)}
              placeholder="hot lead, enterprise, demo (gescheiden door komma's)"
              className="mt-1"
            />
            <p className="text-xs text-muted-foreground mt-1">
              Gescheiden door komma's
            </p>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isLoading}
            >
              Annuleren
            </Button>
            <Button
              type="submit"
              disabled={isLoading || !formData.title.trim()}
            >
              {isLoading ? 'Bezig...' : 'Deal Aanmaken'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};