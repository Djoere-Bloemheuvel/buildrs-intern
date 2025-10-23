import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { supabase } from '../../../services/supabase';
import { tenantService } from '../../../services/tenant';
import { useAuth } from '../../../contexts/AuthContext';
import { useTenant } from '../../../contexts/TenantContext';
import { useEnterNavigation } from '../../../hooks/useEnterNavigation';
import { smartConversionApi } from '../../automations/services/smartConversionApi';
import { logger } from '@newbuildrs/utils';
import { buildAvailableLeadsListParams } from '../utils/rpc-helpers';
import { DatabaseFilters } from '../types';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  Button,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@newbuildrs/ui';
import { 
  ArrowRight, 
  ArrowLeft, 
  CheckCircle,
  Settings,
  ChevronDown,
  Search,
  Clock,
  Play,
  Pause,
  Plus,
  Trash2,
  Target,
  Zap,
  X,
  Building,
  MapPin,
  Users,
  Filter,
  Check,
  Briefcase,
  Map,
  Minus
} from 'lucide-react';

// Taxonomy interface for type safety
interface TaxonomyItem {
  id: string;
  name: string;
  slug: string;
  parent_id: string | null;
  type: 'industry' | 'sub_industry';
}

// Dutch provinces
const DUTCH_PROVINCES = [
  'Noord-Holland', 'Zuid-Holland', 'Utrecht', 'Noord-Brabant', 'Gelderland',
  'Overijssel', 'Limburg', 'Friesland', 'Groningen', 'Drenthe', 'Flevoland', 'Zeeland'
];

// Luxury Company Size Slider Component
const CompanySizeSlider = ({ 
  min, 
  max, 
  onChange 
}: { 
  min: number; 
  max: number; 
  onChange: (min: number, max: number) => void; 
}) => {
  const [isDragging, setIsDragging] = useState<'min' | 'max' | null>(null);
  const sliderRef = useRef<HTMLDivElement>(null);

  const formatSize = (size: number) => {
    if (size >= 1000) return `${(size / 1000).toFixed(0)}K+`;
    return size.toString();
  };

  const getSizeLabel = (size: number) => {
    if (size <= 10) return 'Startup';
    if (size <= 50) return 'Klein bedrijf';
    if (size <= 250) return 'MKB';
    if (size <= 1000) return 'Groot bedrijf';
    return 'Enterprise';
  };

  const handleSliderChange = (type: 'min' | 'max', value: number) => {
    if (type === 'min') {
      onChange(Math.max(0, Math.min(value, max)), max);
    } else {
      onChange(min, Math.min(10000, Math.max(0, value)));
    }
  };

  return (
    <div className="space-y-2">
      <Label className="text-base font-medium flex items-center gap-2">
        <Users className="w-4 h-4" />
        Bedrijfsomvang (werknemers)
      </Label>
      
      <div className="bg-background rounded-lg p-4 hover:bg-muted/50 transition-colors">
        <div className="flex items-center justify-between gap-6">
          <div className="flex-1">
            <Label htmlFor="company-min" className="text-sm text-muted-foreground">
              Minimum werknemers
            </Label>
            <Input
              id="company-min"
              type="number"
              value={min}
              onChange={(e) => handleSliderChange('min', Number(e.target.value))}
              className="mt-1 h-10 [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
              placeholder="Leeg laten voor geen minimum"
              min="0"
              max="10000"
            />
          </div>
          
          <div className="flex items-center justify-center px-3">
            <span className="text-muted-foreground">—</span>
          </div>
          
          <div className="flex-1">
            <Label htmlFor="company-max" className="text-sm text-muted-foreground">
              Maximum werknemers
            </Label>
            <Input
              id="company-max"
              type="number"
              value={max >= 10000 ? '' : max}
              onChange={(e) => handleSliderChange('max', Number(e.target.value) || 10000)}
              className="mt-1 h-10 [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
              placeholder="Leeg laten voor geen maximum"
              min="0"
              max="10000"
            />
          </div>
        </div>
        
        <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
          <Users className="w-3 h-3" />
          <span>Selecteer bedrijven binnen dit werknemersbereik</span>
        </div>
      </div>
    </div>
  );
};

interface AutomationFormState {
  // Step 1: Basics
  name: string;
  dailyLimit: number;
  scheduleTime: string;
  
  // Step 2: Filters
  selectedFunctionGroups: string[];
  selectedIndustries: string[];
  selectedSubIndustries: string[];
  selectedLocations: string[];
  selectedProvinces: string[];
  selectedMarketSegments: string[];
  selectedBusinessModels: string[];
  companySize: { min: number; max: number };
}

