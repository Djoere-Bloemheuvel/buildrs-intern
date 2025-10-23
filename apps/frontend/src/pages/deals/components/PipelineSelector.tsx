import { ChevronDown } from 'lucide-react';
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@newbuildrs/ui';
import type { Pipeline } from '../../../services/deals';

interface PipelineSelectorProps {
  pipelines: Pipeline[];
  selectedPipelineId?: string;
  onPipelineChange: (pipelineId: string) => void;
  isLoading?: boolean;
}

export const PipelineSelector = ({
  pipelines,
  selectedPipelineId,
  onPipelineChange,
  isLoading = false
}: PipelineSelectorProps) => {
  if (isLoading) {
    return (
      <div className="flex items-center gap-2">
        <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        <span className="text-sm text-muted-foreground">Pipelines laden...</span>
      </div>
    );
  }

  if (pipelines.length === 0) {
    return (
      <div className="text-sm text-muted-foreground">
        Geen pipelines gevonden
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <label className="text-sm font-medium text-foreground">
        Pipeline:
      </label>
      <Select 
        value={selectedPipelineId} 
        onValueChange={onPipelineChange}
      >
        <SelectTrigger className="w-[200px] bg-background border-border">
          <SelectValue placeholder="Selecteer pipeline" />
          <ChevronDown className="h-4 w-4 opacity-50" />
        </SelectTrigger>
        <SelectContent className="bg-background border-border">
          {pipelines.map((pipeline) => (
            <SelectItem 
              key={pipeline.id} 
              value={pipeline.id}
              className="text-foreground hover:bg-muted focus:bg-muted"
            >
              {pipeline.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
};