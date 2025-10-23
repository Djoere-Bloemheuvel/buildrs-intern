import React, { useState, useEffect } from 'react';
import { Button, Card, CardHeader, CardTitle, CardContent, Badge } from '@newbuildrs/ui';
import { Plus, Minus, X, Loader2 } from 'lucide-react';
import { supabase } from '../../../services/supabase';
import { addIncludeFilter, addExcludeFilter, removeFilter, filtersToRpcParams } from '../types/filters.jsx';

// Simple FilterBuilder Component - Direct Array Manipulation
export const FilterBuilder = ({ 
  filters, 
  onFiltersChange, 
  onLeadCountChange,
  isLoading = false 
}) => {
  const [filterOptions, setFilterOptions] = useState({
    functionGroups: [],
    industries: [],
    countries: [],
    loading: true
  });

  // Load available filter options
  useEffect(() => {
    loadFilterOptions();
  }, []);

  // Update lead count when filters change
  useEffect(() => {
    updateLeadCount();
  }, [filters]);

  const loadFilterOptions = async () => {
    try {
      setFilterOptions(prev => ({ ...prev, loading: true }));
      
      // Get distinct values directly from email_ready_leads view
      const [functionGroupsRes, industriesRes, countriesRes] = await Promise.all([
        supabase.from('email_ready_leads')
          .select('function_group')
          .not('function_group', 'is', null)
          .not('function_group', 'eq', '')
          .order('function_group'),
        supabase.from('email_ready_leads')
          .select('ai_industry')
          .not('ai_industry', 'is', null)
          .not('ai_industry', 'eq', '')
          .order('ai_industry'),
        supabase.from('email_ready_leads')
          .select('country')
          .not('country', 'is', null)
          .not('country', 'eq', '')
          .order('country')
      ]);

      // Get unique values and count them
      const uniqueFunctionGroups = [...new Set(functionGroupsRes.data?.map(r => r.function_group) || [])];
      const uniqueIndustries = [...new Set(industriesRes.data?.map(r => r.ai_industry) || [])];
      const uniqueCountries = [...new Set(countriesRes.data?.map(r => r.country) || [])];

      setFilterOptions({
        functionGroups: uniqueFunctionGroups.map(fg => ({ function_group: fg, count: 0 })),
        industries: uniqueIndustries.map(ind => ({ industry: ind, count: 0 })),
        countries: uniqueCountries.map(c => ({ country: c, count: 0 })),
        loading: false
      });
    } catch (error) {
      console.error('Error loading filter options:', error);
      setFilterOptions(prev => ({ ...prev, loading: false }));
    }
  };

  const updateLeadCount = async () => {
    try {
      const rpcParams = filtersToRpcParams(filters);
      const { data } = await supabase.rpc('get_filtered_email_ready_leads', {
        ...rpcParams,
        count_only: true
      });
      
      const count = data?.[0]?.lead_count || 0;
      onLeadCountChange?.(count);
    } catch (error) {
      console.error('Error updating lead count:', error);
      onLeadCountChange?.(0);
    }
  };

  const handleAddInclude = (category, value) => {
    const newFilters = addIncludeFilter(filters, category, value);
    onFiltersChange(newFilters);
  };

  const handleAddExclude = (category, value) => {
    const newFilters = addExcludeFilter(filters, category, value);
    onFiltersChange(newFilters);
  };

  const handleRemove = (category, value) => {
    const newFilters = removeFilter(filters, category, value);
    onFiltersChange(newFilters);
  };

  const isIncluded = (category, value) => {
    return filters.include[category]?.includes(value) || false;
  };

  const isExcluded = (category, value) => {
    return filters.exclude[category]?.includes(value) || false;
  };

  const FilterCategory = ({ title, category, options }) => (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        {filterOptions.loading ? (
          <div className="flex items-center justify-center py-4">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span className="ml-2 text-sm">Loading...</span>
          </div>
        ) : (
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {/* Show active filters first */}
            {filters.include[category]?.map(value => (
              <div key={`include-${value}`} className="flex items-center justify-between p-2 bg-green-50 dark:bg-green-950/20 rounded border border-green-200 dark:border-green-800">
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-100">
                    ✓ Include
                  </Badge>
                  <span className="text-sm font-medium">{value}</span>
                  <span className="text-xs text-muted-foreground">
                    ({options.find(o => o.function_group === value || o.industry === value || o.country === value)?.count || 0})
                  </span>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => handleRemove(category, value)}
                  className="h-6 w-6 p-0"
                >
                  <X className="h-3 w-3" />
                </Button>
              </div>
            ))}
            
            {filters.exclude[category]?.map(value => (
              <div key={`exclude-${value}`} className="flex items-center justify-between p-2 bg-red-50 dark:bg-red-950/20 rounded border border-red-200 dark:border-red-800">
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-100">
                    ✗ Exclude
                  </Badge>
                  <span className="text-sm font-medium">{value}</span>
                  <span className="text-xs text-muted-foreground">
                    ({options.find(o => o.function_group === value || o.industry === value || o.country === value)?.count || 0})
                  </span>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => handleRemove(category, value)}
                  className="h-6 w-6 p-0"
                >
                  <X className="h-3 w-3" />
                </Button>
              </div>
            ))}

            {/* Show available options */}
            {options
              .filter(option => {
                const value = option.function_group || option.industry || option.country;
                return !isIncluded(category, value) && !isExcluded(category, value);
              })
              .slice(0, 10) // Show top 10 available options
              .map(option => {
                const value = option.function_group || option.industry || option.country;
                return (
                  <div key={value} className="flex items-center justify-between p-2 hover:bg-muted/50 rounded">
                    <div className="flex items-center gap-2">
                      <span className="text-sm">{value}</span>
                      <Badge variant="outline" className="text-xs">
                        {option.count?.toLocaleString('nl-NL') || 0}
                      </Badge>
                    </div>
                    <div className="flex gap-1">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleAddInclude(category, value)}
                        className="h-6 w-6 p-0 text-green-600 hover:bg-green-50 hover:text-green-700"
                        title="Include"
                      >
                        <Plus className="h-3 w-3" />
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleAddExclude(category, value)}
                        className="h-6 w-6 p-0 text-red-600 hover:bg-red-50 hover:text-red-700"
                        title="Exclude"
                      >
                        <Minus className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                );
              })}
          </div>
        )}
      </CardContent>
    </Card>
  );

  return (
    <div className="space-y-6">
      {/* Filter Categories */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <FilterCategory
          title="Function Groups"
          category="functionGroups"
          options={filterOptions.functionGroups}
        />
        <FilterCategory
          title="Industries"
          category="industries"
          options={filterOptions.industries}
        />
        <FilterCategory
          title="Countries"
          category="countries"
          options={filterOptions.countries}
        />
      </div>

      {/* SQL Preview (Development Mode) */}
      {process.env.NODE_ENV === 'development' && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">SQL Preview</CardTitle>
          </CardHeader>
          <CardContent>
            <pre className="text-xs bg-muted p-2 rounded overflow-x-auto">
              {JSON.stringify(filtersToRpcParams(filters), null, 2)}
            </pre>
          </CardContent>
        </Card>
      )}
    </div>
  );
};