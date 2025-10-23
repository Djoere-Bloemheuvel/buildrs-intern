import { useState, useEffect, useRef } from 'react';
import { supabase } from '../../../services/supabase';
import { tenantService } from '../../../services/tenant';
import { useAuth } from '../../../contexts/AuthContext';
import { useCredits } from '../../../hooks/useCredits';
import { CreditConfirmationDialog } from '../../../components/credits/CreditConfirmationDialog';
import { Button, Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@newbuildrs/ui';
import { Brain, ChevronDown, Search, Building, MapPin, X, Filter } from 'lucide-react';
import { logger } from '@newbuildrs/utils';
import { buildAvailableLeadsListParams } from '../utils/rpc-helpers';
import { DatabaseFilters } from '../types';

// Taxonomy interface for type safety
interface TaxonomyItem {
  id: string;
  name: string;
  slug: string;
  parent_id: string | null;
  type: 'industry' | 'sub_industry';
}

export function DirectConversionModal({
  open,
  onOpenChange,
  selectedContactIds
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  selectedContactIds?: string[];
}) {
  const { session } = useAuth();
  const { refreshAfterUsage } = useCredits();
  
  // Filter state - exact same as SmartConversionModal
  const [selectedFunctionGroups, setSelectedFunctionGroups] = useState<string[]>([]);
  const [selectedIndustries, setSelectedIndustries] = useState<string[]>([]);
  const [selectedSubIndustries, setSelectedSubIndustries] = useState<string[]>([]);
  const [selectedLocations, setSelectedLocations] = useState<string[]>([]);
  const [selectedProvinces, setSelectedProvinces] = useState<string[]>([]);
  const [selectedMarketSegments, setSelectedMarketSegments] = useState<string[]>([]);
  const [selectedBusinessModels, setSelectedBusinessModels] = useState<string[]>([]);
  const [companySize, setCompanySize] = useState({ min: 1, max: 1000 });
  
  // Dropdown states
  const [functionGroupsOpen, setFunctionGroupsOpen] = useState(false);
  const [functionGroupsSearch, setFunctionGroupsSearch] = useState('');
  const [locationsOpen, setLocationsOpen] = useState(false);
  const [locationsSearch, setLocationsSearch] = useState('');
  
  // Refs for dropdowns
  const functionGroupsRef = useRef<HTMLDivElement>(null);
  const locationsRef = useRef<HTMLDivElement>(null);
  
  // Dynamic filter options from API - exact same as SmartConversionModal
  const [availableFunctionGroups, setAvailableFunctionGroups] = useState<string[]>([]);
  const [availableIndustries, setAvailableIndustries] = useState<string[]>([]);
  const [availableLocations, setAvailableLocations] = useState<string[]>([]);
  const [availableSubIndustries, setAvailableSubIndustries] = useState<string[]>([]);
  const [availableProvinces, setAvailableProvinces] = useState<string[]>([]);
  const [availableMarketSegments, setAvailableMarketSegments] = useState<string[]>([]);
  const [availableBusinessModels, setAvailableBusinessModels] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Results state
  const [matchingLeads, setMatchingLeads] = useState<any[]>([]);
  const [leadCount, setLeadCount] = useState<number>(0);
  const [clientId, setClientId] = useState<string>('');
  
  // Conversion state
  const [convertQty, setConvertQty] = useState(0);
  const [convertingBulk, setConvertingBulk] = useState(false);
  const [convertingLeads, setConvertingLeads] = useState<Set<string>>(new Set());
  const [showCreditDialog, setShowCreditDialog] = useState(false);

  // Load available filter options from API
  useEffect(() => {
    if (open && session) {
      loadFilterOptions();
    }
  }, [open, session]);

  // Auto-load sub-industries when selected industries change
  useEffect(() => {
    if (selectedIndustries.length > 0) {
      loadSubIndustries(selectedIndustries);
    } else {
      setAvailableSubIndustries([]);
      setSelectedSubIndustries([]);
    }
  }, [selectedIndustries]);

  // Auto-fetch leads when modal opens with active filters
  useEffect(() => {
    if (open && clientId) {
      const hasActiveFilters = selectedFunctionGroups.length > 0 || 
                              selectedIndustries.length > 0 || 
                              selectedSubIndustries.length > 0 || 
                              selectedLocations.length > 0 ||
                              selectedProvinces.length > 0 ||
                              selectedMarketSegments.length > 0 ||
                              selectedBusinessModels.length > 0;
      
      if (hasActiveFilters) {
        // Debounce auto-fetch to prevent excessive calls
        const timeout = setTimeout(() => {
          searchLeads();
        }, 500);
        
        return () => clearTimeout(timeout);
      } else {
        // Reset results if no filters
        setMatchingLeads([]);
        setLeadCount(0);
        setError(null);
      }
    }
  }, [open, clientId, selectedFunctionGroups, selectedIndustries, selectedSubIndustries, selectedLocations, selectedProvinces, selectedMarketSegments, selectedBusinessModels]);

  // Reset results immediately when filters change (real-time feedback)
  useEffect(() => {
    const hasActiveFilters = selectedFunctionGroups.length > 0 || 
                            selectedIndustries.length > 0 || 
                            selectedSubIndustries.length > 0 || 
                            selectedLocations.length > 0 ||
                            selectedProvinces.length > 0 ||
                            selectedMarketSegments.length > 0 ||
                            selectedBusinessModels.length > 0;
    
    if (!hasActiveFilters && (matchingLeads.length > 0 || leadCount > 0)) {
      // Clear results immediately when all filters are removed
      setMatchingLeads([]);
      setLeadCount(0);
      setError(null);
    }
  }, [selectedFunctionGroups, selectedIndustries, selectedSubIndustries, selectedLocations, selectedProvinces, selectedMarketSegments, selectedBusinessModels, matchingLeads.length, leadCount]);

  // Minimalistic B2B toast system
  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    const toast = document.createElement('div');
    toast.textContent = message;
    toast.className = `fixed top-4 right-4 px-4 py-2 rounded-md shadow-lg z-50 text-sm font-medium transition-opacity ${
      type === 'error' 
        ? 'bg-red-600 text-white' 
        : 'bg-black text-white'
    }`;
    document.body.appendChild(toast);
    
    // Fade out and remove after 3 seconds
    setTimeout(() => {
      toast.style.opacity = '0';
      setTimeout(() => {
        if (document.body.contains(toast)) {
          document.body.removeChild(toast);
        }
      }, 300);
    }, 3000);
  };

  const loadFilterOptions = async () => {
    try {
      const activeClientId = await tenantService.getActiveClientId();
      setClientId(activeClientId);

      // Load all available filter options from available_leads
      const { data: availableLeads } = await supabase
        .from('available_leads')
        .select('function_group, industry, location, company_size, market_segment, business_model');

      // Load taxonomy data for industries and sub-industries
      const { data: taxonomyData } = await supabase
        .from('taxonomy')
        .select('id, name, slug, parent_id, type')
        .order('name');

      if (availableLeads && taxonomyData) {
        const functionGroups = [...new Set(availableLeads.map(lead => lead.function_group).filter(Boolean))];
        const locations = [...new Set(availableLeads.map(lead => lead.location).filter(Boolean))];
        const marketSegments = [...new Set(availableLeads.map(lead => lead.market_segment).filter(Boolean))];
        const businessModels = [...new Set(availableLeads.map(lead => lead.business_model).filter(Boolean))];

        // Get industries from taxonomy (parent items)
        const taxonomyIndustries = taxonomyData
          .filter((item: TaxonomyItem) => item.type === 'industry' && item.parent_id === null)
          .map((item: TaxonomyItem) => item.name);

        // Initialize with all sub-industries (will be filtered dynamically)
        const allSubIndustries = taxonomyData
          .filter((item: TaxonomyItem) => item.type === 'sub_industry' && item.parent_id !== null)
          .map((item: TaxonomyItem) => item.name);

        setAvailableFunctionGroups(functionGroups.sort());
        setAvailableIndustries(taxonomyIndustries.sort());
        setAvailableLocations(locations.sort());
        setAvailableMarketSegments(marketSegments.sort());
        setAvailableBusinessModels(businessModels.sort());
        setAvailableSubIndustries(allSubIndustries.sort());
        
        // Add Dutch provinces
        const DUTCH_PROVINCES = [
          'Noord-Holland', 'Zuid-Holland', 'Utrecht', 'Noord-Brabant', 'Gelderland',
          'Overijssel', 'Limburg', 'Friesland', 'Groningen', 'Drenthe', 'Flevoland', 'Zeeland'
        ];
        setAvailableProvinces(DUTCH_PROVINCES);
      }
    } catch (error) {
      logger.error('Error loading filter options:', error);
    }
  };

  // Load sub-industries based on selected industries
  const loadSubIndustries = async (selectedIndustryNames: string[]) => {
    if (selectedIndustryNames.length === 0) {
      setAvailableSubIndustries([]);
      return;
    }

    try {
      // Get the taxonomy data to find parent-child relationships
      const { data: taxonomyData } = await supabase
        .from('taxonomy')
        .select('id, name, slug, parent_id, type')
        .order('name');

      if (taxonomyData) {
        // Find parent industry IDs based on selected names
        const selectedParentIds = taxonomyData
          .filter((item: TaxonomyItem) => 
            item.type === 'industry' && 
            item.parent_id === null &&
            selectedIndustryNames.includes(item.name)
          )
          .map((item: TaxonomyItem) => item.id);

        // Find sub-industries that belong to selected parents
        const filteredSubIndustries = taxonomyData
          .filter((item: TaxonomyItem) => 
            item.type === 'sub_industry' && 
            item.parent_id !== null &&
            selectedParentIds.includes(item.parent_id)
          )
          .map((item: TaxonomyItem) => item.name);

        setAvailableSubIndustries(filteredSubIndustries.sort());
        
        // Clear selected sub-industries that are no longer available
        setSelectedSubIndustries(prev => 
          prev.filter(subIndustry => filteredSubIndustries.includes(subIndustry))
        );
      }
    } catch (error) {
      logger.error('Error loading sub-industries:', error);
    }
  };

  // Search for matching leads using RPC functions
  const searchLeads = async () => {
    if (!clientId || (!selectedFunctionGroups.length && !selectedIndustries.length && !selectedLocations.length && !selectedSubIndustries.length && !selectedProvinces.length && !selectedMarketSegments.length && !selectedBusinessModels.length)) {
      setError('Selecteer minimaal één filter om te zoeken');
      return;
    }

    setLoading(true);
    setError(null);
    
    try {
      // Convert form state to DatabaseFilters format for consistency
      const filters: DatabaseFilters = {
        functionGroup: selectedFunctionGroups.length > 0 ? selectedFunctionGroups : undefined,
        industry: selectedIndustries.length > 0 ? selectedIndustries : undefined,
        subIndustry: selectedSubIndustries.length > 0 ? selectedSubIndustries : undefined,
        location: selectedLocations.length > 0 ? selectedLocations : undefined,
        marketSegment: selectedMarketSegments.length > 0 ? selectedMarketSegments : undefined,
        businessModel: selectedBusinessModels.length > 0 ? selectedBusinessModels : undefined,
        companySize: {
          min: companySize.min,
          max: companySize.max
        }
      };

      // Use single RPC for both data and count
      const rpcParams = buildAvailableLeadsListParams(filters, clientId, null, 1, 100); // Use 100 for preview

      // Single call gets both data and total_count
      const { data: leadsResult, error: leadsError } = await supabase.rpc('available_leads_list', rpcParams);

      if (leadsError) throw leadsError;

      const previewLeads = leadsResult || [];
      const totalCount = previewLeads.length > 0 ? previewLeads[0].total_count : 0;

      // RPC now handles priority sorting correctly, no client-side sorting needed
      setMatchingLeads(previewLeads);
      setLeadCount(totalCount);
      setConvertQty(Math.min(10, totalCount));
      
      // Show success toast if leads found
      if (totalCount > 0) {
        showToast(`${totalCount} leads gevonden`, 'success');
      }
    } catch (error) {
      logger.error('Error searching leads:', error);
      setError('Ophalen mislukt, probeer opnieuw');
      // Show minimalistic B2B toast
      showToast('Ophalen mislukt, probeer opnieuw', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleBulkConvert = async () => {
    if (convertQty <= 0 || matchingLeads.length === 0) return;
    
    setShowCreditDialog(true);
  };

  const handleConfirmConversion = async () => {
    setConvertingBulk(true);
    try {
      let leadsToConvert: any[] = [];
      
      if (selectedContactIds && selectedContactIds.length > 0) {
        // Convert specific selected contacts - get from contacts table, not available_leads
        const { data: selectedContacts, error } = await supabase
          .from('contacts')
          .select(`
            id,
            first_name,
            last_name,
            email,
            job_title,
            companies!inner(
              id,
              name
            )
          `)
          .in('id', selectedContactIds);
          
        if (error) throw error;
        
        // Transform contacts to match webhook format
        leadsToConvert = (selectedContacts || []).map(contact => ({
          contact_id: contact.id,
          company_id: contact.companies.id,
          first_name: contact.first_name,
          last_name: contact.last_name,
          email: contact.email,
          company_name: contact.companies.name,
          job_title: contact.job_title
        }));
      } else {
        // Convert from search results
        leadsToConvert = matchingLeads.slice(0, convertQty);
      }
      
      // Send each lead to n8n webhook
      for (const lead of leadsToConvert) {
        const webhookData = {
          lead_id: lead.contact_id, // Using contact_id as lead_id
          company_id: lead.company_id,
          client_id: clientId,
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

      await refreshAfterUsage(leadsToConvert.length);
      
      // Show success toast
      showToast(`${leadsToConvert.length} contacten naar automatisering gestuurd`, 'success');
      
      onOpenChange(false);
      
      // Reset state
      setMatchingLeads([]);
      setLeadCount(0);
      setConvertQty(0);
      
    } catch (error) {
      logger.error('Error converting leads:', error);
      setError('Er is een fout opgetreden bij het converteren van contacten');
      showToast('Conversie mislukt, probeer opnieuw', 'error');
    } finally {
      setConvertingBulk(false);
    }
  };

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (functionGroupsRef.current && !functionGroupsRef.current.contains(event.target as Node)) {
        setFunctionGroupsOpen(false);
      }
      if (locationsRef.current && !locationsRef.current.contains(event.target as Node)) {
        setLocationsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredFunctionGroups = availableFunctionGroups.filter(group =>
    group.toLowerCase().includes(functionGroupsSearch.toLowerCase())
  );

  const filteredLocations = availableLocations.filter(location =>
    location.toLowerCase().includes(locationsSearch.toLowerCase())
  );

  // Create a modern multi-select dropdown component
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
      const isSelected = selectedValues.includes(option);
      if (isSelected) {
        onSelectionChange(selectedValues.filter(val => val !== option));
      } else {
        onSelectionChange([...selectedValues, option]);
      }
    };

    const handleRemoveTag = (option: string) => {
      onSelectionChange(selectedValues.filter(val => val !== option));
    };

    useEffect(() => {
      const handleClickOutside = (event: MouseEvent) => {
        if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
          setIsOpen(false);
        }
      };

      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    return (
      <div className="space-y-2">
        <label className="text-sm font-medium text-foreground">{label}</label>
        <div className="relative" ref={dropdownRef}>
          <div 
            className="bg-background rounded-lg p-3 cursor-pointer flex items-center justify-between min-h-[44px] hover:bg-muted/50 transition-colors"
            onClick={() => setIsOpen(!isOpen)}
          >
            <div className="flex items-center gap-2 flex-1">
              <Icon className="w-4 h-4 text-muted-foreground" />
              <div className="flex-1">
                {selectedValues.length > 0 ? (
                  <div className="flex flex-wrap gap-1">
                    {selectedValues.map(value => (
                      <span 
                        key={value} 
                        className="bg-primary/10 text-primary px-2 py-1 rounded text-xs flex items-center gap-1"
                      >
                        {value}
                        <X 
                          className="w-3 h-3 cursor-pointer hover:text-destructive" 
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRemoveTag(value);
                          }}
                        />
                      </span>
                    ))}
                  </div>
                ) : (
                  <span className="text-muted-foreground">{placeholder}</span>
                )}
              </div>
            </div>
            <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${isOpen ? 'rotate-180' : ''}`} />
          </div>
          
          {isOpen && (
            <div className="absolute top-full left-0 right-0 z-50 bg-background rounded-lg shadow-lg mt-1 max-h-60 overflow-hidden">
              {searchable && (
                <div className="p-3 border-b">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <input
                      type="text"
                      placeholder={`Zoek ${label.toLowerCase()}...`}
                      className="w-full pl-9 pr-3 py-2 text-sm bg-background rounded focus:outline-none focus:ring-2 focus:ring-primary"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      onClick={(e) => e.stopPropagation()}
                    />
                  </div>
                </div>
              )}
              <div className="max-h-48 overflow-auto p-1">
                {loading ? (
                  <div className="p-2 text-center text-muted-foreground">Laden...</div>
                ) : filteredOptions.length > 0 ? (
                  filteredOptions.map(option => (
                    <div
                      key={option}
                      className="flex items-center gap-2 p-2 hover:bg-muted rounded cursor-pointer"
                      onClick={() => handleToggleOption(option)}
                    >
                      <input 
                        type="checkbox" 
                        checked={selectedValues.includes(option)}
                        onChange={() => {}} // Handled by div onClick
                        className="rounded"
                      />
                      <span className="text-sm">{option}</span>
                    </div>
                  ))
                ) : (
                  <div className="p-2 text-center text-muted-foreground">Geen opties gevonden</div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="w-[900px] max-w-[95vw] max-h-[95vh] overflow-hidden flex flex-col">
          <DialogHeader className="space-y-1 pb-4">
            <DialogTitle className="flex items-center gap-2 text-xl">
              <Brain className="w-5 h-5 text-primary" />
              Smart Conversie
            </DialogTitle>
            <DialogDescription className="text-muted-foreground">
              Intelligente lead-to-contact automatisering
            </DialogDescription>
          </DialogHeader>
          
          <div className="flex-1 overflow-auto">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left Panel - Filters */}
              <div className="lg:col-span-2 space-y-6">
                <div className="space-y-4">
                  <div className="flex items-center gap-2 pb-2">
                    <Filter className="w-4 h-4 text-primary" />
                    <h3 className="font-semibold text-lg">Zoekfilters</h3>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <MultiSelectDropdown
                      label="Functiegroepen"
                      placeholder="Selecteer functiegroepen..."
                      icon={Building}
                      options={availableFunctionGroups}
                      selectedValues={selectedFunctionGroups}
                      onSelectionChange={setSelectedFunctionGroups}
                      loading={loading}
                    />
                    
                    <MultiSelectDropdown
                      label="Locaties"
                      placeholder="Selecteer locaties..."
                      icon={MapPin}
                      options={availableLocations}
                      selectedValues={selectedLocations}
                      onSelectionChange={setSelectedLocations}
                      loading={loading}
                    />
                  </div>

                  {/* Industries Grid */}
                  <div className="space-y-3">
                    <label className="text-sm font-medium text-foreground">Industries</label>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                      {availableIndustries.map(industry => (
                        <label key={industry} className="flex items-center gap-2 p-3 bg-background rounded-lg hover:bg-muted/50 cursor-pointer transition-colors">
                          <input
                            type="checkbox"
                            checked={selectedIndustries.includes(industry)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedIndustries(prev => [...prev, industry]);
                              } else {
                                setSelectedIndustries(prev => prev.filter(i => i !== industry));
                              }
                            }}
                            className="rounded"
                          />
                          <span className="text-sm">{industry}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* Company Size */}
                  <div className="space-y-3">
                    <label className="text-sm font-medium text-foreground">Bedrijfsomvang (werknemers)</label>
                    <div className="flex items-center gap-4 bg-background p-3 rounded-lg">
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-muted-foreground">Van:</span>
                        <input
                          type="number"
                          value={companySize.min}
                          onChange={(e) => setCompanySize(prev => ({ ...prev, min: Number(e.target.value) }))}
                          className="w-20 px-2 py-1 bg-background rounded text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                          min="1"
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-muted-foreground">Tot:</span>
                        <input
                          type="number"
                          value={companySize.max}
                          onChange={(e) => setCompanySize(prev => ({ ...prev, max: Number(e.target.value) }))}
                          className="w-20 px-2 py-1 bg-background rounded text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                          min="1"
                        />
                      </div>
                    </div>
                  </div>

                  <Button 
                    onClick={searchLeads} 
                    disabled={loading || (!selectedFunctionGroups.length && !selectedIndustries.length && !selectedSubIndustries.length && !selectedLocations.length)} 
                    className="w-full h-11"
                    size="lg"
                  >
                    {loading ? 'Zoeken...' : 'Zoek Leads'}
                  </Button>
                </div>
              </div>

              {/* Right Panel - Results & Actions */}
              <div className="space-y-4">
                <div className="bg-muted/30 p-4 rounded-lg">
                  <h4 className="font-medium mb-3">Resultaten</h4>

                  {error && (
                    <div className="text-destructive text-sm bg-destructive/10 p-2 rounded">{error}</div>
                  )}

                  {leadCount > 0 ? (
                    <div className="space-y-4">
                      <div className="text-center p-4 bg-primary/5 rounded-lg">
                        <div className="text-2xl font-bold text-primary">{leadCount}</div>
                        <div className="text-sm text-muted-foreground">leads gevonden</div>
                      </div>
                      
                      <div className="space-y-3">
                        <label className="text-sm font-medium">Aantal converteren</label>
                        <input
                          type="number"
                          value={convertQty}
                          onChange={(e) => setConvertQty(Math.min(Number(e.target.value), leadCount))}
                          className="w-full px-3 py-2 bg-background rounded focus:outline-none focus:ring-2 focus:ring-primary"
                          min="1"
                          max={leadCount}
                        />
                        
                        <Button 
                          onClick={handleBulkConvert}
                          disabled={loading || convertingBulk || convertQty <= 0 || leadCount === 0}
                          className="w-full"
                          size="lg"
                        >
                          {convertingBulk ? 'Converteren...' : `${convertQty} Leads Converteren`}
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center p-6 text-muted-foreground">
                      <Brain className="w-8 h-8 mx-auto mb-2 opacity-50" />
                      <p className="text-sm">Geen leads gevonden</p>
                      <p className="text-xs">Pas je filters aan</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <CreditConfirmationDialog
        open={showCreditDialog}
        onOpenChange={setShowCreditDialog}
        creditsRequired={convertQty}
        action="lead conversie"
        onConfirm={handleConfirmConversion}
      />
    </>
  );
}