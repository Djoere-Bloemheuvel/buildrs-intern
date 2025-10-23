import { Button } from '@newbuildrs/ui';
import { X } from 'lucide-react';
import { DatabaseFilters } from '../types';

interface FilterChipsProps {
  filters: DatabaseFilters;
  onRemoveFilter: (key: keyof DatabaseFilters, value?: string) => void;
  onClearAll: () => void;
}

export function FilterChips({ filters, onRemoveFilter, onClearAll }: FilterChipsProps) {
  const chips: { key: keyof DatabaseFilters; value: string; label: string }[] = [];

  // Add function group chips
  filters.functionGroup?.forEach((group) => {
    chips.push({ key: 'functionGroup', value: group, label: `Functie: ${group}` });
  });

  // Add industry chips
  filters.industry?.forEach((industry) => {
    chips.push({ key: 'industry', value: industry, label: `Industrie: ${industry}` });
  });

  // Add sub-industry chips
  filters.subIndustry?.forEach((subIndustry) => {
    chips.push({ key: 'subIndustry', value: subIndustry, label: `Subindustrie: ${subIndustry}` });
  });

  // Add company size chip
  if (filters.companySize) {
    const { min, max } = filters.companySize;
    const label = max ? `${min}-${max} medewerkers` : `${min}+ medewerkers`;
    chips.push({ key: 'companySize', value: '', label: `Grootte: ${label}` });
  }

  // Add location chips
  filters.location?.forEach((location) => {
    chips.push({ key: 'location', value: location, label: `Locatie: ${location}` });
  });

  if (chips.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-2 p-4 bg-muted/20 border-b border-border">
      <span className="text-sm font-medium text-muted-foreground mr-2">
        Actieve filters:
      </span>
      {chips.map((chip, index) => (
        <div
          key={`${chip.key}-${chip.value}-${index}`}
          className="inline-flex items-center gap-1 px-3 py-1 bg-primary/10 text-primary rounded-full text-sm"
        >
          <span>{chip.label}</span>
          <button
            onClick={() => onRemoveFilter(chip.key, chip.value || undefined)}
            className="ml-1 hover:bg-primary/20 rounded-full p-0.5"
            aria-label={`Remove ${chip.label} filter`}
          >
            <X size={12} />
          </button>
        </div>
      ))}
      <Button
        onClick={onClearAll}
        variant="ghost"
        size="sm"
        className="ml-2 text-muted-foreground hover:text-foreground"
      >
        Wis alle filters
      </Button>
    </div>
  );
}