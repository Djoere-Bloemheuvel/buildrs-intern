import { Database, Filter } from 'lucide-react';
import { Button } from '@newbuildrs/ui';

interface EmptyStateProps {
  onResetFilters: () => void;
  hasFilters: boolean;
  totalContacts?: number;
}

export function EmptyState({ onResetFilters, hasFilters, totalContacts }: EmptyStateProps) {
  return (
    <div className="bg-card rounded-lg border border-border">
      <div className="p-12 text-center">
        <div className="flex justify-center mb-4">
          {hasFilters ? (
            <Filter className="h-12 w-12 text-muted-foreground/50" />
          ) : (
            <Database className="h-12 w-12 text-muted-foreground/50" />
          )}
        </div>
        
        <h3 className="text-lg font-medium text-foreground mb-2">
          {hasFilters ? 'Geen resultaten gevonden' : 'Lead Database is leeg'}
        </h3>
        
        <p className="text-muted-foreground mb-6 max-w-sm mx-auto">
          {hasFilters 
            ? totalContacts && totalContacts > 0
              ? `0 van ${totalContacts.toLocaleString()} contacten voldoen aan de huidige filters. Probeer de filters aan te passen om meer resultaten te vinden.`
              : 'Probeer de filters aan te passen om meer resultaten te vinden.'
            : 'Er zijn nog geen contacten in de database. Begin met het importeren van leads of het toevoegen van contacten.'
          }
        </p>
        
        {hasFilters && (
          <Button onClick={onResetFilters} variant="outline">
            <Filter className="h-4 w-4 mr-2" />
            Filters resetten
          </Button>
        )}
      </div>
    </div>
  );
}