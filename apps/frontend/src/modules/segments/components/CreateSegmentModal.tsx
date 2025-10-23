import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  Button,
  Input,
  Label,
  Card,
  CardHeader,
  CardTitle,
  CardContent
} from '@newbuildrs/ui';
import { Loader2, Users, Filter, ArrowLeft, X, ChevronRight, CheckCircle2 } from 'lucide-react';
import type { CreateSegmentModalProps, CreateSegmentDTO } from '../types/segments.types';
import type { DatabaseFilters, DatabaseContact } from '../../database/types';
// Using new SQL-native segmentsApi
import { supabase } from '../../../services/supabase';
import { FilteredCheckboxList, type FilteredCheckboxOption, FilterMode } from '../../_shared/components/FilteredCheckboxList.tsx';
import { SaveWarningDialog } from '../../_shared/components/SaveWarningDialog.tsx';
import { GradientBorderButton } from '../../_shared/components/GradientBorderButton';
import { DatabaseTable } from '../../database/components/database-table';
import { buildAvailableLeadsListParams } from '../../database/utils/rpc-helpers';
// Import new SQL-native logic
import { createEmptyFilters, filtersToRpcParams, addIncludeFilter, addExcludeFilter, removeFilter } from '../types/filters';
import { segmentsApi } from '../services/segmentsApi';
import { useLeadCount } from '../hooks/useLeadCount';

interface WizardData {
  name: string;
  description: string;
  filters: any; // Use new SQL-native filter structure
}

type WizardStep = 1 | 2 | 3;

// Filter option interfaces
interface FilterOption {
  value: string;
  count: number;
}

interface DynamicFilters {
  // Contact/Lead filters
  functionGroups: FilterOption[];
  seniorities: FilterOption[];
  jobTitles: FilterOption[];
  
  // Company industry/business filters
  industries: FilterOption[];
  subIndustries: FilterOption[];
  marketSegments: FilterOption[];
  businessModels: FilterOption[];
  
  // Location filters
  countries: FilterOption[];
  states: FilterOption[];
  cities: FilterOption[];
  
  loading: boolean;
  error: string | null;
}

// No more hardcoded data - everything is now dynamic from email_ready_leads!

// Helper function to normalize arrays (empty arrays become null)
const normalizeArray = (arr: any[] | null | undefined) => {
  return (Array.isArray(arr) && arr.length > 0) ? arr : null;
};

// Helper Components (outside main component to prevent re-renders)
const FilterCard = ({ title, children, count }: { title: string; children: React.ReactNode; count?: number }) => (
  <Card className="h-full">
    <CardHeader className="pb-3">
      <CardTitle className="text-lg font-semibold flex items-center justify-between">
        <span>{title}</span>
        {count && count > 0 && (
          <span className="bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300 text-sm font-medium px-2.5 py-0.5 rounded-full">
            {count}
          </span>
        )}
      </CardTitle>
    </CardHeader>
    <CardContent className="pt-0">
      {children}
    </CardContent>
  </Card>
);

// Convert FilterOption to FilteredCheckboxOption (with defensive coding)
const convertToCheckboxOptions = (items: FilterOption[]): FilteredCheckboxOption[] => {
  try {
    // Enhanced debugging for UI rendering
    console.log('🔄 convertToCheckboxOptions called with:', {
      items,
      isArray: Array.isArray(items),
      length: Array.isArray(items) ? items.length : 'N/A',
      firstItem: Array.isArray(items) ? items[0] : 'N/A'
    });
    
    if (!Array.isArray(items)) {
      console.warn('convertToCheckboxOptions: items is not an array', typeof items, items);
      return [];
    }
    
    if (items.length === 0) {
      console.log('convertToCheckboxOptions: empty array provided');
      return [];
    }
    
    const converted = items
      .filter(item => {
        const isValid = item && typeof item === 'object' && item.value;
        if (!isValid) {
          console.warn('convertToCheckboxOptions: filtering out invalid item', item);
        }
        return isValid;
      })
      .map(item => ({
        value: String(item.value || ''), // Ensure value is a string
        label: String(item.value || ''), // Ensure label is a string
        count: typeof item.count === 'number' ? item.count : 0 // Ensure count is a number
      }));
    
    console.log(`✅ convertToCheckboxOptions: converted ${converted.length} items from ${items.length} input items`);
    return converted;
    
  } catch (error) {
    console.error('❌ Error converting checkbox options:', error);
    return [];
  }
};

