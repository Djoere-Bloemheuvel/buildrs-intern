import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Search, Check, X, Plus, Minus } from 'lucide-react';
import { 
  Card,
  Badge,
  Button
} from '@newbuildrs/ui';

export interface FilteredCheckboxOption {
  value: string;
  label: string;
  count?: number;
}

export type FilterMode = 'include' | 'exclude';

interface FilteredCheckboxListProps {
  options: FilteredCheckboxOption[];
  selectedValues: string[];
  excludedValues?: string[];
  onSelectionChange: (values: string[]) => void;
  onExcludedChange?: (values: string[]) => void;
  onValuesChange?: (includeValues: string[], excludeValues: string[]) => void; // New combined callback
  placeholder?: string;
  loading?: boolean;
  className?: string;
  title?: string;
  maxHeight?: string;
  showExcludeMode?: boolean;
  mode?: FilterMode;
  onModeChange?: (mode: FilterMode) => void;
}

export const FilteredCheckboxList: React.FC<FilteredCheckboxListProps> = React.memo(({
  options,
  selectedValues,
  excludedValues = [],
  onSelectionChange,
  onExcludedChange,
  onValuesChange, // New combined callback
  placeholder = "Zoeken...",
  loading = false,
  className,
  title,
  maxHeight = "300px",
  showExcludeMode = false,
  mode = 'include',
  onModeChange
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  
  // No more local state for included/excluded - use props directly as single source of truth
  // This eliminates all race conditions and state sync issues

  // NOTE: Debouncing moved to parent level (CreateSegmentModal) for API calls only
  // UI state updates are now immediate for better responsiveness

  const filteredOptions = options.filter(option =>
    option.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
    option.value.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Get the current values based on mode
  const currentValues = mode === 'include' ? selectedValues : excludedValues;
  const onCurrentChange = mode === 'include' ? onSelectionChange : onExcludedChange;
  
  // Calculate how many of the filtered items are selected
  const selectedFilteredCount = filteredOptions.filter(option => 
    selectedValues.includes(option.value) || excludedValues.includes(option.value)
  ).length;

  const handleSelectAll = () => {
    const timestamp = new Date().toISOString().split('T')[1].split('.')[0];
    const allFilteredValues = filteredOptions.map(option => option.value);
    const newIncluded = [...new Set([...selectedValues, ...allFilteredValues])];
    const newExcluded = excludedValues.filter(value => !allFilteredValues.includes(value));
    
    console.log(`\n📋 [${timestamp}] SELECT ALL clicked:`, {
      title: title || 'Unknown filter',
      allFilteredValues,
      newIncluded,
      newExcluded
    });
    
    // Call parent callbacks directly - no local state to update
    if (onValuesChange) {
      onValuesChange(newIncluded, newExcluded);
    } else {
      if (onSelectionChange) onSelectionChange(newIncluded);
      if (onExcludedChange) onExcludedChange(newExcluded);
    }
  };

  const handleClearAll = () => {
    const timestamp = new Date().toISOString().split('T')[1].split('.')[0];
    const filteredValues = filteredOptions.map(option => option.value);
    const newIncluded = selectedValues.filter(value => !filteredValues.includes(value));
    const newExcluded = excludedValues.filter(value => !filteredValues.includes(value));
    
    console.log(`\n🗑️ [${timestamp}] CLEAR ALL clicked:`, {
      title: title || 'Unknown filter',
      filteredValues,
      newIncluded,
      newExcluded
    });
    
    // Call parent callbacks directly - no local state to update
    if (onValuesChange) {
      onValuesChange(newIncluded, newExcluded);
    } else {
      if (onSelectionChange) onSelectionChange(newIncluded);
      if (onExcludedChange) onExcludedChange(newExcluded);
    }
  };

  return (
    <div className={`space-y-3 ${className || ''}`}>
      {title && (
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium text-foreground">{title}</h3>
        </div>
      )}
      
      {/* Search Input */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <input
          type="text"
          placeholder={placeholder}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-10 pr-4 py-2 border border-border rounded-lg bg-background text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200"
          disabled={loading}
        />
        {searchQuery && (
          <button
            onClick={() => setSearchQuery('')}
            className="absolute right-3 top-1/2 transform -translate-y-1/2 hover:bg-muted rounded-full p-1 transition-colors"
          >
            <X className="h-3 w-3 text-muted-foreground" />
          </button>
        )}
      </div>

      {/* Checkbox List Container */}
      <Card className="border border-border">
        {/* Header with controls */}
        <div className="p-3 border-b border-border bg-muted/30">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="text-xs text-muted-foreground">
                {selectedValues.length + excludedValues.length} van {filteredOptions.length} gekozen
              </span>
              {(selectedValues.length > 0 || excludedValues.length > 0) && (
                <div className="flex gap-1">
                  {selectedValues.length > 0 && (
                    <Badge variant="secondary" className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300">
                      +{selectedValues.length}
                    </Badge>
                  )}
                  {excludedValues.length > 0 && (
                    <Badge variant="secondary" className="bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300">
                      -{excludedValues.length}
                    </Badge>
                  )}
                </div>
              )}
            </div>
            <div className="flex gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleSelectAll}
                className="h-7 px-2 text-xs"
                disabled={loading || filteredOptions.length === 0}
              >
                Alles selecteren
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleClearAll}
                className="h-7 px-2 text-xs"
                disabled={loading || selectedFilteredCount === 0}
              >
                Wis selectie
              </Button>
            </div>
          </div>
        </div>

        {/* Options List */}
        <div 
          className="overflow-y-auto will-change-scroll"
          style={{ maxHeight }}
        >
          {loading ? (
            <div className="p-2 space-y-1">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="flex items-center justify-between p-3 rounded-lg animate-pulse">
                  <div className="flex items-center space-x-3">
                    <div className="w-5 h-5 bg-muted rounded border-2"></div>
                    <div className="h-4 bg-muted rounded" style={{ width: `${80 + Math.random() * 60}px` }}></div>
                  </div>
                  <div className="w-6 h-4 bg-muted rounded-full"></div>
                </div>
              ))}
            </div>
          ) : filteredOptions.length === 0 ? (
            <div className="text-center py-8 text-sm text-muted-foreground">
              {searchQuery ? 'Geen opties gevonden' : 'Geen opties beschikbaar'}
            </div>
          ) : (
            <div className="p-2 space-y-1">
              {filteredOptions.map((option) => {
                const isIncluded = selectedValues.includes(option.value);
                const isExcluded = excludedValues.includes(option.value);
                
                // Determine styling based on include/exclude state
                let backgroundColor = 'hover:bg-muted/50';
                let borderClass = '';
                let iconColor = 'border-border hover:border-blue-400';
                let textColor = 'text-foreground';
                let icon = null;
                
                if (isIncluded) {
                  backgroundColor = '!bg-green-50 dark:!bg-green-950/50';
                  borderClass = '!border !border-green-200 dark:!border-green-800';
                  iconColor = 'bg-green-600 border-green-600 text-white shadow-md';
                  textColor = '!text-green-900 dark:!text-green-100';
                  icon = <Plus className="h-3 w-3" />;
                } else if (isExcluded) {
                  backgroundColor = '!bg-red-50 dark:!bg-red-950/50';
                  borderClass = '!border !border-red-200 dark:!border-red-800';
                  iconColor = 'bg-red-600 border-red-600 text-white shadow-md';
                  textColor = '!text-red-900 dark:!text-red-100';
                  icon = <Minus className="h-3 w-3" />;
                }
                
                return (
                  <div
                    key={option.value}
                    className={`
                      flex items-center justify-between p-3 rounded-lg transition-all duration-75 ease-out
                      hover:bg-muted/50 cursor-pointer
                      ${backgroundColor} ${borderClass}
                    `}
                    onClick={() => {
                      const timestamp = new Date().toISOString().split('T')[1].split('.')[0];
                      console.log(`\n🖱️ [${timestamp}] ITEM ROW clicked:`, {
                        title: title || 'Unknown filter',
                        option: option.value,
                        isIncluded,
                        isExcluded
                      });
                      
                      let newIncluded = [...selectedValues];
                      let newExcluded = [...excludedValues];
                      
                      if (isIncluded) {
                        // 2nd click: include → none (deselect)
                        newIncluded = newIncluded.filter(v => v !== option.value);
                        console.log(`🔄 [${timestamp}] Include → None transition (deselect)`);
                      } else if (isExcluded) {
                        // If excluded, clicking removes from exclude
                        newExcluded = newExcluded.filter(v => v !== option.value);
                        console.log(`🔄 [${timestamp}] Exclude → None transition`);
                      } else {
                        // 1st click: none → include
                        newIncluded = [...newIncluded, option.value];
                        console.log(`🔄 [${timestamp}] None → Include transition`);
                      }
                      
                      console.log(`✅ [${timestamp}] After row click:`, {
                        newIncluded,
                        newExcluded
                      });
                      
                      // Call parent callbacks directly - no local state to update
                      if (onValuesChange) {
                        onValuesChange(newIncluded, newExcluded);
                      } else {
                        if (onSelectionChange) onSelectionChange(newIncluded);
                        if (onExcludedChange) onExcludedChange(newExcluded);
                      }
                    }}
                  >
                    <div className="flex items-center justify-between w-full">
                      <div className="flex items-center gap-2 flex-1">
                        <span className={`text-sm font-medium ${(isIncluded || isExcluded) ? textColor : 'text-foreground'}`}>
                          {option.label}
                        </span>
                        {option.count && (
                          <Badge variant="outline" className="text-xs">
                            {option.count.toLocaleString('nl-NL')}
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            const timestamp = new Date().toISOString().split('T')[1].split('.')[0];
                            console.log(`\n➕ [${timestamp}] INCLUDE button clicked:`, {
                              title: title || 'Unknown filter',
                              option: option.value,
                              wasIncluded: selectedValues.includes(option.value),
                              beforeIncluded: selectedValues,
                              beforeExcluded: excludedValues
                            });
                            
                            let newIncluded = [...selectedValues];
                            let newExcluded = [...excludedValues];
                            
                            if (newIncluded.includes(option.value)) {
                              // Already included, remove from include
                              newIncluded = newIncluded.filter(v => v !== option.value);
                              console.log(`🔄 [${timestamp}] Removing from include`);
                            } else {
                              // Not included, add to include and remove from exclude if needed
                              newIncluded = [...newIncluded, option.value];
                              newExcluded = newExcluded.filter(v => v !== option.value);
                              console.log(`🔄 [${timestamp}] Adding to include, removing from exclude`);
                            }
                            
                            console.log(`✅ [${timestamp}] After include button:`, {
                              newIncluded,
                              newExcluded,
                              callingCallbacks: true
                            });
                            
                            // Call parent callbacks with both values
                            // This ensures the parent gets the complete state
                            if (onValuesChange) {
                              onValuesChange(newIncluded, newExcluded);
                            } else {
                              if (onSelectionChange) onSelectionChange(newIncluded);
                              if (onExcludedChange) onExcludedChange(newExcluded);
                            }
                            
                            console.log(`🚀 [${timestamp}] Parent callbacks called immediately`);
                          }}
                          className={`w-6 h-6 flex items-center justify-center text-xs font-bold rounded transition-colors ${
                            isIncluded 
                              ? 'bg-green-600 text-white shadow-sm hover:bg-green-700' 
                              : 'text-green-600 hover:bg-green-600 hover:text-white'
                          }`}
                          title="Includeren"
                        >
                          +
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            const timestamp = new Date().toISOString().split('T')[1].split('.')[0];
                            console.log(`\n➖ [${timestamp}] EXCLUDE button clicked:`, {
                              title: title || 'Unknown filter',
                              option: option.value,
                              wasExcluded: excludedValues.includes(option.value),
                              beforeIncluded: selectedValues,
                              beforeExcluded: excludedValues
                            });
                            
                            let newIncluded = [...selectedValues];
                            let newExcluded = [...excludedValues];
                            
                            if (excludedValues.includes(option.value)) {
                              // Already excluded, remove from exclude
                              newExcluded = newExcluded.filter(v => v !== option.value);
                              console.log(`🔄 [${timestamp}] Removing from exclude`);
                            } else {
                              // Not excluded, add to exclude and remove from include if needed
                              // Only add if not already in exclude array (extra safety check)
                              if (!newExcluded.includes(option.value)) {
                                newExcluded = [...newExcluded, option.value];
                              }
                              newIncluded = newIncluded.filter(v => v !== option.value);
                              console.log(`🔄 [${timestamp}] Adding to exclude, removing from include`);
                            }
                            
                            console.log(`✅ [${timestamp}] After exclude button:`, {
                              newIncluded,
                              newExcluded,
                              callingCallbacks: true
                            });
                            
                            // Call parent callbacks with both values
                            // This ensures the parent gets the complete state
                            if (onValuesChange) {
                              onValuesChange(newIncluded, newExcluded);
                            } else {
                              if (onSelectionChange) onSelectionChange(newIncluded);
                              if (onExcludedChange) onExcludedChange(newExcluded);
                            }
                            
                            console.log(`🚀 [${timestamp}] Parent callbacks called immediately`);
                          }}
                          className={`w-6 h-6 flex items-center justify-center text-xs font-bold rounded transition-colors ${
                            isExcluded 
                              ? 'bg-red-600 text-white shadow-sm hover:bg-red-700' 
                              : 'text-red-600 hover:bg-red-600 hover:text-white'
                          }`}
                          title="Excluderen"
                        >
                          -
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

      </Card>
    </div>
  );
}, (prevProps, nextProps) => {
  // Custom comparison for React.memo optimization
  return (
    prevProps.loading === nextProps.loading &&
    prevProps.placeholder === nextProps.placeholder &&
    prevProps.className === nextProps.className &&
    prevProps.title === nextProps.title &&
    prevProps.maxHeight === nextProps.maxHeight &&
    prevProps.showExcludeMode === nextProps.showExcludeMode &&
    prevProps.mode === nextProps.mode &&
    JSON.stringify(prevProps.options) === JSON.stringify(nextProps.options) &&
    JSON.stringify(prevProps.selectedValues) === JSON.stringify(nextProps.selectedValues) &&
    JSON.stringify(prevProps.excludedValues) === JSON.stringify(nextProps.excludedValues)
  );
});