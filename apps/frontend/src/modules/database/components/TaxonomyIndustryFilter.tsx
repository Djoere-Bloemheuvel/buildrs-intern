import React, { useState, useEffect, useRef } from 'react';
import { ChevronDown, ChevronUp, X } from 'lucide-react';
import { INDUSTRY_TAXONOMY, searchIndustries, IndustryTaxonomyItem } from '../constants/industryTaxonomy';
import { DatabaseFilters } from '../types';

interface TaxonomyIndustryFilterProps {
  filters: DatabaseFilters;
  setFilters: (filters: DatabaseFilters) => void;
  isOpen: boolean;
  onToggle: () => void;
}

export function TaxonomyIndustryFilter({ filters, setFilters, isOpen, onToggle }: TaxonomyIndustryFilterProps) {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedParents, setExpandedParents] = useState<Set<string>>(new Set());
  const [filteredTaxonomy, setFilteredTaxonomy] = useState<IndustryTaxonomyItem[]>(INDUSTRY_TAXONOMY);
  
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Handle search and filtering
  useEffect(() => {
    if (!searchTerm.trim()) {
      setFilteredTaxonomy(INDUSTRY_TAXONOMY);
      return;
    }
    
    const searchResults = searchIndustries(searchTerm);
    setFilteredTaxonomy(searchResults);
    
    // Auto-expand parents that have matching children
    const newExpanded = new Set(expandedParents);
    searchResults.forEach(item => {
      // If any children match the search, expand the parent
      if (item.children.some(child => 
        child.toLowerCase().includes(searchTerm.toLowerCase())
      )) {
        newExpanded.add(item.parent);
      }
    });
    setExpandedParents(newExpanded);
  }, [searchTerm, expandedParents]);

  // Handle parent industry selection (select/deselect all children)
  const handleParentToggle = (parentName: string) => {
    const parent = INDUSTRY_TAXONOMY.find(p => p.parent === parentName);
    if (!parent) return;

    const currentSubIndustries = filters.subIndustry || [];
    
    // Check if all children are selected
    const allChildrenSelected = parent.children.every(child => 
      currentSubIndustries.includes(child)
    );

    let newSubIndustries: string[];
    if (allChildrenSelected) {
      // Deselect all children of this parent
      newSubIndustries = currentSubIndustries.filter(sub => 
        !parent.children.includes(sub)
      );
    } else {
      // Select all children of this parent
      const uniqueSubIndustries = new Set([
        ...currentSubIndustries,
        ...parent.children
      ]);
      newSubIndustries = Array.from(uniqueSubIndustries);
    }

    setFilters({
      ...filters,
      subIndustry: newSubIndustries.length > 0 ? newSubIndustries : undefined
    });
  };

  // Handle individual sub-industry selection
  const handleSubIndustryToggle = (subIndustry: string) => {
    const currentSubIndustries = filters.subIndustry || [];
    const newSelected = currentSubIndustries.includes(subIndustry)
      ? currentSubIndustries.filter(s => s !== subIndustry)
      : [...currentSubIndustries, subIndustry];
    
    setFilters({
      ...filters,
      subIndustry: newSelected.length > 0 ? newSelected : undefined
    });
  };

  // Get selection state for a parent (none/partial/all)
  const getParentSelectionState = (parentName: string) => {
    const parent = INDUSTRY_TAXONOMY.find(p => p.parent === parentName);
    if (!parent) return 'none';

    const currentSubIndustries = filters.subIndustry || [];
    const selectedChildrenCount = parent.children.filter(child => 
      currentSubIndustries.includes(child)
    ).length;

    if (selectedChildrenCount === 0) return 'none';
    if (selectedChildrenCount === parent.children.length) return 'all';
    return 'partial';
  };

  // Toggle parent expand/collapse
  const toggleParentExpanded = (parentName: string) => {
    const newExpanded = new Set(expandedParents);
    if (newExpanded.has(parentName)) {
      newExpanded.delete(parentName);
    } else {
      newExpanded.add(parentName);
    }
    setExpandedParents(newExpanded);
  };

  // Handle dropdown toggle
  const handleDropdownToggle = () => {
    setIsDropdownOpen(!isDropdownOpen);
    if (!isDropdownOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 100);
    }
  };

  // Handle outside clicks
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
        setSearchTerm('');
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsDropdownOpen(false);
        setSearchTerm('');
      }
    };

    if (isDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleEscape);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isDropdownOpen]);

  return (
    <div className="mb-6 pb-6 pt-6 border-t border-b border-border">
      <button
        onClick={onToggle}
        className="w-full flex items-center justify-between text-left pb-2"
      >
        <h3 className="text-sm font-medium text-foreground">
          Industrie & Sub-industrie
        </h3>
        <div className="flex items-center space-x-2">
          <span className="text-xs text-muted-foreground">
            {filters.subIndustry?.length || 0}
          </span>
          {isOpen ? (
            <ChevronUp className="h-4 w-4 text-muted-foreground" />
          ) : (
            <ChevronDown className="h-4 w-4 text-muted-foreground" />
          )}
        </div>
      </button>
      
      {isOpen && (
        <div className="mt-3">
          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={handleDropdownToggle}
              className="w-full flex items-center justify-between px-4 py-3 bg-card border border-border rounded-lg text-sm text-foreground hover:bg-muted/50 focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all duration-200 shadow-sm hover:shadow-md"
            >
              <div className="flex items-center space-x-2 flex-1 min-w-0">
                {(filters.subIndustry?.length || 0) === 0 ? (
                  <span className="text-muted-foreground">Selecteer industrieën en sub-industrieën</span>
                ) : filters.subIndustry?.length === 1 ? (
                  <span className="truncate">{filters.subIndustry[0]}</span>
                ) : (
                  <span className="truncate">
                    {filters.subIndustry?.[0]} +{(filters.subIndustry?.length || 0) - 1} meer
                  </span>
                )}
              </div>
              <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform duration-200 ${
                isDropdownOpen ? 'rotate-180' : ''
              }`} />
            </button>

            {/* Taxonomy Dropdown Content */}
            {isDropdownOpen && (
              <div className="absolute z-50 w-full mt-2 bg-card border border-border rounded-lg shadow-lg max-h-96 overflow-hidden">
                {/* Search Input */}
                <div className="p-3 border-b border-border">
                  <input
                    ref={searchInputRef}
                    type="text"
                    placeholder="Zoeken in industrieën en sub-industrieën..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-border rounded-md bg-background text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary"
                    onClick={(e) => e.stopPropagation()}
                  />
                </div>
                
                {/* Selected Items Display */}
                {filters.subIndustry && filters.subIndustry.length > 0 && (
                  <div className="p-3 border-b border-border bg-muted/20">
                    <div className="text-xs font-medium text-foreground mb-2">Geselecteerd ({filters.subIndustry.length}):</div>
                    <div className="flex flex-wrap gap-1 max-h-20 overflow-y-auto">
                      {filters.subIndustry.map((item) => (
                        <span
                          key={item}
                          className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-primary/10 text-primary border border-primary/20"
                        >
                          {item}
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSubIndustryToggle(item);
                            }}
                            className="ml-1 hover:text-primary/70"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                    {filters.subIndustry.length > 0 && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setFilters({ ...filters, subIndustry: undefined });
                        }}
                        className="text-xs text-muted-foreground hover:text-foreground mt-2"
                      >
                        Alles wissen
                      </button>
                    )}
                  </div>
                )}

                {/* Industry Tree */}
                <div className="max-h-64 overflow-y-auto p-2">
                  {filteredTaxonomy.length === 0 ? (
                    <div className="px-3 py-4 text-sm text-muted-foreground text-center">
                      {searchTerm 
                        ? `Geen industrieën gevonden voor "${searchTerm}"`
                        : 'Geen industrieën beschikbaar'
                      }
                    </div>
                  ) : (
                    filteredTaxonomy.map((industryGroup) => {
                      const selectionState = getParentSelectionState(industryGroup.parent);
                      const isExpanded = expandedParents.has(industryGroup.parent);
                      
                      return (
                        <div key={industryGroup.parent} className="mb-2">
                          {/* Parent Industry Header */}
                          <div className="flex items-center space-x-2 px-3 py-2 rounded-md hover:bg-muted/50">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleParentExpanded(industryGroup.parent);
                              }}
                              className="p-0.5 hover:bg-muted/50 rounded"
                            >
                              <ChevronDown className={`h-3 w-3 text-muted-foreground transition-transform ${
                                isExpanded ? 'rotate-180' : 'rotate-0'
                              }`} />
                            </button>
                            
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleParentToggle(industryGroup.parent);
                              }}
                              className="flex items-center space-x-2 flex-1 text-left"
                            >
                              <div
                                className={`w-4 h-4 min-w-[16px] min-h-[16px] rounded border-2 transition-all duration-200 flex items-center justify-center ${
                                  selectionState === 'all'
                                    ? 'bg-gradient-to-r from-blue-500 to-indigo-600 border-transparent' 
                                    : selectionState === 'partial'
                                    ? 'bg-gradient-to-r from-blue-500 to-indigo-600 border-transparent'
                                    : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800'
                                }`}
                              >
                                {selectionState === 'all' && (
                                  <svg className="w-2.5 h-2.5 text-white" viewBox="0 0 12 12" fill="currentColor">
                                    <path d="M10.28 2.28L3.989 8.575 1.695 6.28A1 1 0 00.28 7.695l3 3a1 1 0 001.414 0l7-7A1 1 0 0010.28 2.28z"/>
                                  </svg>
                                )}
                                {selectionState === 'partial' && (
                                  <div className="w-1.5 h-1.5 bg-white rounded-full" />
                                )}
                              </div>
                              <span className="text-sm font-medium text-foreground">
                                {industryGroup.parent}
                              </span>
                              <span className="text-xs text-muted-foreground">
                                ({industryGroup.children.length})
                              </span>
                            </button>
                          </div>

                          {/* Children Sub-industries */}
                          {isExpanded && (
                            <div className="ml-6 space-y-1">
                              {industryGroup.children.map((subIndustry) => (
                                <div
                                  key={subIndustry}
                                  className="flex items-center space-x-3 px-3 py-1.5 rounded-md hover:bg-muted/30 cursor-pointer group transition-colors duration-150"
                                  onClick={() => handleSubIndustryToggle(subIndustry)}
                                >
                                  <div
                                    className={`w-4 h-4 min-w-[16px] min-h-[16px] rounded border-2 transition-all duration-200 flex items-center justify-center ${
                                      filters.subIndustry?.includes(subIndustry)
                                        ? 'bg-gradient-to-r from-blue-500 to-indigo-600 border-transparent' 
                                        : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800'
                                    }`}
                                  >
                                    <svg 
                                      className={`w-2.5 h-2.5 text-white transition-all duration-200 ${
                                        filters.subIndustry?.includes(subIndustry) ? 'opacity-100 scale-100' : 'opacity-0 scale-75'
                                      }`}
                                      viewBox="0 0 12 12" 
                                      fill="currentColor"
                                    >
                                      <path d="M10.28 2.28L3.989 8.575 1.695 6.28A1 1 0 00.28 7.695l3 3a1 1 0 001.414 0l7-7A1 1 0 0010.28 2.28z"/>
                                    </svg>
                                  </div>
                                  <span className="text-sm text-foreground flex-1">
                                    {subIndustry}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default TaxonomyIndustryFilter;