import { TrendingUp, Plus } from 'lucide-react';
import { Button } from '@newbuildrs/ui';

interface EmptyStateProps {
  type: 'no-pipelines' | 'no-pipeline-selected' | 'no-deals';
  onCreatePipeline?: () => void;
  onCreateDeal?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({ 
  type, 
  onCreatePipeline, 
  onCreateDeal 
}) => {
  if (type === 'no-pipelines') {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center max-w-md">
          <div className="mb-6">
            <div className="mx-auto w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mb-4">
              <TrendingUp className="h-10 w-10 text-primary" />
            </div>
          </div>
          <h3 className="text-xl font-semibold text-foreground mb-2">
            Welkom bij je Sales Pipeline
          </h3>
          <p className="text-muted-foreground mb-6 leading-relaxed">
            Je hebt nog geen sales pipelines aangemaakt. Maak je eerste pipeline aan om 
            je deals te organiseren en je verkoopproces te optimaliseren.
          </p>
          <div className="space-y-3">
            <Button onClick={onCreatePipeline} className="gap-2">
              <Plus className="h-4 w-4" />
              Maak je eerste Pipeline aan
            </Button>
            <div className="text-sm text-muted-foreground">
              Een pipeline wordt automatisch aangemaakt met 6 standaard stages
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (type === 'no-pipeline-selected') {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <TrendingUp className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-foreground mb-2">
            Geen pipeline geselecteerd
          </h3>
          <p className="text-muted-foreground">
            Selecteer een pipeline om je deals te bekijken
          </p>
        </div>
      </div>
    );
  }

  if (type === 'no-deals') {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center max-w-md">
          <div className="mb-6">
            <div className="mx-auto w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mb-4">
              <TrendingUp className="h-8 w-8 text-primary" />
            </div>
          </div>
          <h3 className="text-lg font-semibold text-foreground mb-2">
            Nog geen deals in deze pipeline
          </h3>
          <p className="text-muted-foreground mb-6">
            Voeg je eerste deal toe om je verkoopproces te starten. 
            Sleep deals tussen stages om je pipeline bij te houden.
          </p>
          <Button onClick={onCreateDeal} className="gap-2">
            <Plus className="h-4 w-4" />
            Voeg je eerste Deal toe
          </Button>
        </div>
      </div>
    );
  }

  return null;
};