// Step Components (moved outside to prevent re-renders and input focus loss)
const StepOne = ({ 
  wizardData, 
  setWizardData, 
  errors,
  onNext
}: { 
  wizardData: WizardData; 
  setWizardData: React.Dispatch<React.SetStateAction<WizardData>>; 
  errors: { [key: string]: string };
  onNext: () => void;
}) => {
  // Handle Enter key to go to next step
  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      onNext();
    }
  };

  return (
    <div className="flex-1 flex items-center justify-center p-8">
      <div className="max-w-2xl w-full">
        <div className="text-center mb-8">
          <h2 className="text-3xl font-bold text-foreground mb-4">Segment informatie</h2>
          <p className="text-lg text-muted-foreground">Geef je segment een duidelijke naam en beschrijving</p>
        </div>
        
        <Card className="shadow-lg">
          <CardContent className="p-8 space-y-6">
            <div className="space-y-3">
              <Label htmlFor="name" className="text-base font-semibold">Segment naam *</Label>
              <Input
                id="name"
                placeholder="Bijv. 'Tech bedrijven Nederland'"
                value={wizardData.name}
                onChange={(e) => setWizardData(prev => ({ ...prev, name: e.target.value }))}
                onKeyPress={handleKeyPress}
                autoComplete="off"
                className={`h-12 text-base ${
                  errors.name ? 'border-destructive' : ''
                }`}
              />
              {errors.name && (
                <p className="text-sm text-destructive">{errors.name}</p>
              )}
            </div>

            <div className="space-y-3">
              <Label htmlFor="description" className="text-base font-semibold">Beschrijving</Label>
              <textarea
                id="description"
                placeholder="Optionele beschrijving van dit segment..."
                rows={4}
                value={wizardData.description}
                onChange={(e) => setWizardData(prev => ({ ...prev, description: e.target.value }))}
                onKeyPress={handleKeyPress}
                className="flex min-h-[100px] w-full rounded-lg border border-input bg-background px-4 py-3 text-base ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 resize-none"
              />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

const StepTwo = ({ 
  wizardData, 
  updateFilter, 
  toggleArrayFilter, 
  leadCount, 
  isLoadingCount, 
  errors,
  dynamicFilters,
  getFilterIncludeValues,
  getFilterExcludeValues,
  updateFilterIncludeExclude,
  filterModes,
  setFilterModes
}: { 
  wizardData: WizardData; 
  updateFilter: (key: keyof DatabaseFilters, value: any) => void;
  toggleArrayFilter: (key: keyof DatabaseFilters, value: string) => void;
  leadCount: number;
  isLoadingCount: boolean;
  errors: { [key: string]: string };
  dynamicFilters: DynamicFilters;
  getFilterIncludeValues: (key: keyof DatabaseFilters) => string[];
  getFilterExcludeValues: (key: keyof DatabaseFilters) => string[];
  updateFilterIncludeExclude: (key: keyof DatabaseFilters, includeValues: string[], excludeValues: string[]) => void;
  filterModes: Record<keyof DatabaseFilters, FilterMode>;
  setFilterModes: React.Dispatch<React.SetStateAction<Record<keyof DatabaseFilters, FilterMode>>>;
}) => (
  <div className="flex-1 p-8 overflow-y-auto">
    {/* Header with Lead Count */}
    <div className="mb-8 flex items-center justify-between">
      <div>
        <h2 className="text-3xl font-bold text-foreground mb-2">Filters instellen</h2>
        <p className="text-lg text-muted-foreground">Selecteer criteria om je doelgroep te definiëren</p>
        <p className="text-sm text-blue-600 mt-1">Filtering wordt toegepast op leads met geverifieerde emails en AI-verrijkte bedrijfsinformatie</p>
      </div>
      <div className="text-center">
        <div className="text-sm text-muted-foreground mb-1">Email-ready leads</div>
        {isLoadingCount ? (
          <div className="flex items-center justify-center">
            <Loader2 className="h-5 w-5 animate-spin text-blue-600 mr-2" />
            <span className="text-lg font-semibold">Berekenen...</span>
          </div>
        ) : (
          <div className="text-3xl font-bold text-foreground">
            {leadCount.toLocaleString('nl-NL')}
          </div>
        )}
      </div>
    </div>

    {/* Filter Grid - Comprehensive Layout */}
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
      
      {/* === CONTACT/LEAD FILTERS === */}
      
      {/* Function Groups */}
      <FilterCard 
        title="Functies" 
        count={getFilterIncludeValues('functionGroup').length + getFilterExcludeValues('functionGroup').length}
      >
        <FilteredCheckboxList
          title="Functies"
          options={convertToCheckboxOptions(dynamicFilters.functionGroups)}
          selectedValues={getFilterIncludeValues('functionGroup')}
          excludedValues={getFilterExcludeValues('functionGroup')}
          onValuesChange={(includeValues, excludeValues) => {
            updateFilterIncludeExclude('functionGroup', includeValues, excludeValues);
          }}
          placeholder="Zoek functies..."
          loading={dynamicFilters.loading}
          maxHeight="250px"
          showExcludeMode={true}
          mode={filterModes.functionGroup || 'include'}
          onModeChange={(mode) => setFilterModes(prev => ({ ...prev, functionGroup: mode }))}
        />
      </FilterCard>

      {/* Seniority */}
      <FilterCard 
        title="Senioriteit" 
        count={getFilterIncludeValues('seniority').length + getFilterExcludeValues('seniority').length}
      >
        <FilteredCheckboxList
          title="Senioriteit"
          options={convertToCheckboxOptions(dynamicFilters.seniorities)}
          selectedValues={getFilterIncludeValues('seniority')}
          excludedValues={getFilterExcludeValues('seniority')}
          onValuesChange={(includeValues, excludeValues) => {
            updateFilterIncludeExclude('seniority', includeValues, excludeValues);
          }}
          placeholder="Zoek senioriteit..."
          loading={dynamicFilters.loading}
          maxHeight="250px"
          showExcludeMode={true}
          mode={filterModes.seniority || 'include'}
          onModeChange={(mode) => setFilterModes(prev => ({ ...prev, seniority: mode }))}
        />
      </FilterCard>

      {/* Job Titles */}
      <FilterCard 
        title="Functietitels" 
        count={getFilterIncludeValues('jobTitle').length + getFilterExcludeValues('jobTitle').length}
      >
        <FilteredCheckboxList
          title="Functietitels"
          options={convertToCheckboxOptions(dynamicFilters.jobTitles)}
          selectedValues={getFilterIncludeValues('jobTitle')}
          excludedValues={getFilterExcludeValues('jobTitle')}
          onValuesChange={(includeValues, excludeValues) => {
            updateFilterIncludeExclude('jobTitle', includeValues, excludeValues);
          }}
          placeholder="Zoek functietitels..."
          loading={dynamicFilters.loading}
          maxHeight="250px"
          showExcludeMode={true}
          mode={filterModes.jobTitle || 'include'}
          onModeChange={(mode) => setFilterModes(prev => ({ ...prev, jobTitle: mode }))}
        />
      </FilterCard>

      {/* === COMPANY/BUSINESS FILTERS === */}

      {/* Industries */}
      <FilterCard 
        title="Branches" 
        count={getFilterIncludeValues('industry').length + getFilterExcludeValues('industry').length}
      >
        <FilteredCheckboxList
          title="Branches"
          options={convertToCheckboxOptions(dynamicFilters.industries)}
          selectedValues={getFilterIncludeValues('industry')}
          excludedValues={getFilterExcludeValues('industry')}
          onValuesChange={(includeValues, excludeValues) => {
            updateFilterIncludeExclude('industry', includeValues, excludeValues);
          }}
          placeholder="Zoek branches..."
          loading={dynamicFilters.loading}
          maxHeight="250px"
          showExcludeMode={true}
          mode={filterModes.industry || 'include'}
          onModeChange={(mode) => setFilterModes(prev => ({ ...prev, industry: mode }))}
        />
      </FilterCard>

      {/* Sub-industries */}
      <FilterCard 
        title="Subbranches" 
        count={getFilterIncludeValues('subIndustry').length + getFilterExcludeValues('subIndustry').length}
      >
        <FilteredCheckboxList
          title="Subbranches"
          options={convertToCheckboxOptions(dynamicFilters.subIndustries)}
          selectedValues={getFilterIncludeValues('subIndustry')}
          excludedValues={getFilterExcludeValues('subIndustry')}
          onValuesChange={(includeValues, excludeValues) => {
            updateFilterIncludeExclude('subIndustry', includeValues, excludeValues);
          }}
          placeholder="Zoek subbranches..."
          loading={dynamicFilters.loading}
          maxHeight="250px"
          showExcludeMode={true}
          mode={filterModes.subIndustry || 'include'}
          onModeChange={(mode) => setFilterModes(prev => ({ ...prev, subIndustry: mode }))}
        />
      </FilterCard>

      {/* Market Segments */}
      <FilterCard 
        title="Marktsegment" 
        count={getFilterIncludeValues('marketSegment').length + getFilterExcludeValues('marketSegment').length}
      >
        <FilteredCheckboxList
          title="Marktsegment"
          options={convertToCheckboxOptions(dynamicFilters.marketSegments)}
          selectedValues={getFilterIncludeValues('marketSegment')}
          excludedValues={getFilterExcludeValues('marketSegment')}
          onValuesChange={(includeValues, excludeValues) => {
            updateFilterIncludeExclude('marketSegment', includeValues, excludeValues);
          }}
          placeholder="Zoek marktsegmenten..."
          loading={dynamicFilters.loading}
          maxHeight="250px"
          showExcludeMode={true}
          mode={filterModes.marketSegment || 'include'}
          onModeChange={(mode) => setFilterModes(prev => ({ ...prev, marketSegment: mode }))}
        />
      </FilterCard>

      {/* Business Models */}
      <FilterCard 
        title="Business Model" 
        count={getFilterIncludeValues('businessModel').length + getFilterExcludeValues('businessModel').length}
      >
        <FilteredCheckboxList
          title="Business Model"
          options={convertToCheckboxOptions(dynamicFilters.businessModels)}
          selectedValues={getFilterIncludeValues('businessModel')}
          excludedValues={getFilterExcludeValues('businessModel')}
          onValuesChange={(includeValues, excludeValues) => {
            updateFilterIncludeExclude('businessModel', includeValues, excludeValues);
          }}
          placeholder="Zoek business modellen..."
          loading={dynamicFilters.loading}
          maxHeight="250px"
          showExcludeMode={true}
          mode={filterModes.businessModel || 'include'}
          onModeChange={(mode) => setFilterModes(prev => ({ ...prev, businessModel: mode }))}
        />
      </FilterCard>

      {/* Employee Count */}
      <FilterCard title="Bedrijfsgrootte">
        <div className="space-y-4">
          <div className="space-y-2">
            <Label className="text-sm font-medium">Min. medewerkers</Label>
            <Input
              type="number"
              placeholder="10"
              value={wizardData.filters.employeeCount?.min || ''}
              onChange={(e) => updateFilter('employeeCount', {
                ...wizardData.filters.employeeCount,
                min: e.target.value ? parseInt(e.target.value) : undefined
              })}
              className="h-10"
            />
          </div>
          <div className="space-y-2">
            <Label className="text-sm font-medium">Max. medewerkers</Label>
            <Input
              type="number"
              placeholder="500"
              value={wizardData.filters.employeeCount?.max || ''}
              onChange={(e) => updateFilter('employeeCount', {
                ...wizardData.filters.employeeCount,
                max: e.target.value ? parseInt(e.target.value) : undefined
              })}
              className="h-10"
            />
          </div>
        </div>
      </FilterCard>

      {/* === LOCATION FILTERS === */}

      {/* Countries */}
      <FilterCard 
        title="Landen" 
        count={getFilterIncludeValues('country').length + getFilterExcludeValues('country').length}
      >
        <FilteredCheckboxList
          title="Landen"
          options={convertToCheckboxOptions(dynamicFilters.countries)}
          selectedValues={getFilterIncludeValues('country')}
          excludedValues={getFilterExcludeValues('country')}
          onValuesChange={(includeValues, excludeValues) => {
            updateFilterIncludeExclude('country', includeValues, excludeValues);
          }}
          placeholder="Zoek landen..."
          loading={dynamicFilters.loading}
          maxHeight="250px"
          showExcludeMode={true}
          mode={filterModes.country || 'include'}
          onModeChange={(mode) => setFilterModes(prev => ({ ...prev, country: mode }))}
        />
      </FilterCard>

      {/* States/Provinces */}
      <FilterCard 
        title="Provincies" 
        count={getFilterIncludeValues('state').length + getFilterExcludeValues('state').length}
      >
        <FilteredCheckboxList
          title="Provincies"
          options={convertToCheckboxOptions(dynamicFilters.states)}
          selectedValues={getFilterIncludeValues('state')}
          excludedValues={getFilterExcludeValues('state')}
          onValuesChange={(includeValues, excludeValues) => {
            updateFilterIncludeExclude('state', includeValues, excludeValues);
          }}
          placeholder="Zoek provincies..."
          loading={dynamicFilters.loading}
          maxHeight="250px"
          showExcludeMode={true}
          mode={filterModes.state || 'include'}
          onModeChange={(mode) => setFilterModes(prev => ({ ...prev, state: mode }))}
        />
      </FilterCard>

      {/* Cities */}
      <FilterCard 
        title="Steden" 
        count={getFilterIncludeValues('city').length + getFilterExcludeValues('city').length}
      >
        <FilteredCheckboxList
          title="Steden"
          options={convertToCheckboxOptions(dynamicFilters.cities)}
          selectedValues={getFilterIncludeValues('city')}
          excludedValues={getFilterExcludeValues('city')}
          onValuesChange={(includeValues, excludeValues) => {
            updateFilterIncludeExclude('city', includeValues, excludeValues);
          }}
          placeholder="Zoek steden..."
          loading={dynamicFilters.loading}
          maxHeight="250px"
          showExcludeMode={true}
          mode={filterModes.city || 'include'}
          onModeChange={(mode) => setFilterModes(prev => ({ ...prev, city: mode }))}
        />
      </FilterCard>
    </div>

    {errors.filters && (
      <div className="mt-6 p-4 bg-destructive/10 border border-destructive/20 rounded-lg">
        <p className="text-sm text-destructive font-medium">{errors.filters}</p>
      </div>
    )}
  </div>
);



const StepThree = ({ 
  wizardData, 
  leadCount,
  previewContacts,
  loadingPreview,
  previewPage,
  previewTotalPages,
  previewTotal,
  onPreviewPageChange
}: { 
  wizardData: WizardData; 
  leadCount: number;
  previewContacts: DatabaseContact[];
  loadingPreview: boolean;
  previewPage: number;
  previewTotalPages: number;
  previewTotal: number;
  onPreviewPageChange: (page: number) => void;
}) => (
  <div className="flex-1 flex flex-col overflow-hidden">
    {/* Results Summary */}
    <div className="px-8 py-6 border-b border-border bg-muted/50 flex-shrink-0">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-2xl font-bold text-foreground">{wizardData.name}</h3>
          {wizardData.description && (
            <p className="text-muted-foreground mt-1">{wizardData.description}</p>
          )}
        </div>
        <div className="text-right">
          <div className="flex items-center space-x-3">
            <Users className="h-6 w-6 text-blue-600" />
            <span className="text-3xl font-bold text-foreground">
              {leadCount.toLocaleString('nl-NL')}
            </span>
            <span className="text-muted-foreground">leads</span>
          </div>
        </div>
      </div>
    </div>

    {/* Preview Table */}
    <div className="flex-1 overflow-auto p-6">
      {leadCount > 0 ? (
        <div className="space-y-4">
          <div className="text-center mb-6">
            <h3 className="text-xl font-semibold text-foreground mb-2">Segment preview</h3>
            <p className="text-muted-foreground">
              Preview van de eerste {Math.min(previewTotal, 20)} leads in dit segment
            </p>
          </div>
          
          <DatabaseTable
            contacts={previewContacts}
            loading={loadingPreview}
            currentPage={previewPage}
            totalPages={previewTotalPages}
            total={previewTotal}
            onPageChange={onPreviewPageChange}
            onResetFilters={() => {}} // Not needed in preview
            hasActiveFilters={false}
            totalContacts={previewTotal}
            selectedIds={[]} // No selection in preview
            onToggle={() => {}} // No selection in preview
            onToggleAll={() => {}} // No selection in preview
          />
        </div>
      ) : (
        <div className="text-center py-12">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-blue-100 dark:bg-blue-900 flex items-center justify-center">
            <Users className="h-8 w-8 text-blue-600" />
          </div>
          <h3 className="text-xl font-semibold text-foreground mb-2">Geen leads gevonden</h3>
          <p className="text-muted-foreground mb-6">
            Geen email-ready leads gevonden met de huidige filters. Pas je criteria aan in de vorige stap.
          </p>
        </div>
      )}
    </div>
  </div>
);

export const CreateSegmentModal: React.FC<CreateSegmentModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  clientId,
  initialFilters = {},
  editingSegment,
  isEditMode = false
}) => {
  const [currentStep, setCurrentStep] = useState<WizardStep>(1);
  const [wizardData, setWizardData] = useState<WizardData>(() => {
    // Initialize with proper values based on mode
    if (isEditMode && editingSegment) {
      return {
        name: editingSegment.name,
        description: editingSegment.description || '',
        filters: editingSegment.filters
      };
    }
    return {
      name: '',
      description: '',
      filters: createEmptyFilters()
    };
  });
  
  // Use SQL-based lead count hook with the correct filter structure
  const { count: leadCount, isLoading: isLoadingCount } = useLeadCount(wizardData.filters, 500);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  
  // Preview table state
  const [previewContacts, setPreviewContacts] = useState<DatabaseContact[]>([]);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [previewPage, setPreviewPage] = useState(1);
  const [previewTotalPages, setPreviewTotalPages] = useState(1);
  const [previewTotal, setPreviewTotal] = useState(0);
  
  // Save warning state
  const [showSaveWarning, setShowSaveWarning] = useState(false);
  const [pendingClose, setPendingClose] = useState(false);
  
  // Store initial values for change detection
  const [initialData] = useState<WizardData>({
    name: editingSegment?.name || '',
    description: editingSegment?.description || '',
    filters: editingSegment?.filters || createEmptyFilters()
  });
  
  // Simple filter options (using new approach)
  const [filterOptions, setFilterOptions] = useState({
    functionGroups: [],
    industries: [],
    countries: [],
    loading: true
  });

  // Dynamic filters state (keeping for UI compatibility)
  const [dynamicFilters, setDynamicFilters] = useState<DynamicFilters>({
    // Contact/Lead filters
    functionGroups: [],
    seniorities: [],
    jobTitles: [],
    
    // Company industry/business filters
    industries: [],
    subIndustries: [],
    marketSegments: [],
    businessModels: [],
    
    // Location filters
    countries: [],
    states: [],
    cities: [],
    
    loading: true,
    error: null
  });
  
  // Debug hook to monitor dynamicFilters state changes
  useEffect(() => {
    console.log('🔍 dynamicFilters state changed:', {
      loading: dynamicFilters.loading,
      error: dynamicFilters.error,
      arrayLengths: {
        functionGroups: dynamicFilters.functionGroups.length,
        seniorities: dynamicFilters.seniorities.length,
        jobTitles: dynamicFilters.jobTitles.length,
        industries: dynamicFilters.industries.length,
        subIndustries: dynamicFilters.subIndustries.length,
        marketSegments: dynamicFilters.marketSegments.length,
        businessModels: dynamicFilters.businessModels.length,
        countries: dynamicFilters.countries.length,
        states: dynamicFilters.states.length,
        cities: dynamicFilters.cities.length
      },
      totalItems: dynamicFilters.functionGroups.length + dynamicFilters.seniorities.length + 
                  dynamicFilters.jobTitles.length + dynamicFilters.industries.length +
                  dynamicFilters.subIndustries.length + dynamicFilters.marketSegments.length +
                  dynamicFilters.businessModels.length + dynamicFilters.countries.length +
                  dynamicFilters.states.length + dynamicFilters.cities.length,
      firstItems: {
        functionGroups: dynamicFilters.functionGroups[0],
        industries: dynamicFilters.industries[0]
      }
    });
  }, [dynamicFilters]);

  // Include/Exclude state and functions for advanced filtering
  const [filterModes, setFilterModes] = useState<Record<string, FilterMode>>({});
  
  
  // Use client ID from props (passed from parent component)
  const activeClientId = clientId;
  
  // Load dynamic filter counts using RPC function based on current filters
  const loadDynamicFilterCounts = useCallback(async (currentFilters: any = null) => {
    try {
      console.log('🔢 Loading dynamic filter options with current filters...', currentFilters);
      
      // Use current filters or empty filters for initial load
      const filters = currentFilters || createEmptyFilters();
      
      // Map filters to RPC parameters
      const rpcParams = {
        // Include filters
        include_function_groups: filters.include?.functionGroups?.length > 0 ? filters.include.functionGroups : null,
        include_industries: filters.include?.industries?.length > 0 ? filters.include.industries : null,
        include_sub_industries: filters.include?.subIndustries?.length > 0 ? filters.include.subIndustries : null,
        include_market_segments: filters.include?.marketSegments?.length > 0 ? filters.include.marketSegments : null,
        include_business_models: filters.include?.businessModels?.length > 0 ? filters.include.businessModels : null,
        include_countries: filters.include?.countries?.length > 0 ? filters.include.countries : null,
        include_states: filters.include?.states?.length > 0 ? filters.include.states : null,
        include_cities: filters.include?.cities?.length > 0 ? filters.include.cities : null,
        include_seniorities: filters.include?.seniorities?.length > 0 ? filters.include.seniorities : null,
        include_job_titles: filters.include?.jobTitles?.length > 0 ? filters.include.jobTitles : null,
        
        // Exclude filters
        exclude_function_groups: filters.exclude?.functionGroups?.length > 0 ? filters.exclude.functionGroups : null,
        exclude_industries: filters.exclude?.industries?.length > 0 ? filters.exclude.industries : null,
        exclude_sub_industries: filters.exclude?.subIndustries?.length > 0 ? filters.exclude.subIndustries : null,
        exclude_market_segments: filters.exclude?.marketSegments?.length > 0 ? filters.exclude.marketSegments : null,
        exclude_business_models: filters.exclude?.businessModels?.length > 0 ? filters.exclude.businessModels : null,
        exclude_countries: filters.exclude?.countries?.length > 0 ? filters.exclude.countries : null,
        exclude_states: filters.exclude?.states?.length > 0 ? filters.exclude.states : null,
        exclude_cities: filters.exclude?.cities?.length > 0 ? filters.exclude.cities : null,
        exclude_seniorities: filters.exclude?.seniorities?.length > 0 ? filters.exclude.seniorities : null,
        exclude_job_titles: filters.exclude?.jobTitles?.length > 0 ? filters.exclude.jobTitles : null,
        
        // Company size
        company_size_min: filters.companySize?.min || null,
        company_size_max: filters.companySize?.max || null
      };
      
      // Get counts for each filter type in parallel
      const [
        functionGroupsRes,
        senioritiesRes,
        jobTitlesRes,
        industriesRes,
        subIndustriesRes,
        marketSegmentsRes,
        businessModelsRes,
        countriesRes,
        statesRes,
        citiesRes
      ] = await Promise.all([
        supabase.rpc('get_dynamic_filter_counts', { ...rpcParams, filter_type: 'function_groups' }),
        supabase.rpc('get_dynamic_filter_counts', { ...rpcParams, filter_type: 'seniorities' }),
        supabase.rpc('get_dynamic_filter_counts', { ...rpcParams, filter_type: 'job_titles' }),
        supabase.rpc('get_dynamic_filter_counts', { ...rpcParams, filter_type: 'industries' }),
        supabase.rpc('get_dynamic_filter_counts', { ...rpcParams, filter_type: 'sub_industries' }),
        supabase.rpc('get_dynamic_filter_counts', { ...rpcParams, filter_type: 'market_segments' }),
        supabase.rpc('get_dynamic_filter_counts', { ...rpcParams, filter_type: 'business_models' }),
        supabase.rpc('get_dynamic_filter_counts', { ...rpcParams, filter_type: 'countries' }),
        supabase.rpc('get_dynamic_filter_counts', { ...rpcParams, filter_type: 'states' }),
        supabase.rpc('get_dynamic_filter_counts', { ...rpcParams, filter_type: 'cities' })
      ]);
      
      console.log('✅ Dynamic filter counts loaded');
      
      // Convert RPC results to filter options format
      const convertRpcToOptions = (rpcResult: any) => {
        if (!rpcResult?.data || !Array.isArray(rpcResult.data)) {
          return [];
        }
        return rpcResult.data.map((item: any) => ({
          value: item.value,
          count: parseInt(item.count) || 0
        }));
      };
      
      return {
        functionGroups: convertRpcToOptions(functionGroupsRes),
        seniorities: convertRpcToOptions(senioritiesRes),
        jobTitles: convertRpcToOptions(jobTitlesRes),
        industries: convertRpcToOptions(industriesRes),
        subIndustries: convertRpcToOptions(subIndustriesRes),
        marketSegments: convertRpcToOptions(marketSegmentsRes),
        businessModels: convertRpcToOptions(businessModelsRes),
        countries: convertRpcToOptions(countriesRes),
        states: convertRpcToOptions(statesRes),
        cities: convertRpcToOptions(citiesRes)
      };
      
    } catch (error) {
      console.error('❌ Error loading dynamic filter counts:', error);
      return null;
    }
  }, []);

  // Load simple filter options (new SQL-native approach) with dynamic counts
  const loadSimpleFilterOptions = useCallback(async () => {
    try {
      setFilterOptions(prev => ({ ...prev, loading: true }));
      setDynamicFilters(prev => ({ ...prev, loading: true }));
      
      // Load dynamic counts for initial state (no filters applied)
      const dynamicCounts = await loadDynamicFilterCounts();
      
      if (dynamicCounts) {
        setFilterOptions({
          functionGroups: dynamicCounts.functionGroups,
          industries: dynamicCounts.industries,
          countries: dynamicCounts.countries,
          loading: false
        });
        
        // Update dynamicFilters for UI compatibility with ALL filter types and REAL counts
        setDynamicFilters(prev => ({
          ...prev,
          ...dynamicCounts,
          loading: false,
          error: null
        }));
      } else {
        // Fallback to basic loading without counts
        console.warn('⚠️ Dynamic counts failed, falling back to basic loading...');
        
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
        
        const uniqueFunctionGroups = [...new Set(functionGroupsRes.data?.map(r => r.function_group) || [])];
        const uniqueIndustries = [...new Set(industriesRes.data?.map(r => r.ai_industry) || [])];
        const uniqueCountries = [...new Set(countriesRes.data?.map(r => r.country) || [])];
        
        setFilterOptions({
          functionGroups: uniqueFunctionGroups.map(fg => ({ value: fg, count: 0 })),
          industries: uniqueIndustries.map(ind => ({ value: ind, count: 0 })),
          countries: uniqueCountries.map(c => ({ value: c, count: 0 })),
          loading: false
        });
        
        setDynamicFilters(prev => ({
          ...prev,
          functionGroups: uniqueFunctionGroups.map(fg => ({ value: fg, count: 0 })),
          industries: uniqueIndustries.map(ind => ({ value: ind, count: 0 })),
          countries: uniqueCountries.map(c => ({ value: c, count: 0 })),
          loading: false,
          error: 'Failed to load dynamic counts'
        }));
      }
    } catch (error) {
      console.error('Error loading simple filter options:', error);
      setFilterOptions(prev => ({ ...prev, loading: false }));
      setDynamicFilters(prev => ({ ...prev, loading: false, error: 'Failed to load filter options' }));
    }
  }, [loadDynamicFilterCounts]);

  // Load filter options when modal opens
  useEffect(() => {
    if (isOpen) {
      loadSimpleFilterOptions();
    }
  }, [isOpen, loadSimpleFilterOptions]);

  // Real-time count updates when filters change - use ref to track loading state
  const isLoadingDynamicCountsRef = useRef(false);
  
  useEffect(() => {
    if (isOpen && !isLoadingDynamicCountsRef.current && wizardData.filters) {
      const reloadDynamicCounts = async () => {
        console.log('🔄 Filter change detected, reloading dynamic counts...', wizardData.filters);
        
        isLoadingDynamicCountsRef.current = true;
        setDynamicFilters(prev => ({ ...prev, loading: true }));
        
        const updatedCounts = await loadDynamicFilterCounts(wizardData.filters);
        
        if (updatedCounts) {
          setDynamicFilters(prev => ({
            ...prev,
            ...updatedCounts,
            loading: false,
            error: null
          }));
          
          console.log('✅ Dynamic counts updated after filter change:', {
            functionGroups: updatedCounts.functionGroups.length,
            seniorities: updatedCounts.seniorities.length,
            sampleSeniorities: updatedCounts.seniorities.slice(0, 3)
          });
        } else {
          setDynamicFilters(prev => ({ ...prev, loading: false, error: 'Failed to load updated counts' }));
        }
        
        isLoadingDynamicCountsRef.current = false;
      };
      
      // Debounce the reloading to avoid too many calls
      const timeout = setTimeout(reloadDynamicCounts, 500);
      return () => clearTimeout(timeout);
    }
  }, [wizardData.filters, isOpen, loadDynamicFilterCounts]);
  
  // Refs for request cancellation and caching
  const abortControllerRef = useRef<AbortController | null>(null);
  const debounceTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const filterCacheRef = useRef<Map<string, DynamicFilters>>(new Map());
  const lastFiltersRef = useRef<DynamicFilters | null>(null);
  
  // Create stable filter key using SQL-native filter structure
  const stableFilterKey = useMemo(() => {
    const timestamp = new Date().toISOString().split('T')[1].split('.')[0];
    console.log(`\n🔑 [${timestamp}] stableFilterKey RECALCULATING (SQL-native):`, {
      currentFilters: wizardData.filters,
      include: wizardData.filters?.include,
      exclude: wizardData.filters?.exclude
    });
    
    const key = JSON.stringify(wizardData.filters);
    console.log(`✅ [${timestamp}] stableFilterKey COMPUTED:`, {
      keyLength: key.length,
      keyPreview: key.substring(0, 200) + '...'
    });
    
    return key;
  }, [wizardData.filters]);
  
  // Load preview data function using unified filtering approach
  const loadPreviewData = async (page: number = 1) => {
    if (!activeClientId) {
      console.log('❌ No activeClientId available for preview data');
      return;
    }
    
    setLoadingPreview(true);
    console.log('🔍 Loading preview data using unified filtering...', {
      page,
      filters: wizardData.filters,
      activeClientId
    });
    
    try {
      const limit = 20; // Show 20 leads per page in preview
      
      // Use the same unified filtering approach as getLeadCount
      const result = await segmentsApi.getFilteredEmailReadyLeads(wizardData.filters, {
        page,
        pageSize: limit,
        countOnly: false
      });
      
      console.log('✅ Fetched email ready leads via unified approach:', {
        leadsCount: result.leads.length,
        total: result.total
      });

      // Map the email_ready_leads RPC response to frontend format
      const contacts: DatabaseContact[] = result.leads.map((item: any) => ({
        id: item.lead_id,
        firstName: item.first_name,
        lastName: item.last_name,
        email: item.email,
        phone: item.phone,
        jobTitle: item.job_title,
        functionGroup: item.function_group,
        status: 'available', // All email ready leads are available
        verified: item.email_status === 'verified',
        linkedinUrl: item.linkedin_url,
        companyId: item.company_id,
        companyName: item.company_name,
        companyDomain: item.company_domain,
        companySize: item.employee_count,
        industry: item.ai_industry,
        subIndustry: item.ai_subindustry,
        location: item.country,
        city: item.city,
        state: item.state,
        companyLinkedinUrl: item.company_linkedin_url,
        marketSegment: item.market_segment,
        businessModel: item.business_model,
      }));
      
      setPreviewContacts(contacts);
      setPreviewTotal(result.total);
      setPreviewTotalPages(Math.ceil(result.total / limit));
      setPreviewPage(page);
      
      console.log('✅ Preview data loaded with unified filtering:', {
        contacts: contacts.length,
        total: result.total,
        page,
        totalPages: Math.ceil(result.total / limit)
      });
      
    } catch (error) {
      console.error('❌ Error loading preview data:', error);
      setPreviewContacts([]);
      setPreviewTotal(0);
      setPreviewTotalPages(1);
    } finally {
      setLoadingPreview(false);
    }
  };
  
  // Handle page changes in preview
  const handlePreviewPageChange = (page: number) => {
    console.log('📄 Preview page change requested:', page);
    loadPreviewData(page);
  };
  
  // The useLeadCount hook already handles debouncing and automatic updates
  // No need for additional loadLeadCountDebounced function

  // Effect to load preview data when entering step 3 or filters change
  useEffect(() => {
    if (currentStep === 3 && activeClientId) {
      console.log('🔄 Step 3 entered or filters changed, loading preview data...');
      loadPreviewData(1); // Reset to first page when filters change
    }
  }, [currentStep, stableFilterKey, activeClientId]);
  
  // Helper function to detect changes
  const hasUnsavedChanges = (): boolean => {
    if (isEditMode) {
      // For edit mode, check against initial values
      return (
        wizardData.name !== initialData.name ||
        wizardData.description !== initialData.description ||
        JSON.stringify(wizardData.filters) !== JSON.stringify(initialData.filters)
      );
    } else {
      // For create mode, check if any meaningful data has been entered
      return (
        wizardData.name.trim() !== '' ||
        wizardData.description.trim() !== '' ||
        Object.keys(wizardData.filters).some(key => {
          const filterValue = wizardData.filters[key];
          if (key === 'include' || key === 'exclude') {
            return Object.values(filterValue || {}).some((arr: any) => 
              Array.isArray(arr) && arr.length > 0
            );
          }
          if (key === 'companySize') {
            return filterValue?.min || filterValue?.max;
          }
          return false;
        })
      );
    }
  };

  
  // Load dynamic filters when modal opens or filters change (optimized)
  useEffect(() => {
    console.log('🔄 Modal useEffect triggered:', { 
      isOpen, 
      activeClientId, 
      hasLoadFunction: !!loadSimpleFilterOptions,
      stableFilterKey: stableFilterKey.substring(0, 50) + '...' 
    });
    
    if (isOpen) {
      console.log('📂 Modal is open, calling loadSimpleFilterOptions...');
      loadSimpleFilterOptions();
    } else {
      console.log('📪 Modal is closed, skipping filter loading');
    }
    
    // Cleanup function
    return () => {
      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current);
      }
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [isOpen, loadSimpleFilterOptions, stableFilterKey, activeClientId]);

  // Initialize wizard data when opening in edit mode (only when modal opens)
  const initializedRef = useRef(false);
  
  useEffect(() => {
    if (isOpen && !initializedRef.current) {
      console.log('🔧 Initializing modal data...', { isEditMode, editingSegment: !!editingSegment });
      
      if (isEditMode && editingSegment) {
        console.log('🔧 Setting edit mode data:', editingSegment.name);
        setWizardData({
          name: editingSegment.name,
          description: editingSegment.description || '',
          filters: editingSegment.filters
        });
      } else if (!isEditMode) {
        console.log('🔧 Setting create mode data');
        setWizardData({
          name: '',
          description: '',
          filters: createEmptyFilters()
        });
      }
      setCurrentStep(1);
      initializedRef.current = true;
    } else if (!isOpen) {
      // Reset initialization flag when modal closes
      initializedRef.current = false;
    }
  }, [isOpen, isEditMode, editingSegment?.id]); // Only run once when modal opens

  const validateStep = (step: WizardStep): boolean => {
    const newErrors: { [key: string]: string } = {};

    if (step === 1) {
      if (!wizardData.name.trim()) {
        newErrors.name = 'Naam is verplicht';
      }
    }

    if (step === 2) {
      if (Object.keys(wizardData.filters).length === 0) {
        newErrors.filters = 'Minimaal één filter is verplicht';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (!validateStep(currentStep)) return;
    
    if (currentStep < 3) {
      setCurrentStep((prev) => (prev + 1) as WizardStep);
      setErrors({});
    }
  };

  const handlePrevious = () => {
    if (currentStep > 1) {
      setCurrentStep((prev) => (prev - 1) as WizardStep);
      setErrors({});
    }
  };

  const handleSubmit = async () => {
    if (!validateStep(3)) return;
    
    if (!activeClientId) {
      console.error('❌ Cannot submit segment: no active client ID');
      setErrors({ general: 'Geen actieve client gevonden. Probeer de pagina te verversen.' });
      return;
    }

    setIsSubmitting(true);
    try {
      const segmentData: CreateSegmentDTO = {
        name: wizardData.name.trim(),
        description: wizardData.description.trim() || undefined,
        filters: wizardData.filters,
        client_id: activeClientId
      };

      console.log('🚀 Submitting segment with data:', {
        name: segmentData.name,
        description: segmentData.description,
        client_id: segmentData.client_id,
        filtersCount: Object.keys(segmentData.filters).length,
        filters: segmentData.filters
      });

      await onSubmit(segmentData);
      handleClose();
    } catch (error) {
      console.error('Error creating segment:', error);
      setErrors({ general: 'Er is een fout opgetreden bij het maken van het segment' });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Save function for the persistent save button
  const handleSave = async () => {
    if (!validateStep(1)) return; // Only validate basic info for saving
    
    if (!activeClientId) {
      console.error('❌ Cannot save segment: no active client ID');
      setErrors({ general: 'Geen actieve client gevonden. Probeer de pagina te verversen.' });
      return;
    }

    setIsSubmitting(true);
    try {
      const segmentData: CreateSegmentDTO = {
        name: wizardData.name.trim(),
        description: wizardData.description.trim() || undefined,
        filters: wizardData.filters,
        client_id: activeClientId
      };

      console.log('💾 Saving segment with data:', {
        name: segmentData.name,
        description: segmentData.description,
        client_id: segmentData.client_id,
        filtersCount: Object.keys(segmentData.filters).length,
        filters: segmentData.filters
      });

      await onSubmit(segmentData);
      handleClose();
    } catch (error) {
      console.error('Error saving segment:', error);
      setErrors({ general: 'Er is een fout opgetreden bij het opslaan van het segment' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = useCallback(() => {
    setCurrentStep(1);
    setWizardData({
      name: isEditMode ? initialData.name : '',
      description: isEditMode ? initialData.description : '',
      filters: isEditMode ? initialData.filters : initialFilters
    });
    setErrors({});
    setShowSaveWarning(false);
    setPendingClose(false);
    onClose();
  }, [isEditMode, initialData.name, initialData.description, initialData.filters, initialFilters, onClose]);
  
  const handleEscapeClose = useCallback(() => {
    if (hasUnsavedChanges()) {
      setShowSaveWarning(true);
      setPendingClose(true);
    } else {
      // Direct close call to avoid dependency issue
      setCurrentStep(1);
      setWizardData({
        name: isEditMode ? initialData.name : '',
        description: isEditMode ? initialData.description : '',
        filters: isEditMode ? initialData.filters : initialFilters
      });
      setErrors({});
      setShowSaveWarning(false);
      setPendingClose(false);
      onClose();
    }
  }, [hasUnsavedChanges, isEditMode, initialData.name, initialData.description, initialData.filters, initialFilters, onClose]);
  
  // Escape key listener - placed after function definitions
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen && !showSaveWarning) {
        e.preventDefault();
        e.stopPropagation();
        handleEscapeClose();
      }
    };
    
    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown, { capture: true });
      return () => document.removeEventListener('keydown', handleKeyDown, { capture: true });
    }
  }, [isOpen, showSaveWarning, handleEscapeClose]);
  
  const handleSaveAndClose = async () => {
    if (!activeClientId) {
      console.error('❌ Cannot save segment: no active client ID');
      setErrors({ general: 'Geen actieve client gevonden. Probeer de pagina te verversen.' });
      return;
    }
    
    try {
      const segmentData: CreateSegmentDTO = {
        name: wizardData.name.trim(),
        description: wizardData.description.trim() || undefined,
        filters: wizardData.filters,
        client_id: activeClientId
      };
      
      await onSubmit(segmentData);
      handleClose();
    } catch (error) {
      console.error('Error saving segment:', error);
      setErrors({ general: 'Er is een fout opgetreden bij het opslaan van het segment' });
    }
  };
  
  const handleDiscardAndClose = () => {
    handleClose();
  };
  
  const handleCancelSaveWarning = () => {
    setShowSaveWarning(false);
    setPendingClose(false);
  };

  // Helper functions for include/exclude filters (using SQL-native structure)
  const getFilterIncludeValues = useCallback((key: keyof DatabaseFilters): string[] => {
    try {
      if (!wizardData?.filters || !key) return [];
      
      // Direct mapping from UI field names to SQL field names
      const sqlFieldMap: Record<string, string> = {
        'functionGroup': 'functionGroups',
        'industry': 'industries',
        'subIndustry': 'subIndustries',
        'marketSegment': 'marketSegments',
        'businessModel': 'businessModels',
        'seniority': 'seniorities',
        'jobTitle': 'jobTitles',
        'country': 'countries',
        'state': 'states',
        'city': 'cities'
      };
      
      const sqlField = sqlFieldMap[key] || key;
      const result = wizardData.filters.include?.[sqlField] || [];
      
      console.log(`🔍 getFilterIncludeValues for ${key} -> ${sqlField}:`, { result });
      return result;
    } catch (error) {
      console.warn(`Error getting include values for filter ${String(key)}:`, error);
      return [];
    }
  }, [wizardData?.filters]);

  const getFilterExcludeValues = useCallback((key: keyof DatabaseFilters): string[] => {
    try {
      if (!wizardData?.filters || !key) return [];
      
      // Direct mapping from UI field names to SQL field names
      const sqlFieldMap: Record<string, string> = {
        'functionGroup': 'functionGroups',
        'industry': 'industries',
        'subIndustry': 'subIndustries',
        'marketSegment': 'marketSegments',
        'businessModel': 'businessModels',
        'seniority': 'seniorities',
        'jobTitle': 'jobTitles',
        'country': 'countries',
        'state': 'states',
        'city': 'cities'
      };
      
      const sqlField = sqlFieldMap[key] || key;
      const result = wizardData.filters.exclude?.[sqlField] || [];
      
      console.log(`🔍 getFilterExcludeValues for ${key} -> ${sqlField}:`, { result });
      return result;
    } catch (error) {
      console.warn(`Error getting exclude values for filter ${String(key)}:`, error);
      return [];
    }
  }, [wizardData?.filters]);

  const updateFilterIncludeExclude = useCallback((
    key: keyof DatabaseFilters, 
    includeValues: string[], 
    excludeValues: string[]
  ) => {
    try {
      if (!key) {
        console.warn('updateFilterIncludeExclude: key is required');
        return;
      }
      
      const safeIncludeValues = Array.isArray(includeValues) ? includeValues : [];
      const safeExcludeValues = Array.isArray(excludeValues) ? excludeValues : [];
      
      const timestamp = new Date().toISOString().split('T')[1].split('.')[0];
      console.log(`🎯 [${timestamp}] updateFilterIncludeExclude for ${key}:`, { 
        includeValues: safeIncludeValues, 
        excludeValues: safeExcludeValues,
        includeCount: safeIncludeValues.length,
        excludeCount: safeExcludeValues.length
      });
      
      // Map UI field names to SQL field names for storage
      const sqlFieldMap: Record<string, string> = {
        'functionGroup': 'functionGroups',
        'industry': 'industries',
        'subIndustry': 'subIndustries',
        'marketSegment': 'marketSegments',
        'businessModel': 'businessModels',
        'seniority': 'seniorities',
        'jobTitle': 'jobTitles',
        'country': 'countries',
        'state': 'states',
        'city': 'cities'
      };
      
      const category = sqlFieldMap[key] || key;
      
      setWizardData(prev => {
        if (!prev) return prev;
        
        // Create a fresh filter object with the new values
        const newFilters = {
          ...prev.filters,
          include: {
            ...prev.filters.include,
            [category]: safeIncludeValues
          },
          exclude: {
            ...prev.filters.exclude,
            [category]: safeExcludeValues
          }
        };
        
        console.log(`✅ [${timestamp}] SQL-native filter update complete for ${key}:`, {
          category,
          includeCount: safeIncludeValues.length,
          excludeCount: safeExcludeValues.length,
          newFilters
        });
        
        return {
          ...prev,
          filters: newFilters
        };
      });
      
    } catch (error) {
      console.error(`Error updating filter ${String(key)}:`, error);
    }
  }, []);

  const updateFilter = useCallback((key: keyof DatabaseFilters, value: any) => {
    try {
      if (!key) {
        console.warn('updateFilter: key is required');
        return;
      }
      
      setWizardData(prev => {
        if (!prev) return prev;
        return {
          ...prev,
          filters: {
            ...(prev.filters || {}),
            [key]: value
          }
        };
      });
      
    } catch (error) {
      console.error(`Error updating filter ${String(key)}:`, error);
    }
  }, []);

  const toggleArrayFilter = useCallback((key: keyof DatabaseFilters, value: string) => {
    try {
      if (!key || typeof value !== 'string') {
        console.warn('toggleArrayFilter: key and value are required');
        return;
      }
      
      setWizardData(prev => {
        if (!prev) return prev;
        
        const currentValues = Array.isArray(prev.filters?.[key]) 
          ? (prev.filters[key] as string[]) 
          : [];
          
        const newValues = currentValues.includes(value)
          ? currentValues.filter(v => v !== value)
          : [...currentValues, value];
        
        return {
          ...prev,
          filters: {
            ...(prev.filters || {}),
            [key]: newValues.length > 0 ? newValues : undefined
          }
        };
      });
    } catch (error) {
      console.error(`Error toggling array filter ${String(key)}:`, error);
    }
  }, []);

  const renderCurrentStep = () => {
    switch (currentStep) {
      case 1:
        return <StepOne wizardData={wizardData} setWizardData={setWizardData} errors={errors} onNext={handleNext} />;
      case 2:
        return (
          <StepTwo 
            wizardData={wizardData} 
            updateFilter={updateFilter} 
            toggleArrayFilter={toggleArrayFilter}
            leadCount={leadCount}
            isLoadingCount={isLoadingCount}
            errors={errors}
            dynamicFilters={dynamicFilters}
            getFilterIncludeValues={getFilterIncludeValues}
            getFilterExcludeValues={getFilterExcludeValues}
            updateFilterIncludeExclude={updateFilterIncludeExclude}
            filterModes={filterModes}
            setFilterModes={setFilterModes}
          />
        );
      case 3:
        return (
          <StepThree 
            wizardData={wizardData} 
            leadCount={leadCount}
            previewContacts={previewContacts}
            loadingPreview={loadingPreview}
            previewPage={previewPage}
            previewTotalPages={previewTotalPages}
            previewTotal={previewTotal}
            onPreviewPageChange={handlePreviewPageChange}
          />
        );
      default:
        return <StepOne wizardData={wizardData} setWizardData={setWizardData} errors={errors} onNext={handleNext} />;
    }
  };

  if (!isOpen) return null;

  const modalContent = (
    <div 
      className="fixed inset-0 z-[99999] bg-background"
      onClick={(e) => e.stopPropagation()}
    >
      {/* Clean Header */}
      <div className="h-16 bg-background border-b border-border flex items-center justify-between px-8">
        <div className="flex items-center space-x-6">
          <Button
            variant="ghost"
            size="sm"
            onClick={currentStep === 1 ? handleEscapeClose : handlePrevious}
            className="flex items-center space-x-2 text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{currentStep === 1 ? 'Sluiten' : 'Vorige'}</span>
          </Button>
          
          {/* Step Indicators */}
          <div className="flex items-center space-x-4">
            {[1, 2, 3].map((step) => (
              <div key={step} className="flex items-center">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold transition-colors ${
                  currentStep === step
                    ? 'bg-blue-600 text-white'
                    : currentStep > step
                    ? 'bg-green-500 text-white'
                    : 'bg-muted text-muted-foreground'
                }`}>
                  {currentStep > step ? (
                    <CheckCircle2 className="h-4 w-4" />
                  ) : (
                    step
                  )}
                </div>
                {step < 3 && (
                  <div className={`w-8 h-0.5 mx-2 ${
                    currentStep > step ? 'bg-green-500' : 'bg-border'
                  }`} />
                )}
              </div>
            ))}
          </div>
          
          {/* Modal Title */}
          <div className="text-lg font-semibold text-foreground">
            {isEditMode ? `Segment bewerken: ${editingSegment?.name}` : 'Nieuw segment maken'}
          </div>
        </div>
        
        <Button
          variant="ghost"
          size="sm"
          onClick={handleEscapeClose}
          className="text-muted-foreground hover:text-foreground"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>

      {/* Main Content */}
      <div className="flex flex-col h-[calc(100vh-4rem)]">
        {renderCurrentStep()}

        {/* Navigation Footer */}
        <div className="border-t border-border bg-background px-8 py-6">
          <div className="flex justify-between items-center">
            <div className="flex items-center space-x-4">
              <div className="text-sm text-muted-foreground">
                Stap {currentStep} van 3
              </div>
              {currentStep === 1 && (
                <div className="text-xs text-muted-foreground">
                  Druk Enter om verder te gaan
                </div>
              )}
            </div>
            
            <div className="flex space-x-3">
              {/* Terug button for steps 2 and 3 */}
              {currentStep > 1 && (
                <Button 
                  variant="outline"
                  onClick={handlePrevious}
                  disabled={isSubmitting}
                  className="px-6 py-2 font-medium"
                >
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Terug
                </Button>
              )}
              
              {/* Next/Submit button */}
              {currentStep < 3 ? (
                <GradientBorderButton
                  onClick={handleNext}
                  disabled={isSubmitting || (currentStep === 2 && Object.keys(wizardData.filters).length === 0)}
                  icon={ChevronRight}
                  iconPosition="right"
                  size="lg"
                  variant="light"
                >
                  Volgende
                </GradientBorderButton>
              ) : (
                <GradientBorderButton
                  onClick={handleSubmit}
                  disabled={isSubmitting || leadCount === 0}
                  loading={isSubmitting}
                  variant="dark"
                  size="lg"
                  className="min-w-[140px]"
                >
                  {isSubmitting 
                    ? (isEditMode ? 'Bijwerken...' : 'Maken...') 
                    : (isEditMode ? 'Segment bijwerken' : 'Segment maken')
                  }
                </GradientBorderButton>
              )}
              
              {/* Segment opslaan button - visible when there are changes - RIGHTMOST POSITION */}
              {hasUnsavedChanges() && (
                <GradientBorderButton
                  onClick={handleSave}
                  disabled={isSubmitting || !wizardData.name.trim()}
                  loading={isSubmitting}
                  variant="gradient"
                  size="lg"
                  className="min-w-[160px]"
                >
                  {isSubmitting ? 'Opslaan...' : 'Segment opslaan'}
                </GradientBorderButton>
              )}
            </div>
          </div>
          
          {errors.general && (
            <div className="mt-4 p-3 bg-destructive/10 border border-destructive/20 rounded-lg">
              <p className="text-sm text-destructive font-medium">{errors.general}</p>
            </div>
          )}
        </div>
      </div>
      
      {/* Save Warning Dialog */}
      <SaveWarningDialog
        isOpen={showSaveWarning}
        onSave={handleSaveAndClose}
        onDiscard={handleDiscardAndClose}
        onCancel={handleCancelSaveWarning}
        isSaving={isSubmitting}
      />
    </div>
  );

  return createPortal(modalContent, document.body);
};