// Modern MultiSelect Dropdown Component
const MultiSelectDropdown = ({ 
  label, 
  placeholder, 
  icon: Icon,
  options, 
  selectedValues, 
  onSelectionChange,
  loading = false,
  searchable = true
}: {
  label: string;
  placeholder: string;
  icon: React.ComponentType<any>;
  options: string[];
  selectedValues: string[];
  onSelectionChange: (values: string[]) => void;
  loading?: boolean;
  searchable?: boolean;
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  const filteredOptions = searchable 
    ? options.filter(option => option.toLowerCase().includes(searchTerm.toLowerCase()))
    : options;

  const handleToggleOption = (option: string) => {
    const currentValues = selectedValues || [];
    const newSelection = currentValues.includes(option)
      ? currentValues.filter(v => v !== option)
      : [...currentValues, option];
    onSelectionChange(newSelection);
  };

  const removeSelection = (option: string) => {
    const currentValues = selectedValues || [];
    onSelectionChange(currentValues.filter(v => v !== option));
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setSearchTerm('');
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  return (
    <div className="space-y-2">
      <Label className="text-base font-medium flex items-center gap-2">
        <Icon className="w-4 h-4" />
        {label}
      </Label>
      
      {/* Selected Items Display */}
      {(selectedValues || []).length > 0 && (
        <div className="flex flex-wrap gap-2 p-3 bg-muted/30 rounded-lg border">
          {(selectedValues || []).map(value => (
            <div key={value} className="flex items-center gap-1 bg-primary/10 hover:bg-primary/20 text-primary px-3 py-1 rounded-full text-sm font-medium transition-colors">
              <span>{value}</span>
              <button
                onClick={() => removeSelection(value)}
                className="hover:bg-primary/30 rounded-full p-0.5 transition-colors"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Dropdown Trigger */}
      <div className="relative" ref={dropdownRef}>
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="w-full flex items-center justify-between p-4 bg-background border border-border hover:border-primary/50 rounded-lg transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-primary/20"
        >
          <div className="flex items-center gap-3">
            <Icon className="w-5 h-5 text-muted-foreground" />
            <span className={(selectedValues || []).length > 0 ? 'text-foreground' : 'text-muted-foreground'}>
              {(selectedValues || []).length > 0 
                ? `${(selectedValues || []).length} ${(selectedValues || []).length === 1 ? 'optie' : 'opties'} geselecteerd`
                : placeholder
              }
            </span>
          </div>
          <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
        </button>

        {/* Dropdown Content */}
        {isOpen && (
          <div className="absolute top-full left-0 right-0 z-50 mt-2 bg-background border border-border rounded-lg shadow-xl max-h-80 overflow-hidden">
            {searchable && (
              <div className="p-3 border-b border-border">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <input
                    type="text"
                    placeholder={`Zoek ${label.toLowerCase()}...`}
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 bg-background border border-border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                    autoFocus
                  />
                </div>
              </div>
            )}
            
            <div className="max-h-60 overflow-y-auto">
              {loading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="w-5 h-5 animate-spin border-2 border-current border-t-transparent rounded-full" />
                  <span className="ml-2 text-sm text-muted-foreground">Laden...</span>
                </div>
              ) : filteredOptions.length === 0 ? (
                <div className="flex items-center justify-center py-8 text-sm text-muted-foreground">
                  {searchTerm ? `Geen resultaten voor "${searchTerm}"` : 'Geen opties beschikbaar'}
                </div>
              ) : (
                <div className="p-2">
                  {filteredOptions.map(option => {
                    const isSelected = (selectedValues || []).includes(option);
                    return (
                      <button
                        key={option}
                        type="button"
                        onClick={() => handleToggleOption(option)}
                        className={`w-full flex items-center gap-3 p-3 rounded-md text-left text-sm transition-colors ${
                          isSelected 
                            ? 'bg-primary/10 text-primary' 
                            : 'hover:bg-muted/50 text-foreground'
                        }`}
                      >
                        <div className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-colors ${
                          isSelected 
                            ? 'bg-primary border-primary' 
                            : 'border-border'
                        }`}>
                          {isSelected && <Check className="w-3 h-3 text-white" />}
                        </div>
                        <span className="flex-1">{option}</span>
                        {isSelected && <div className="w-2 h-2 bg-primary rounded-full" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// Step indicator component (same as deal modal)
const StepIndicator = ({ step, label, completed, active }: { step: number; label: string; completed: boolean; active: boolean }) => (
  <div className="flex items-center">
    <div className={`flex items-center justify-center w-8 h-8 rounded-full text-sm font-medium ${
      completed ? 'bg-primary text-primary-foreground' : 
      active ? 'bg-primary/20 text-primary border-2 border-primary' : 
      'bg-muted text-muted-foreground'
    }`}>
      {completed ? <CheckCircle className="w-4 h-4" /> : step}
    </div>
    <span className={`ml-2 text-sm font-medium ${active ? 'text-foreground' : 'text-muted-foreground'}`}>
      {label}
    </span>
  </div>
);

export function SmartConversionModal({
  open,
  onOpenChange,
  selectedContactIds
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  selectedContactIds?: string[];
}) {
  const { session } = useAuth();
  const { activeClientId } = useTenant();
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  
  const [formData, setFormData] = useState<AutomationFormState>({
    name: '',
    dailyLimit: 0,
    scheduleTime: '09:00',
    selectedFunctionGroups: [],
    selectedIndustries: [],
    selectedSubIndustries: [],
    selectedLocations: [],
    selectedProvinces: [],
    selectedMarketSegments: [],
    selectedBusinessModels: [],
    companySize: { min: 0, max: 10000 }
  });

  // Dynamic filter options from API
  const [availableFunctionGroups, setAvailableFunctionGroups] = useState<string[]>([]);
  const [availableIndustries, setAvailableIndustries] = useState<string[]>([]);
  const [availableLocations, setAvailableLocations] = useState<string[]>([]);
  const [availableSubIndustries, setAvailableSubIndustries] = useState<string[]>([]);
  const [availableProvinces, setAvailableProvinces] = useState<string[]>([]);
  const [availableMarketSegments, setAvailableMarketSegments] = useState<string[]>([]);
  const [availableBusinessModels, setAvailableBusinessModels] = useState<string[]>([]);
  
  
  // Smart conversion management
  const [creatingAutomation, setCreatingAutomation] = useState(false);

  // Use ref to prevent concurrent fetch calls
  const fetchingRef = useRef(false);

  // Reset form when modal opens
  useEffect(() => {
    if (open) {
      setCurrentStep(1);
      setFormData({
        name: '',
        dailyLimit: 0,
        scheduleTime: '09:00',
        selectedFunctionGroups: [],
        selectedIndustries: [],
        selectedSubIndustries: [],
        selectedLocations: [],
        selectedProvinces: [],
        selectedMarketSegments: [],
        selectedBusinessModels: [],
        companySize: { min: 0, max: 10000 }
      });
      // Reset lead state
      setLeadCount(0);
      setMatchingLeads([]);
      setLeadsError(null);
      
      loadFilterOptions();
    }
  }, [open, session]);

  const loadFilterOptions = async () => {
    try {
      // Use same RPC functions as database page for consistency
      const results = await Promise.allSettled([
        supabase.rpc('get_available_function_groups'),
        supabase.rpc('get_available_industries'), 
        supabase.rpc('get_available_sub_industries'),
        supabase.rpc('get_available_locations'),
        supabase.rpc('get_available_market_segments'),
        supabase.rpc('get_available_business_models'),
      ]);
      
      // Process results individually
      const [fgRes, indRes, subIndRes, locRes, msRes, bmRes] = results;
      
      // Function Groups
      if (fgRes.status === 'fulfilled' && !fgRes.value.error) {
        const functionGroups = fgRes.value.data?.map(item => item.function_group) || [];
        setAvailableFunctionGroups(functionGroups);
      }
      
      // Industries 
      if (indRes.status === 'fulfilled' && !indRes.value.error) {
        const industries = indRes.value.data?.map(item => item.industry) || [];
        setAvailableIndustries(industries);
      }
      
      // Sub-Industries (will be filtered dynamically when industries are selected)
      if (subIndRes.status === 'fulfilled' && !subIndRes.value.error) {
        const subIndustries = subIndRes.value.data?.map(item => item.sub_industry) || [];
        setAvailableSubIndustries(subIndustries);
      }
      
      // Locations
      if (locRes.status === 'fulfilled' && !locRes.value.error) {
        const locations = locRes.value.data?.map(item => item.location) || [];
        setAvailableLocations(locations);
      }
      
      // Market Segments
      if (msRes.status === 'fulfilled' && !msRes.value.error) {
        const marketSegments = msRes.value.data?.map(item => item.market_segment) || [];
        setAvailableMarketSegments(marketSegments);
      }
      
      // Business Models
      if (bmRes.status === 'fulfilled' && !bmRes.value.error) {
        const businessModels = bmRes.value.data?.map(item => item.business_model) || [];
        setAvailableBusinessModels(businessModels);
      }
      
      setAvailableProvinces(DUTCH_PROVINCES);
      
    } catch (error) {
      logger.error('Error loading filter options:', error);
    }
  };

  // Memoized update function
  const updateField = useCallback((field: keyof AutomationFormState, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  }, []);

  // Load sub-industries based on selected industries - using available_leads approach like database page
  const updateAvailableSubIndustries = useCallback(async () => {
    if (!formData.selectedIndustries.length) {
      setAvailableSubIndustries([]);
      return;
    }
    
    try {
      // Query available_leads view for sub-industries matching selected industries (same as database page)
      const { data, error } = await supabase
        .from('available_leads')
        .select('sub_industry')
        .in('industry', formData.selectedIndustries)
        .not('sub_industry', 'is', null)
        .neq('sub_industry', '')
        .order('sub_industry');
      
      if (!error && data) {
        // Get unique sub-industries
        const uniqueSubIndustries = [...new Set(data.map(item => item.sub_industry).filter(Boolean))];
        setAvailableSubIndustries(uniqueSubIndustries);
        
        // Clear selected sub-industries that are no longer available
        updateField('selectedSubIndustries', 
          formData.selectedSubIndustries.filter(subIndustry => uniqueSubIndustries.includes(subIndustry))
        );
      } else {
        setAvailableSubIndustries([]);
      }
    } catch (err) {
      logger.error('Error fetching sub-industries:', err);
      setAvailableSubIndustries([]);
    }
  }, [formData.selectedIndustries, formData.selectedSubIndustries, updateField]);


  // Auto-load sub-industries when selected industries change
  useEffect(() => {
    updateAvailableSubIndustries();
  }, [updateAvailableSubIndustries]);

  // Lead fetching state - proper state management
  const [matchingLeads, setMatchingLeads] = useState<any[]>([]);
  const [leadCount, setLeadCount] = useState<number>(0);
  const [loadingLeads, setLoadingLeads] = useState(false);
  const [leadsError, setLeadsError] = useState<string | null>(null);

  // Navigation functions
  const nextStep = useCallback(() => {
    if (currentStep < 3) {
      setCurrentStep(prev => prev + 1);
    }
  }, [currentStep]);

  const prevStep = useCallback(() => {
    if (currentStep > 1) {
      setCurrentStep(prev => prev - 1);
    }
  }, [currentStep]);

  // Lead fetching - using TenantContext activeClientId
  const fetchLeads = useCallback(async () => {
    if (!activeClientId || fetchingRef.current) {
      if (!activeClientId) {
        logger.debug('❌ No activeClientId available:', { activeClientId, hasSession: !!session });
        setLeadsError(`Geen client verbinding (clientId: ${activeClientId ? 'heeft waarde' : 'leeg'})`);
      }
      return;
    }

    fetchingRef.current = true;
    
    // Check if any filters are selected
    const hasFilters = (formData.selectedFunctionGroups?.length || 0) > 0 || 
                      (formData.selectedIndustries?.length || 0) > 0 || 
                      (formData.selectedLocations?.length || 0) > 0 || 
                      (formData.selectedSubIndustries?.length || 0) > 0 || 
                      (formData.selectedProvinces?.length || 0) > 0 ||
                      (formData.selectedMarketSegments?.length || 0) > 0 ||
                      (formData.selectedBusinessModels?.length || 0) > 0;
    
    if (!hasFilters) {
      setLeadsError('Selecteer minimaal één filter om leads te zoeken');
      fetchingRef.current = false;
      return;
    }

    setLoadingLeads(true);
    setLeadsError(null);
    
    try {
      // Convert formData to DatabaseFilters format for consistency
      const filters: DatabaseFilters = {
        functionGroup: formData.selectedFunctionGroups?.length ? formData.selectedFunctionGroups : undefined,
        industry: formData.selectedIndustries?.length ? formData.selectedIndustries : undefined,
        subIndustry: formData.selectedSubIndustries?.length ? formData.selectedSubIndustries : undefined,
        location: formData.selectedLocations?.length ? formData.selectedLocations : undefined,
        marketSegment: formData.selectedMarketSegments?.length ? formData.selectedMarketSegments : undefined,
        businessModel: formData.selectedBusinessModels?.length ? formData.selectedBusinessModels : undefined,
        companySize: {
          min: formData.companySize.min,
          max: formData.companySize.max
        }
      };

      // Use single RPC for both data and count
      const rpcParams = buildAvailableLeadsListParams(filters, activeClientId, null, 1, 100); // Use 100 for preview

      // Single call gets both data and total_count
      const { data: leadsResult, error: leadsError } = await supabase.rpc('available_leads_list', rpcParams);

      if (leadsError) throw leadsError;

      const previewLeads = leadsResult || [];
      const totalCount = previewLeads.length > 0 ? previewLeads[0].total_count : 0;

      // RPC now handles priority sorting correctly, no client-side sorting needed
      setMatchingLeads(previewLeads);
      setLeadCount(totalCount);
    } catch (error) {
      logger.error('Error searching leads:', error);
      setLeadsError('Ophalen mislukt, probeer opnieuw');
    } finally {
      setLoadingLeads(false);
      fetchingRef.current = false;
    }
  }, [
    activeClientId, 
    formData.selectedFunctionGroups,
    formData.selectedIndustries,
    formData.selectedSubIndustries,
    formData.selectedLocations,
    formData.selectedProvinces,
    formData.selectedMarketSegments,
    formData.selectedBusinessModels,
    formData.companySize.min,
    formData.companySize.max
  ]);

  // Auto-fetch leads when entering step 3 with active filters
  useEffect(() => {
    if (currentStep === 3 && activeClientId) {
      const hasActiveFilters = (formData.selectedFunctionGroups?.length || 0) > 0 || 
                              (formData.selectedIndustries?.length || 0) > 0 || 
                              (formData.selectedSubIndustries?.length || 0) > 0 || 
                              (formData.selectedLocations?.length || 0) > 0 ||
                              (formData.selectedProvinces?.length || 0) > 0 ||
                              (formData.selectedMarketSegments?.length || 0) > 0 ||
                              (formData.selectedBusinessModels?.length || 0) > 0;
      
      if (hasActiveFilters) {
        fetchLeads();
      } else {
        // Reset if no filters
        setLeadCount(0);
        setMatchingLeads([]);
        setLeadsError(null);
      }
    }
  }, [
    currentStep, 
    activeClientId, 
    formData.selectedFunctionGroups?.length,
    formData.selectedIndustries?.length, 
    formData.selectedSubIndustries?.length,
    formData.selectedLocations?.length,
    formData.selectedProvinces?.length,
    formData.selectedMarketSegments?.length,
    formData.selectedBusinessModels?.length
  ]);

  // Validation
  const canProceedToNext = useMemo(() => {
    switch (currentStep) {
      case 1:
        return formData.name.trim();
      case 2:
        return (formData.selectedFunctionGroups?.length || 0) > 0 || 
               (formData.selectedIndustries?.length || 0) > 0 || 
               (formData.selectedLocations?.length || 0) > 0 ||
               (formData.selectedProvinces?.length || 0) > 0 ||
               (formData.selectedMarketSegments?.length || 0) > 0 ||
               (formData.selectedBusinessModels?.length || 0) > 0;
      case 3:
        return true; // Preview step
      default:
        return false;
    }
  }, [currentStep, formData]);

  const handleSubmit = useCallback(async () => {
    // If we have selected contacts, convert them directly via webhook
    if (selectedContactIds && selectedContactIds.length > 0) {
      setCreatingAutomation(true);
      
      try {
        // Get the selected contacts from the database
        const { data: selectedLeads, error } = await supabase
          .from('available_leads')
          .select('*')
          .in('lead_id', selectedContactIds);
          
        if (error) throw error;
        
        if (!selectedLeads || selectedLeads.length === 0) {
          throw new Error('Geen leads gevonden');
        }
        
        // Send each lead to n8n webhook
        for (const lead of selectedLeads) {
          const webhookData = {
            lead_id: lead.lead_id,
            company_id: lead.company_id,
            client_id: activeClientId,
            first_name: lead.first_name,
            last_name: lead.last_name,
            email: lead.email,
            company_name: lead.company_name,
            job_title: lead.job_title
          };
          
          try {
            const response = await fetch('https://buildrs.app.n8n.cloud/webhook/68cf2609-ce1f-4812-9879-d0287c5d43c1', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify(webhookData)
            });
            
            if (!response.ok) {
              throw new Error(`Webhook failed for ${lead.first_name} ${lead.last_name}`);
            }
          } catch (webhookError) {
            logger.error('Webhook error for lead:', lead, webhookError);
            // Continue with other leads even if one fails
          }
        }
        
        // Show success toast
        const toast = document.createElement('div');
        toast.textContent = `${selectedLeads.length} leads naar automatisering gestuurd`;
        toast.className = 'fixed top-4 right-4 bg-black text-white px-4 py-2 rounded-md shadow-lg z-50 text-sm font-medium';
        document.body.appendChild(toast);
        
        setTimeout(() => {
          if (document.body.contains(toast)) {
            document.body.removeChild(toast);
          }
        }, 3000);
        
        onOpenChange(false);
        
      } catch (error) {
        logger.error('Error converting selected leads:', error);
        
        // Show error toast
        const errorToast = document.createElement('div');
        errorToast.textContent = 'Fout bij converteren van leads';
        errorToast.className = 'fixed top-4 right-4 bg-red-900 text-white px-4 py-2 rounded-md shadow-lg z-50 text-sm font-medium';
        document.body.appendChild(errorToast);
        
        setTimeout(() => {
          if (document.body.contains(errorToast)) {
            document.body.removeChild(errorToast);
          }
        }, 3000);
      } finally {
        setCreatingAutomation(false);
      }
      
      return;
    }
    
    // Smart Conversion activation - simplified approach
    if (!canProceedToNext) return;
    
    setCreatingAutomation(true);
    
    try {
      // Convert formData to SmartConversionFilters
      const filters = {
        functionGroup: formData.selectedFunctionGroups?.length ? formData.selectedFunctionGroups : undefined,
        industry: formData.selectedIndustries?.length ? formData.selectedIndustries : undefined,
        subIndustry: formData.selectedSubIndustries?.length ? formData.selectedSubIndustries : undefined,
        location: formData.selectedLocations?.length ? formData.selectedLocations : undefined,
        marketSegment: formData.selectedMarketSegments?.length ? formData.selectedMarketSegments : undefined,
        businessModel: formData.selectedBusinessModels?.length ? formData.selectedBusinessModels : undefined,
        companySize: formData.companySize
      };
      
      // Save Smart Conversion configuration
      await smartConversionApi.upsertConfig({
        isEnabled: true,
        dailyLeadQuota: formData.dailyLimit,
        filters
      });
      
      // Show success toast
      const toast = document.createElement('div');
      toast.textContent = 'Smart Conversie geactiveerd';
      toast.className = 'fixed top-4 right-4 bg-black text-white px-4 py-2 rounded-md shadow-lg z-50 text-sm font-medium';
      document.body.appendChild(toast);
      
      setTimeout(() => {
        if (document.body.contains(toast)) {
          document.body.removeChild(toast);
        }
      }, 3000);
      
      onOpenChange(false);
      
    } catch (error) {
      logger.error('Error activating Smart Conversion:', error);
      
      // Show error toast
      const errorToast = document.createElement('div');
      errorToast.textContent = 'Fout bij activeren Smart Conversie';
      errorToast.className = 'fixed top-4 right-4 bg-red-900 text-white px-4 py-2 rounded-md shadow-lg z-50 text-sm font-medium';
      document.body.appendChild(errorToast);
      
      setTimeout(() => {
        if (document.body.contains(errorToast)) {
          document.body.removeChild(errorToast);
        }
      }, 3000);
    } finally {
      setCreatingAutomation(false);
    }
  }, [canProceedToNext, selectedContactIds, activeClientId, onOpenChange, formData]);



  const handleClose = () => {
    if (!loading && !creatingAutomation) {
      onOpenChange(false);
    }
  };


  const canProceedStep1 = formData.name.trim();
  const canProceedStep2 = (formData.selectedFunctionGroups?.length || 0) > 0 || 
                          (formData.selectedIndustries?.length || 0) > 0 || 
                          (formData.selectedLocations?.length || 0) > 0 ||
                          (formData.selectedProvinces?.length || 0) > 0 ||
                          (formData.selectedMarketSegments?.length || 0) > 0 ||
                          (formData.selectedBusinessModels?.length || 0) > 0;
  const isFormValid = canProceedStep1 && canProceedStep2 && leadCount > 0;

  // Add Enter key navigation support
  useEnterNavigation({
    currentStep,
    totalSteps: 3,
    onNext: nextStep,
    onSubmit: handleSubmit,
    canProceed: canProceedToNext,
    isLoading: loading || creatingAutomation,
    isOpen: open
  });

  return (
    <>
      <Dialog open={open} onOpenChange={handleClose}>
        <DialogContent className="w-[1000px] max-w-[95vw] max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader className="pb-0">
            {/* Clean Header */}
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                <Zap className="w-5 h-5 text-primary" />
              </div>
              <div>
                <DialogTitle className="text-2xl font-semibold text-foreground">
                  Smart Conversie
                </DialogTitle>
                <DialogDescription className="text-sm text-muted-foreground">
                  Intelligente lead automatisering
                </DialogDescription>
              </div>
            </div>
            
            {/* Step Progress */}
            <div className="flex items-center justify-between border-b border-border pb-6">
              <StepIndicator step={1} label="Setup" completed={currentStep > 1} active={currentStep === 1} />
              <div className="flex-1 h-px bg-border mx-4" />
              <StepIndicator step={2} label="Filters" completed={currentStep > 2} active={currentStep === 2} />
              <div className="flex-1 h-px bg-border mx-4" />
              <StepIndicator step={3} label="Preview" completed={false} active={currentStep === 3} />
            </div>
          </DialogHeader>
          
          <div className="flex-1 overflow-auto p-1">
            {/* Step 1: Automation Setup */}
            {currentStep === 1 && (
              <div className="space-y-8 py-6">
                <div className="text-center space-y-2">
                  <h3 className="text-2xl font-semibold">Automatisering instellen</h3>
                  <p className="text-muted-foreground">Configureer je automatische lead conversie</p>
                </div>
                
                <div className="max-w-md mx-auto space-y-6">
                  <div className="space-y-2">
                    <Label htmlFor="name" className="text-base font-medium">
                      Automatisering Naam *
                    </Label>
                    <Input
                      id="name"
                      placeholder="bijv. Tech Contacten - Daily"
                      value={formData.name}
                      onChange={(e) => updateField('name', e.target.value)}
                      className="h-12 text-lg"
                      disabled={loading}
                    />
                  </div>

                  <div className="space-y-3">
                    <Label htmlFor="dailyLimit" className="text-base font-medium flex items-center gap-2">
                      <Target className="w-4 h-4 text-primary" />
                      Leads per dag
                    </Label>
                    <div className="relative">
                      <Input
                        id="dailyLimit"
                        type="number"
                        min="0"
                        max="100"
                        value={formData.dailyLimit || ''}
                        onChange={(e) => updateField('dailyLimit', e.target.value ? Number(e.target.value) : 0)}
                        placeholder="0"
                        className="h-12 text-lg font-medium text-center bg-gradient-to-r from-background via-background to-primary/5 border-2 border-primary/20 focus:border-primary/50 focus:bg-primary/5 transition-all shadow-sm [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none [-moz-appearance:textfield]"
                        disabled={loading}
                      />
                      <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-sm text-muted-foreground font-medium">
                        leads
                      </div>
                    </div>
                  </div>

                </div>
              </div>
            )}

            {/* Step 2: Filters - Compact Layout */}
            {currentStep === 2 && (
              <div className="space-y-6 py-4">
                <div className="text-center space-y-1">
                  <h3 className="text-xl font-semibold">Zoekfilters instellen</h3>
                </div>

                <div className="max-w-3xl mx-auto space-y-6">
                  {/* Row 1: Functiegroepen (volle breedte) */}
                  <div>
                    <MultiSelectDropdown
                      label="Functiegroepen"
                      placeholder="Selecteer functiegroepen..."
                      icon={Users}
                      options={availableFunctionGroups}
                      selectedValues={formData.selectedFunctionGroups}
                      onSelectionChange={(values) => updateField('selectedFunctionGroups', values)}
                      loading={false}
                    />
                  </div>

                  {/* Row 2: Industrie + Sub-industrie - Consistent with other filters */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <MultiSelectDropdown
                      label="Industrie"
                      placeholder="Selecteer industrieën..."
                      icon={Building}
                      options={availableIndustries}
                      selectedValues={formData.selectedIndustries}
                      onSelectionChange={(values) => updateField('selectedIndustries', values)}
                      loading={false}
                    />

                    <MultiSelectDropdown
                      label="Sub-Industrie"
                      placeholder={!formData.selectedIndustries?.length ? "Selecteer eerst een industrie" : "Selecteer sub-industrieën..."}
                      icon={Briefcase}
                      options={availableSubIndustries}
                      selectedValues={formData.selectedSubIndustries}
                      onSelectionChange={(values) => updateField('selectedSubIndustries', values)}
                      loading={false}
                    />
                  </div>

                  {/* Row 3: Locatie + Provincie */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <MultiSelectDropdown
                      label="Locatie"
                      placeholder="Selecteer locaties..."
                      icon={MapPin}
                      options={availableLocations}
                      selectedValues={formData.selectedLocations}
                      onSelectionChange={(values) => updateField('selectedLocations', values)}
                      loading={false}
                    />

                    <MultiSelectDropdown
                      label="Provincie"
                      placeholder="Selecteer provincies..."
                      icon={Map}
                      options={availableProvinces}
                      selectedValues={formData.selectedProvinces}
                      onSelectionChange={(values) => updateField('selectedProvinces', values)}
                      loading={false}
                    />
                  </div>

                  {/* Row 4: Markt Segment + Business Model */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <MultiSelectDropdown
                      label="Markt Segment"
                      placeholder="Selecteer marktsegmenten..."
                      icon={Target}
                      options={availableMarketSegments}
                      selectedValues={formData.selectedMarketSegments}
                      onSelectionChange={(values) => updateField('selectedMarketSegments', values)}
                      loading={false}
                    />

                    <MultiSelectDropdown
                      label="Business Model"
                      placeholder="Selecteer business modellen..."
                      icon={Briefcase}
                      options={availableBusinessModels}
                      selectedValues={formData.selectedBusinessModels}
                      onSelectionChange={(values) => updateField('selectedBusinessModels', values)}
                      loading={false}
                    />
                  </div>

                  {/* Company Size - Compact */}
                  <CompanySizeSlider
                    min={formData.companySize.min}
                    max={formData.companySize.max}
                    onChange={(min, max) => updateField('companySize', { min, max })}
                  />
                </div>
              </div>
            )}

            {/* Step 3: Preview */}
            {currentStep === 3 && (
              <div className="space-y-8 py-6">
                <div className="text-center space-y-2">
                  <h3 className="text-2xl font-semibold">Voorvertoning configuratie</h3>
                  <p className="text-muted-foreground">Bekijk je automatisering configuratie en geschatte resultaten</p>
                </div>

                <div className="max-w-2xl mx-auto space-y-6">
                  {/* Configuration Summary */}
                  <div className="bg-muted/50 rounded-lg p-6 space-y-4">
                    <h4 className="font-semibold text-lg">Configuratie overzicht</h4>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <span className="text-sm font-medium text-muted-foreground">Naam:</span>
                        <p className="font-medium">{formData.name || 'Niet ingesteld'}</p>
                      </div>
                      
                      <div>
                        <span className="text-sm font-medium text-muted-foreground">Dagelijkse limiet:</span>
                        <p className="font-medium">{formData.dailyLimit} contacten per dag</p>
                      </div>
                      
                      <div>
                        <span className="text-sm font-medium text-muted-foreground">Status:</span>
                        <p className="font-medium text-green-600">Actief na aanmaken</p>
                      </div>
                    </div>
                  </div>

                  {/* Filters Summary */}
                  <div className="bg-muted/50 rounded-lg p-6 space-y-4">
                    <h4 className="font-semibold text-lg">Filter instellingen</h4>
                    
                    <div className="space-y-3">
                      {(formData.selectedFunctionGroups?.length || 0) > 0 && (
                        <div>
                          <span className="text-sm font-medium text-muted-foreground">Functiegroepen:</span>
                          <div className="flex flex-wrap gap-1 mt-1">
                            {(formData.selectedFunctionGroups || []).map(group => (
                              <span key={group} className="bg-primary/10 text-primary px-2 py-1 rounded text-xs">
                                {group}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                      
                      {(formData.selectedIndustries?.length || 0) > 0 && (
                        <div>
                          <span className="text-sm font-medium text-muted-foreground">Industrieën:</span>
                          <div className="flex flex-wrap gap-1 mt-1">
                            {(formData.selectedIndustries || []).map(industry => (
                              <span key={industry} className="bg-primary/10 text-primary px-2 py-1 rounded text-xs">
                                {industry}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                      
                      {(formData.selectedSubIndustries?.length || 0) > 0 && (
                        <div>
                          <span className="text-sm font-medium text-muted-foreground">Sub-Industrieën:</span>
                          <div className="flex flex-wrap gap-1 mt-1">
                            {(formData.selectedSubIndustries || []).map(subIndustry => (
                              <span key={subIndustry} className="bg-primary/10 text-primary px-2 py-1 rounded text-xs">
                                {subIndustry}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                      
                      {(formData.selectedLocations?.length || 0) > 0 && (
                        <div>
                          <span className="text-sm font-medium text-muted-foreground">Steden:</span>
                          <div className="flex flex-wrap gap-1 mt-1">
                            {(formData.selectedLocations || []).map(location => (
                              <span key={location} className="bg-primary/10 text-primary px-2 py-1 rounded text-xs">
                                {location}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                      
                      {(formData.selectedProvinces?.length || 0) > 0 && (
                        <div>
                          <span className="text-sm font-medium text-muted-foreground">Provincies:</span>
                          <div className="flex flex-wrap gap-1 mt-1">
                            {(formData.selectedProvinces || []).map(province => (
                              <span key={province} className="bg-primary/10 text-primary px-2 py-1 rounded text-xs">
                                {province}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {(formData.selectedMarketSegments?.length || 0) > 0 && (
                        <div>
                          <span className="text-sm font-medium text-muted-foreground">Marktsegmenten:</span>
                          <div className="flex flex-wrap gap-1 mt-1">
                            {(formData.selectedMarketSegments || []).map(segment => (
                              <span key={segment} className="bg-primary/10 text-primary px-2 py-1 rounded text-xs">
                                {segment}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {(formData.selectedBusinessModels?.length || 0) > 0 && (
                        <div>
                          <span className="text-sm font-medium text-muted-foreground">Business Modellen:</span>
                          <div className="flex flex-wrap gap-1 mt-1">
                            {(formData.selectedBusinessModels || []).map(model => (
                              <span key={model} className="bg-primary/10 text-primary px-2 py-1 rounded text-xs">
                                {model}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                      
                      <div>
                        <span className="text-sm font-medium text-muted-foreground">Bedrijfsomvang:</span>
                        <p className="text-sm">{formData.companySize.min} - {formData.companySize.max} werknemers</p>
                      </div>
                    </div>
                  </div>

                  {/* Lead Results */}
                  <div className="bg-muted/50 rounded-lg p-6 space-y-4">
                    <div className="flex items-center justify-between">
                      <h4 className="font-semibold text-lg">Beschikbare leads</h4>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={fetchLeads}
                        disabled={loadingLeads || (!(formData.selectedFunctionGroups?.length || 0) && !(formData.selectedIndustries?.length || 0) && !(formData.selectedLocations?.length || 0) && !(formData.selectedSubIndustries?.length || 0) && !(formData.selectedProvinces?.length || 0) && !(formData.selectedMarketSegments?.length || 0) && !(formData.selectedBusinessModels?.length || 0))}
                      >
                        {loadingLeads ? 'Zoeken...' : 'Zoek leads'}
                      </Button>
                    </div>
                    
                    {leadsError && (
                      <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
                        {leadsError}
                      </div>
                    )}
                    
                    <div className="text-center py-4">
                      {loadingLeads ? (
                        <div className="flex items-center justify-center gap-2">
                          <div className="w-4 h-4 animate-spin border-2 border-current border-t-transparent rounded-full" />
                          <span className="text-muted-foreground">Leads ophalen...</span>
                        </div>
                      ) : (
                        <>
                          <div className="text-3xl font-bold text-primary">{leadCount.toLocaleString()}</div>
                          <div className="text-sm text-muted-foreground">leads gevonden met deze filters</div>
                          {leadCount > 0 && formData.dailyLimit > 0 && (
                            <div className="text-xs text-muted-foreground mt-2">
                              Ongeveer {Math.ceil(leadCount / formData.dailyLimit)} dagen aan leads
                            </div>
                          )}
                          {leadCount === 0 && !loadingLeads && (
                            <div className="text-sm text-muted-foreground mt-2">
                              Geen leads gevonden. Probeer andere filters.
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

          </div>

          <DialogFooter className="border-t pt-4 flex justify-between">
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={handleClose}
                disabled={loading || creatingAutomation}
              >
                Sluiten
              </Button>
              {currentStep > 1 && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={prevStep}
                  disabled={loading || creatingAutomation}
                  className="gap-2"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Vorige
                </Button>
              )}
            </div>
            
            <div className="flex gap-2">
              {currentStep < 3 && (
                <Button
                  type="button"
                  onClick={nextStep}
                  disabled={
                    loading || 
                    (currentStep === 1 && !canProceedStep1) ||
                    (currentStep === 2 && !canProceedStep2)
                  }
                  className="gap-2 min-w-[120px]"
                >
                  Volgende
                  <ArrowRight className="w-4 h-4" />
                </Button>
              )}
              
              {currentStep === 3 && (
                <Button
                  type="submit"
                  onClick={handleSubmit}
                  disabled={loading || (!isFormValid && !selectedContactIds?.length) || creatingAutomation}
                  className="min-w-[160px] gap-2 bg-primary hover:bg-primary/90"
                >
                  {creatingAutomation ? (
                    <>
                      <div className="w-4 h-4 animate-spin border-2 border-current border-t-transparent rounded-full" />
                      {selectedContactIds?.length ? 'Converteren...' : 'Activeren...'}
                    </>
                  ) : (
                    <>
                      <Zap className="w-4 h-4" />
                      {selectedContactIds?.length 
                        ? `${selectedContactIds.length} Leads Converteren`
                        : 'Smart Conversie Activeren'
                      }
                    </>
                  )}
                </Button>
              )}
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}