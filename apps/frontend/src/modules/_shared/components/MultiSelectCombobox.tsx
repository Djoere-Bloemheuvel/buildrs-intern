import React, { useState } from 'react';
import { Check, ChevronDown, X, Search } from 'lucide-react';
import { 
  Button,
  Card,
  Badge,
  cn
} from '@newbuildrs/ui';

export interface MultiSelectOption {
  value: string;
  label: string;
  count?: number;
}

interface MultiSelectComboboxProps {
  options: MultiSelectOption[];
  selectedValues: string[];
  onSelectionChange: (values: string[]) => void;
  placeholder?: string;
  loading?: boolean;
  className?: string;
  maxDisplayed?: number;
}

export const MultiSelectCombobox: React.FC<MultiSelectComboboxProps> = ({
  options,
  selectedValues,
  onSelectionChange,
  placeholder = "Selecteer opties...",
  loading = false,
  className,
  maxDisplayed = 2
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const filteredOptions = options.filter(option =>
    option.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
    option.value.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const selectedOptions = options.filter(option => selectedValues.includes(option.value));

  const handleToggleOption = (value: string) => {
    const newSelection = selectedValues.includes(value)
      ? selectedValues.filter(v => v !== value)
      : [...selectedValues, value];
    
    onSelectionChange(newSelection);
  };

  const handleRemoveSelection = (value: string, e: React.MouseEvent) => {
    e.stopPropagation();
    onSelectionChange(selectedValues.filter(v => v !== value));
  };

  const getDisplayText = () => {
    if (selectedValues.length === 0) return placeholder;
    if (selectedValues.length === 1) return selectedOptions[0]?.label || '';
    return `${selectedValues.length} geselecteerd`;
  };

  const getDisplayBadges = () => {
    if (selectedValues.length <= maxDisplayed) {
      return selectedOptions;
    }
    return selectedOptions.slice(0, maxDisplayed);
  };

  const extraCount = Math.max(0, selectedValues.length - maxDisplayed);

  return (
    <div className={cn("relative", className)}>
      {/* Trigger Button */}
      <Button
        variant="outline"
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          "w-full justify-between h-auto min-h-[40px] p-3",
          "border-2 border-border hover:border-ring/50",
          "bg-background hover:bg-accent/50",
          "transition-all duration-200",
          "focus:ring-2 focus:ring-ring focus:border-ring",
          isOpen && "border-ring bg-accent/30",
          selectedValues.length > 0 && "border-blue-200 bg-blue-50/30 dark:border-blue-800 dark:bg-blue-950/30"
        )}
        disabled={loading}
      >
        <div className="flex items-center gap-2 flex-wrap min-h-[20px] w-full">
          {selectedValues.length === 0 ? (
            <span className="text-muted-foreground">{placeholder}</span>
          ) : selectedValues.length <= maxDisplayed ? (
            // Show individual badges for small selections
            getDisplayBadges().map((option) => (
              <Badge
                key={option.value}
                variant="secondary"
                className="bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300 hover:bg-blue-200 dark:hover:bg-blue-800"
              >
                {option.label}
                {option.count && (
                  <span className="ml-1 text-xs opacity-70">
                    ({option.count.toLocaleString('nl-NL')})
                  </span>
                )}
                <button
                  onClick={(e) => handleRemoveSelection(option.value, e)}
                  className="ml-1 hover:bg-blue-200 dark:hover:bg-blue-700 rounded-full p-0.5 transition-colors"
                >
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            ))
          ) : (
            // Show summary for large selections
            <div className="flex items-center gap-2">
              <Badge variant="secondary" className="bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300">
                {selectedValues.length} geselecteerd
              </Badge>
              {getDisplayBadges().map((option) => (
                <Badge
                  key={option.value}
                  variant="outline"
                  className="text-xs"
                >
                  {option.label}
                  <button
                    onClick={(e) => handleRemoveSelection(option.value, e)}
                    className="ml-1 hover:bg-muted rounded-full p-0.5 transition-colors"
                  >
                    <X className="h-2.5 w-2.5" />
                  </button>
                </Badge>
              ))}
              {extraCount > 0 && (
                <span className="text-xs text-muted-foreground">
                  +{extraCount} meer
                </span>
              )}
            </div>
          )}
        </div>
        <ChevronDown className={cn(
          "h-4 w-4 shrink-0 opacity-50 transition-transform duration-200",
          isOpen && "rotate-180"
        )} />
      </Button>

      {/* Dropdown */}
      {isOpen && (
        <Card className={cn(
          "absolute top-full left-0 right-0 mt-2 z-50",
          "border-2 border-border shadow-lg",
          "bg-background",
          "animate-in fade-in-0 zoom-in-95"
        )}>
          <div className="p-3">
            {/* Search Input */}
            <div className="relative mb-3">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Zoeken..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-border rounded-md bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                autoFocus
              />
            </div>

            {/* Options List */}
            <div className="max-h-64 overflow-y-auto space-y-1">
              {loading ? (
                <div className="flex items-center justify-center py-4">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                  <span className="ml-2 text-sm text-muted-foreground">Laden...</span>
                </div>
              ) : filteredOptions.length === 0 ? (
                <div className="text-center py-4 text-sm text-muted-foreground">
                  Geen opties gevonden
                </div>
              ) : (
                filteredOptions.map((option) => {
                  const isSelected = selectedValues.includes(option.value);
                  return (
                    <div
                      key={option.value}
                      onClick={() => handleToggleOption(option.value)}
                      className={cn(
                        "flex items-center justify-between p-2 rounded-md cursor-pointer transition-colors",
                        "hover:bg-accent",
                        isSelected && "bg-blue-50 dark:bg-blue-950/50"
                      )}
                    >
                      <div className="flex items-center space-x-3">
                        <div className={cn(
                          "w-4 h-4 border-2 rounded flex items-center justify-center transition-colors",
                          isSelected
                            ? "bg-blue-600 border-blue-600 text-white"
                            : "border-border hover:border-blue-400"
                        )}>
                          {isSelected && <Check className="h-3 w-3" />}
                        </div>
                        <span className="text-sm font-medium">
                          {option.label}
                        </span>
                      </div>
                      {option.count && (
                        <Badge variant="outline" className="text-xs">
                          {option.count.toLocaleString('nl-NL')}
                        </Badge>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {/* Footer Actions */}
            {selectedValues.length > 0 && (
              <div className="mt-3 pt-3 border-t border-border flex justify-between items-center">
                <span className="text-xs text-muted-foreground">
                  {selectedValues.length} van {options.length} geselecteerd
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onSelectionChange([])}
                  className="h-7 px-2 text-xs"
                >
                  Wis alles
                </Button>
              </div>
            )}
          </div>
        </Card>
      )}

      {/* Overlay to close dropdown */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setIsOpen(false)}
        />
      )}
    </div>
  );
};