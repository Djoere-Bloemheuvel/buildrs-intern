import { useState, useEffect, useRef, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  Button, 
  Input, 
  Label, 
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@newbuildrs/ui';
import { 
  ArrowLeft, 
  Save, 
  Play, 
  Pause, 
  Users,
  Mail,
  Settings,
  BarChart3,
  Briefcase,
  Building,
  ChevronDown,
  Search,
  Filter,
  X,
  MapPin,
  Map,
  CheckCircle
} from 'lucide-react';
import { useTenant } from '../../../contexts/TenantContext';
import { supabase } from '../../../services/supabase';
import { CampaignService } from '../services/campaignService';
import { buildAvailableLeadsListParams } from '../../database/utils/rpc-helpers';
import { useSegments } from '../../segments/hooks/useSegments';
import { useCombinedSegmentCount } from '../hooks/useCombinedSegmentCount';
import { useCombinedSegmentCountExcludingCampaign } from '../hooks/useCombinedSegmentCountExcludingCampaign';
import { SegmentSelector } from '../components/SegmentSelector';
import { LeadAllocationCard } from '../components/LeadAllocationCard';
import type { SegmentWithUsage } from '../../segments/types/segments.types';

// Sub-industries mapping (from NewCampaignModal)
const SUB_INDUSTRIES: Record<string, string[]> = {
  'Technology': ['Software Development', 'AI/ML', 'Cybersecurity', 'Cloud Services'],
  'Fintech': ['Payment Processing', 'Digital Banking', 'Cryptocurrency', 'InsurTech'],
  'E-commerce': ['Marketplace', 'B2B Commerce', 'Retail Tech', 'Logistics'],
  'SaaS': ['CRM', 'HR Tech', 'Marketing Tech', 'Analytics'],
  'Healthcare': ['HealthTech', 'MedTech', 'Digital Health', 'Pharma'],
  'Education': ['EdTech', 'Online Learning', 'University', 'Training'],
  'Manufacturing': ['Industrial', 'Automotive', 'Electronics', 'Consumer Goods'],
  'Consulting': ['Strategy', 'IT Consulting', 'Management', 'Digital Transformation']
};

// MultiSelectDropdown Component (exact copy from NewCampaignModal)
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
    const newSelection = selectedValues.includes(option)
      ? selectedValues.filter(v => v !== option)
      : [...selectedValues, option];
    onSelectionChange(newSelection);
  };

  const removeSelection = (option: string) => {
    onSelectionChange(selectedValues.filter(v => v !== option));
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
      {selectedValues.length > 0 && (
        <div className="flex flex-wrap gap-2 p-3 bg-muted/30 rounded-lg border">
          {selectedValues.map(value => (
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
            <span className={selectedValues.length > 0 ? 'text-foreground' : 'text-muted-foreground'}>
              {selectedValues.length > 0 
                ? `${selectedValues.length} ${selectedValues.length === 1 ? 'optie' : 'opties'} geselecteerd`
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
                    placeholder="Zoeken..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-3 py-2 bg-background border border-border rounded focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>
              </div>
            )}
            
            <div className="max-h-60 overflow-y-auto">
              {filteredOptions.length === 0 ? (
                <div className="p-3 text-center text-muted-foreground text-sm">
                  Geen opties gevonden
                </div>
              ) : (
                filteredOptions.map(option => (
                  <div
                    key={option}
                    onClick={() => handleToggleOption(option)}
                    className="flex items-center gap-3 p-3 hover:bg-muted cursor-pointer transition-colors"
                  >
                    <div className={`w-4 h-4 border rounded flex items-center justify-center ${
                      selectedValues.includes(option) 
                        ? 'bg-primary border-primary text-primary-foreground' 
                        : 'border-border'
                    }`}>
                      {selectedValues.includes(option) && <CheckCircle className="w-3 h-3" />}
                    </div>
                    <span className="text-sm">{option}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

interface CampaignData {
  id: string;
  name: string;
  status: string;
  priority: number;
  channel: string;
  audience_filter: any;
  segment_ids: string[];
  subject_a: string;
  subject_b: string | null;
  subject_c: string | null;
  email_a: string;
  email_b: string | null;
  email_c: string | null;
  created_at: string;
}

export function CampaignEditor() {
  const { campaignId } = useParams<{ campaignId: string }>();
  const navigate = useNavigate();
  const { activeClientId } = useTenant();
  
  const [campaign, setCampaign] = useState<CampaignData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'audience' | 'content'>('overview');
  const [audienceCount, setAudienceCount] = useState<number>(0);
  const [countLoading, setCountLoading] = useState(false);
  
  // Segment-related state
  const [selectedSegments, setSelectedSegments] = useState<SegmentWithUsage[]>([]);
  const [editingSegments, setEditingSegments] = useState(false);
  
  // Load available segments
  const { 
    segments: availableSegments, 
    isLoading: segmentsLoading,
    refreshSegments 
  } = useSegments(activeClientId || '');
  
  // Combined segment count for selected segments excluding already assigned campaign contacts
  const { 
    count: combinedSegmentCount, 
    isLoading: isLoadingSegmentCount,
    refresh: refreshSegmentCount 
  } = useCombinedSegmentCountExcludingCampaign(selectedSegments, campaignId || null, activeClientId || null);
  
  // Content tab state
  const [activeVariant, setActiveVariant] = useState<'A' | 'B'>('A');
  const [activeFollowUp, setActiveFollowUp] = useState<'initial' | 'followup1'>('initial');
  
  // Audience filter state (for editing)
  const [editingFilters, setEditingFilters] = useState(false);
  const [filterState, setFilterState] = useState({
    functionGroups: [] as string[],
    industries: [] as string[],
    subIndustries: [] as string[],
    locations: [] as string[],
    provinces: [] as string[],
    marketSegments: [] as string[],
    businessModels: [] as string[],
    companySize: { min: '', max: '' }
  });
  
  // Filter options from API (same as NewCampaignModal)
  const [availableFunctionGroups, setAvailableFunctionGroups] = useState<string[]>([]);
  const [availableIndustries, setAvailableIndustries] = useState<string[]>([]);
  const [availableLocations, setAvailableLocations] = useState<string[]>([]);
  const [availableProvinces, setAvailableProvinces] = useState<string[]>([]);
  const [availableSubIndustries, setAvailableSubIndustries] = useState<string[]>([]);
  const [availableMarketSegments, setAvailableMarketSegments] = useState<string[]>([]);
  const [availableBusinessModels, setAvailableBusinessModels] = useState<string[]>([]);
  const [filterLeadCount, setFilterLeadCount] = useState<number>(0);
  const [loadingFilters, setLoadingFilters] = useState(false);
  const [loadingFilterLeadCount, setLoadingFilterLeadCount] = useState(false);

  // Load campaign data
  useEffect(() => {
    if (campaignId && activeClientId) {
      loadCampaign();
    }
  }, [campaignId, activeClientId]);

  // Initialize selected segments from campaign data
  useEffect(() => {
    if (campaign?.segment_ids && availableSegments.length > 0) {
      const matchingSegments = availableSegments.filter(segment => 
        campaign.segment_ids.includes(segment.id)
      );
      setSelectedSegments(matchingSegments);
    } else if (campaign && (!campaign.segment_ids || campaign.segment_ids.length === 0)) {
      // Campaign has no segments selected
      setSelectedSegments([]);
    }
  }, [campaign?.segment_ids, availableSegments]);

  // Load audience count when audience tab is active
  useEffect(() => {
    if (activeTab === 'audience' && campaign?.audience_filter && activeClientId) {
      calculateAudienceCount();
    }
  }, [activeTab, campaign?.audience_filter, activeClientId]);

  // Initialize filter state from campaign data when starting to edit
  useEffect(() => {
    if (editingFilters && campaign?.audience_filter) {
      const filter = campaign.audience_filter;
      setFilterState({
        functionGroups: filter.functionGroup || [],
        industries: filter.industry || [],
        subIndustries: filter.subIndustry || [],
        locations: filter.location || [],
        provinces: filter.province || [],
        marketSegments: filter.marketSegment || [],
        businessModels: filter.businessModel || [],
        companySize: {
          min: filter.companySize?.min?.toString() || '',
          max: filter.companySize?.max?.toString() || ''
        }
      });
      loadFilterOptions();
    }
  }, [editingFilters, campaign?.audience_filter]);

  const loadCampaign = async () => {
    if (!activeClientId || !campaignId) return;
    
    try {
      setLoading(true);
      setError(null);
      
      const { data, error } = await supabase
        .from('campaigns')
        .select('*')
        .eq('id', campaignId)
        .eq('client_id', activeClientId)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          setError('Campagne niet gevonden');
          showToast('Campagne niet gevonden', 'error');
          setTimeout(() => navigate('/lead-engine'), 2000);
          return;
        }
        throw error;
      }
      
      setCampaign(data);
    } catch (error: any) {
      console.error('Error loading campaign:', error);
      const errorMessage = error.message || 'Er is een fout opgetreden bij het laden van de campagne';
      setError(errorMessage);
      showToast(errorMessage, 'error');
      setTimeout(() => navigate('/lead-engine'), 3000);
    } finally {
      setLoading(false);
    }
  };

  const calculateAudienceCount = async () => {
    if (!campaign?.audience_filter || !activeClientId) return;
    
    try {
      setCountLoading(true);
      
      const rpcParams = buildAvailableLeadsListParams(
        campaign.audience_filter,
        activeClientId,
        null, // no search
        1,
        1 // just get count, not actual data
      );

      const { data, error } = await supabase.rpc('available_leads_list', rpcParams);
      
      if (error) throw error;
      
      const count = data && data.length > 0 ? data[0].total_count : 0;
      setAudienceCount(count);
    } catch (error) {
      console.error('Error calculating audience count:', error);
      setAudienceCount(0);
    } finally {
      setCountLoading(false);
    }
  };

  const saveCampaign = async (updates: Partial<CampaignData>) => {
    if (!campaign || !activeClientId) return;
    
    try {
      setSaving(true);
      setError(null);
      
      const { error } = await supabase
        .from('campaigns')
        .update(updates)
        .eq('id', campaign.id)
        .eq('client_id', activeClientId);

      if (error) throw error;
      
      setCampaign(prev => prev ? { ...prev, ...updates } : null);
      
      // Show success toast
      showToast('Campagne opgeslagen', 'success');
      
    } catch (error: any) {
      console.error('Error saving campaign:', error);
      const errorMessage = error.message || 'Er is een fout opgetreden bij het opslaan';
      setError(errorMessage);
      showToast(errorMessage, 'error');
    } finally {
      setSaving(false);
    }
  };

  // Enhanced toast implementation
  const showToast = (message: string, type: 'success' | 'error' | 'warning' = 'success') => {
    const toast = document.createElement('div');
    toast.textContent = message;
    
    const bgColor = type === 'success' ? 'bg-green-600' : 
                   type === 'warning' ? 'bg-orange-600' : 'bg-red-600';
    
    toast.className = `fixed top-4 right-4 ${bgColor} text-white px-4 py-3 rounded-md shadow-lg z-50 text-sm font-medium max-w-md`;
    document.body.appendChild(toast);
    
    setTimeout(() => {
      if (document.body.contains(toast)) {
        document.body.removeChild(toast);
      }
    }, 4000);
  };

  const toggleCampaignStatus = async () => {
    if (!campaign || !activeClientId) return;
    
    try {
      setSaving(true);
      setError(null);
      
      // Use the enhanced toggle method from CampaignService
      const result = await CampaignService.toggleCampaignStatus(campaign.id, activeClientId);
      
      if (!result.success) {
        setError(result.message);
        showToast(result.message, 'error');
        return;
      }

      // Update local campaign state
      if (result.campaign) {
        setCampaign(result.campaign);
      }
      
      showToast(result.message, 'success');
      
    } catch (error: any) {
      console.error('Error toggling campaign status:', error);
      const errorMessage = error.message || 'Er is een fout opgetreden';
      setError(errorMessage);
      showToast(errorMessage, 'error');
    } finally {
      setSaving(false);
    }
  };

  // Load available filter options using same RPC functions as NewCampaignModal
  const loadFilterOptions = async () => {
    try {
      setLoadingFilters(true);
      
      // Use same RPC functions as NewCampaignModal for consistency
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
      
    } catch (error) {
      console.error('Error loading filter options:', error);
    } finally {
      setLoadingFilters(false);
    }
  };

  // Update available sub-industries based on selected industries (same as NewCampaignModal)
  const updateAvailableSubIndustries = async () => {
    if (!filterState.industries.length) {
      setAvailableSubIndustries([]);
      return;
    }
    
    try {
      // Query available_leads view for sub-industries matching selected industries
      const { data, error } = await supabase
        .from('available_leads')
        .select('sub_industry')
        .in('industry', filterState.industries)
        .not('sub_industry', 'is', null)
        .neq('sub_industry', '')
        .order('sub_industry');
      
      if (!error && data) {
        // Get unique sub-industries
        const uniqueSubIndustries = [...new Set(data.map(item => item.sub_industry).filter(Boolean))];
        setAvailableSubIndustries(uniqueSubIndustries);
        
        // Clear selected sub-industries that are no longer available
        setFilterState(prev => ({
          ...prev,
          subIndustries: prev.subIndustries.filter(subIndustry => uniqueSubIndustries.includes(subIndustry))
        }));
      } else {
        setAvailableSubIndustries([]);
      }
    } catch (err) {
      console.error('Error fetching sub-industries:', err);
      setAvailableSubIndustries([]);
    }
  };

  // Auto-update sub-industries when industries change
  useEffect(() => {
    if (editingFilters) {
      updateAvailableSubIndustries();
    }
  }, [filterState.industries, editingFilters]);

  // Real-time lead count calculation for filters (same as NewCampaignModal)
  const calculateFilterLeadCount = async () => {
    if (!activeClientId || (
      !filterState.functionGroups.length && 
      !filterState.industries.length && 
      !filterState.subIndustries.length && 
      !filterState.locations.length &&
      !filterState.provinces.length &&
      !filterState.marketSegments.length &&
      !filterState.businessModels.length
    )) {
      setFilterLeadCount(0);
      return;
    }

    setLoadingFilterLeadCount(true);
    
    try {
      const { data: countResult } = await supabase.rpc('count_available_leads', {
        target_client_id: activeClientId,
        q: null,
        verified: null,
        function_groups: filterState.functionGroups.length > 0 ? filterState.functionGroups : null,
        industries: filterState.industries.length > 0 ? filterState.industries : null,
        sub_industries: filterState.subIndustries.length > 0 ? filterState.subIndustries : null,
        locations: filterState.locations.length > 0 ? filterState.locations : null,
        market_segments: filterState.marketSegments.length > 0 ? filterState.marketSegments : null,
        business_models: filterState.businessModels.length > 0 ? filterState.businessModels : null,
        company_size_min: filterState.companySize.min ? Number(filterState.companySize.min) : null,
        company_size_max: filterState.companySize.max ? Number(filterState.companySize.max) : null
      });

      const totalCount = countResult?.[0]?.total || 0;
      setFilterLeadCount(totalCount);
    } catch (error) {
      console.error('Error calculating filter lead count:', error);
      setFilterLeadCount(0);
    } finally {
      setLoadingFilterLeadCount(false);
    }
  };

  // Create stable filter dependency string to prevent array size change errors
  const filtersDep = useMemo(() => [
    filterState.functionGroups.join('|'),
    filterState.industries.join('|'),
    filterState.subIndustries.join('|'),
    filterState.locations.join('|'),
    filterState.provinces.join('|'),
    filterState.marketSegments.join('|'),
    filterState.businessModels.join('|'),
    `${filterState.companySize.min}-${filterState.companySize.max}`
  ].join('::'), [
    filterState.functionGroups, filterState.industries, filterState.subIndustries,
    filterState.locations, filterState.provinces, filterState.marketSegments, 
    filterState.businessModels, filterState.companySize.min, filterState.companySize.max
  ]);

  // Auto-calculate leads when filters change (debounced)
  useEffect(() => {
    if (editingFilters && activeClientId) {
      // Debounce the calculation to prevent excessive API calls
      const timeout = setTimeout(() => {
        calculateFilterLeadCount();
      }, 500);
      
      return () => clearTimeout(timeout);
    }
  }, [editingFilters, activeClientId, filtersDep]);

  // Save segment changes to campaign
  const saveSegmentChanges = async () => {
    if (!campaign || !activeClientId) return;
    
    try {
      setSaving(true);
      
      // Get segment IDs
      const segmentIds = selectedSegments.map(s => s.id);
      
      // Use the database function to combine segment filters
      let combinedFilters = null;
      if (segmentIds.length > 0) {
        const { data, error } = await supabase.rpc('get_combined_segment_filters', {
          segment_id_array: segmentIds
        });
        
        if (error) {
          console.error('Error getting combined filters:', error);
        } else {
          combinedFilters = data;
        }
      }
      
      // Save both segment_ids and audience_filter
      await saveCampaign({ 
        segment_ids: segmentIds,
        audience_filter: combinedFilters 
      });
      
      setEditingSegments(false);
      
      // Refresh segment count
      refreshSegmentCount();
      
    } catch (error) {
      console.error('Error saving segment changes:', error);
    } finally {
      setSaving(false);
    }
  };

  // Save filter changes to campaign (legacy - keep for backward compatibility)
  const saveFilterChanges = async () => {
    if (!campaign) return;
    
    // Build audience filter object
    const audienceFilter: any = {};
    
    if (filterState.functionGroups.length > 0) audienceFilter.functionGroup = filterState.functionGroups;
    if (filterState.industries.length > 0) audienceFilter.industry = filterState.industries;
    if (filterState.subIndustries.length > 0) audienceFilter.subIndustry = filterState.subIndustries;
    if (filterState.locations.length > 0) audienceFilter.location = filterState.locations;
    if (filterState.provinces.length > 0) audienceFilter.province = filterState.provinces;
    if (filterState.marketSegments.length > 0) audienceFilter.marketSegment = filterState.marketSegments;
    if (filterState.businessModels.length > 0) audienceFilter.businessModel = filterState.businessModels;
    
    // Only add companySize if min or max is specified
    if (filterState.companySize.min || filterState.companySize.max) {
      audienceFilter.companySize = {
        ...(filterState.companySize.min && { min: parseInt(filterState.companySize.min) }),
        ...(filterState.companySize.max && { max: parseInt(filterState.companySize.max) })
      };
    }
    
    const finalFilter = Object.keys(audienceFilter).length > 0 ? audienceFilter : null;
    
    await saveCampaign({ audience_filter: finalFilter });
    setEditingFilters(false);
    
    // Recalculate audience count with new filters
    setTimeout(() => {
      calculateAudienceCount();
    }, 100);
  };

  // Lead count display with loading state (for filter editing)
  const displayFilterLeadCount = () => {
    if (loadingFilterLeadCount) {
      return 'Berekenen...';
    }
    if (filterLeadCount === 0 && (
      filterState.functionGroups.length > 0 || 
      filterState.industries.length > 0 || 
      filterState.locations.length > 0 ||
      filterState.provinces.length > 0 ||
      filterState.marketSegments.length > 0 ||
      filterState.businessModels.length > 0
    )) {
      return '0 leads gevonden';
    }
    if (filterLeadCount > 0) {
      return `${filterLeadCount} leads beschikbaar`;
    }
    return 'Selecteer filters om leads te tellen';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin border-2 border-primary border-t-transparent rounded-full h-8 w-8"></div>
      </div>
    );
  }

  if (!campaign) {
    return (
      <div className="text-center py-12">
        <h3 className="text-lg font-medium mb-2">Campagne niet gevonden</h3>
        <Button onClick={() => navigate('/lead-engine')} variant="outline">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Terug naar overzicht
        </Button>
      </div>
    );
  }

  const tabs = [
    { id: 'overview', label: 'Overzicht', icon: Settings },
    { id: 'audience', label: 'Doelgroep', icon: Users },
    { id: 'content', label: 'Content', icon: Mail },
  ] as const;

  return (
    <div className="space-y-6">
      {/* Error Banner */}
      {error && (
        <div className="bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800/50 rounded-lg p-4">
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 text-red-600 dark:text-red-400">
              <svg fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
            </div>
            <span className="text-sm font-medium text-red-800 dark:text-red-200">{error}</span>
            <button
              onClick={() => setError(null)}
              className="ml-auto text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-200"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button 
            onClick={() => navigate('/lead-engine')} 
            variant="ghost" 
            size="sm"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Terug
          </Button>
          <div>
            <h1 className="text-2xl font-bold">{campaign.name}</h1>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <Button
            onClick={toggleCampaignStatus}
            variant={campaign.status === 'running' ? 'destructive' : 'default'}
            size="sm"
            disabled={saving}
          >
            {campaign.status === 'running' ? (
              <>
                <Pause className="w-4 h-4 mr-2" />
                Pauzeren
              </>
            ) : (
              <>
                <Play className="w-4 h-4 mr-2" />
                Starten
              </>
            )}
          </Button>
          
          <Button onClick={() => saveCampaign({})} size="sm" disabled={saving}>
            <Save className="w-4 h-4 mr-2" />
            {saving ? 'Opslaan...' : 'Opslaan'}
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b">
        <nav className="flex space-x-8">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 py-2 px-1 border-b-2 font-medium text-sm transition-colors ${
                  activeTab === tab.id
                    ? 'border-primary text-primary'
                    : 'border-transparent text-muted-foreground hover:text-foreground'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Tab Content */}
      <div className="space-y-6">
        {activeTab === 'overview' && (
          <Card>
            <CardHeader>
              <CardTitle>Campagne Instellingen</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="name">Naam</Label>
                <Input
                  id="name"
                  value={campaign.name}
                  onChange={(e) => setCampaign(prev => prev ? { ...prev, name: e.target.value } : null)}
                  onBlur={() => saveCampaign({ name: campaign.name })}
                  disabled={saving}
                  className={saving ? 'opacity-60' : ''}
                />
              </div>
              
              <div className="space-y-3">
                <Label>Prioriteit</Label>
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      setCampaign(prev => prev ? { ...prev, priority: 3 } : null);
                      saveCampaign({ priority: 3 });
                    }}
                    disabled={saving}
                    className={`flex-1 px-4 py-2 text-sm font-medium rounded-md border transition-colors ${
                      campaign.priority === 3
                        ? 'bg-red-50 border-red-200 text-red-700 dark:bg-red-950/20 dark:border-red-800 dark:text-red-300'
                        : 'bg-background border-border text-muted-foreground hover:bg-muted'
                    } ${saving ? 'opacity-60 cursor-not-allowed' : ''}`}
                  >
                    High
                  </button>
                  <button
                    onClick={() => {
                      setCampaign(prev => prev ? { ...prev, priority: 2 } : null);
                      saveCampaign({ priority: 2 });
                    }}
                    disabled={saving}
                    className={`flex-1 px-4 py-2 text-sm font-medium rounded-md border transition-colors ${
                      campaign.priority === 2
                        ? 'bg-amber-50 border-amber-200 text-amber-700 dark:bg-amber-950/20 dark:border-amber-800 dark:text-amber-300'
                        : 'bg-background border-border text-muted-foreground hover:bg-muted'
                    } ${saving ? 'opacity-60 cursor-not-allowed' : ''}`}
                  >
                    Medium
                  </button>
                  <button
                    onClick={() => {
                      setCampaign(prev => prev ? { ...prev, priority: 1 } : null);
                      saveCampaign({ priority: 1 });
                    }}
                    disabled={saving}
                    className={`flex-1 px-4 py-2 text-sm font-medium rounded-md border transition-colors ${
                      campaign.priority === 1
                        ? 'bg-green-50 border-green-200 text-green-700 dark:bg-green-950/20 dark:border-green-800 dark:text-green-300'
                        : 'bg-background border-border text-muted-foreground hover:bg-muted'
                    } ${saving ? 'opacity-60 cursor-not-allowed' : ''}`}
                  >
                    Low
                  </button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {activeTab === 'audience' && (
          <div className="space-y-6">
            {/* Header with total count */}
            <div className="bg-background border border-border rounded-lg p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-2 bg-muted rounded-lg">
                    <Users className="w-5 h-5 text-muted-foreground" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-foreground">Doelgroep</h3>
                    <p className="text-sm text-muted-foreground">
                      Beheer je campagne doelgroep via segmenten
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold text-foreground">
                    {isLoadingSegmentCount ? (
                      <div className="animate-pulse bg-muted h-8 w-24 rounded"></div>
                    ) : (
                      combinedSegmentCount.toLocaleString('nl-NL')
                    )}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    beschikbare leads
                  </div>
                </div>
              </div>
            </div>

            {/* Segments Section */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <Filter className="w-5 h-5" />
                      Geselecteerde Segmenten
                    </CardTitle>
                    <p className="text-sm text-muted-foreground mt-1">
                      {selectedSegments.length > 0 
                        ? `${selectedSegments.length} segment${selectedSegments.length > 1 ? 'en' : ''} geselecteerd`
                        : 'Geen segmenten geselecteerd'
                      }
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {editingSegments && (
                      <Button
                        onClick={() => {
                          setEditingSegments(false);
                          // Reset selected segments to what's saved in campaign
                          if (campaign?.segment_ids && availableSegments.length > 0) {
                            const matchingSegments = availableSegments.filter(segment => 
                              campaign.segment_ids.includes(segment.id)
                            );
                            setSelectedSegments(matchingSegments);
                          } else {
                            setSelectedSegments([]);
                          }
                        }}
                        variant="outline"
                        size="sm"
                        disabled={saving}
                      >
                        <X className="w-4 h-4 mr-1" />
                        Annuleren
                      </Button>
                    )}
                    <Button
                      onClick={() => editingSegments ? saveSegmentChanges() : setEditingSegments(true)}
                      variant={editingSegments ? "default" : "outline"}
                      size="sm"
                      disabled={saving}
                    >
                      {editingSegments ? (
                        saving ? (
                          <>
                            <div className="animate-spin border-2 border-current border-t-transparent rounded-full h-4 w-4 mr-2" />
                            Opslaan...
                          </>
                        ) : (
                          <>
                            <CheckCircle className="w-4 h-4 mr-1" />
                            Opslaan
                          </>
                        )
                      ) : (
                        <>
                          <Settings className="w-4 h-4 mr-1" />
                          Bewerken
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {!editingSegments ? (
                  selectedSegments.length > 0 ? (
                    <div className="space-y-4">
                      {/* Segment Cards */}
                      <div className="grid gap-4">
                        {selectedSegments.map((segment, index) => (
                          <div 
                            key={segment.id} 
                            className="group relative p-4 border border-border rounded-lg bg-background hover:bg-muted/50 transition-colors duration-200"
                          >
                            <div className="flex items-start justify-between">
                              <div className="flex-1">
                                <div className="flex items-center gap-3 mb-2">
                                  <div className="w-6 h-6 bg-muted rounded flex items-center justify-center text-muted-foreground text-xs font-medium">
                                    {index + 1}
                                  </div>
                                  <h4 className="font-semibold text-foreground">{segment.name}</h4>
                                </div>
                                {segment.description && (
                                  <p className="text-sm text-muted-foreground mb-3 ml-9">
                                    {segment.description}
                                  </p>
                                )}
                                
                                {/* Stats */}
                                <div className="flex items-center gap-6 ml-9">
                                  <div className="flex items-center gap-2">
                                    <Users className="w-4 h-4 text-muted-foreground" />
                                    <span className="text-sm text-muted-foreground">
                                      {segment.lead_count.toLocaleString('nl-NL')} leads
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <BarChart3 className="w-4 h-4 text-muted-foreground" />
                                    <span className="text-sm text-muted-foreground">
                                      {segment.usage_stats?.total_campaigns || 0} campagnes
                                    </span>
                                  </div>
                                </div>
                              </div>
                              
                              {/* Lead Count Badge */}
                              <div className="text-right">
                                <div className="inline-flex items-center px-3 py-1.5 bg-muted text-foreground rounded text-sm font-medium">
                                  {segment.lead_count.toLocaleString('nl-NL')}
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                      
                      {/* Summary Card */}
                      <div className="bg-muted/50 border border-border rounded-lg p-6">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-4">
                            <div className="p-2 bg-background border border-border rounded-lg">
                              <CheckCircle className="w-5 h-5 text-muted-foreground" />
                            </div>
                            <div>
                              <h4 className="font-semibold text-foreground">Totaal Bereik</h4>
                              <p className="text-sm text-muted-foreground">
                                Unieke leads uit alle geselecteerde segmenten
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-3xl font-bold text-foreground">
                              {isLoadingSegmentCount ? (
                                <div className="animate-pulse bg-muted h-9 w-20 rounded"></div>
                              ) : (
                                combinedSegmentCount.toLocaleString('nl-NL')
                              )}
                            </div>
                            <div className="text-sm text-muted-foreground">
                              totale leads
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Lead Allocation Card */}
                      <LeadAllocationCard
                        campaignId={campaign.id}
                        campaignName={campaign.name}
                        availableLeadsInSegments={combinedSegmentCount}
                        selectedSegmentIds={selectedSegments.map(s => s.id)}
                        onAllocationComplete={(allocatedCount) => {
                          console.log(`Allocated ${allocatedCount} leads to campaign`);
                          // Optionally refresh campaign data or show success message
                        }}
                      />
                    </div>
                  ) : (
                    <div className="text-center py-12">
                      <div className="w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Users className="w-8 h-8 text-muted-foreground" />
                      </div>
                      <h4 className="font-semibold text-foreground mb-2">Geen segmenten geselecteerd</h4>
                      <p className="text-sm text-muted-foreground mb-6 max-w-md mx-auto">
                        Selecteer een of meer segmenten om je doelgroep te definiëren voor deze campagne
                      </p>
                      <Button onClick={() => setEditingSegments(true)} variant="outline" size="lg">
                        <Filter className="w-4 h-4 mr-2" />
                        Segmenten selecteren
                      </Button>
                    </div>
                  )
                ) : (
                  <div className="h-[600px] -m-6">
                    <SegmentSelector
                      segments={availableSegments}
                      selectedSegments={selectedSegments}
                      onSelectionChange={setSelectedSegments}
                      isLoading={segmentsLoading}
                      onRefresh={refreshSegments}
                      maxSegments={1}
                      onSegmentCreated={(newSegment) => {
                        // Add new segment to available list and auto-select it
                        refreshSegments();
                      }}
                    />
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {activeTab === 'content' && (
          <div className="space-y-6">
            <div className="flex gap-6">
              {/* Left Sidebar - Email Sequence Navigation */}
              <div className="w-56">
                <div className="bg-card border rounded-lg p-4">
                  <h3 className="font-semibold text-sm text-foreground mb-4">Email Sequence</h3>
                  <nav className="space-y-1">
                    {[
                      { 
                        id: 'initial', 
                        label: 'Eerste Email', 
                        description: 'Initial outreach',
                        icon: Mail
                      },
                      { 
                        id: 'followup1', 
                        label: 'Follow-up', 
                        description: 'Second touchpoint',
                        icon: Mail
                      },
                    ].map((followUp) => {
                      const Icon = followUp.icon;
                      return (
                        <button
                          key={followUp.id}
                          onClick={() => setActiveFollowUp(followUp.id as typeof activeFollowUp)}
                          className={`w-full text-left px-3 py-3 rounded-md transition-all duration-200 group ${
                            activeFollowUp === followUp.id
                              ? 'bg-primary text-primary-foreground shadow-sm'
                              : 'hover:bg-muted/50 text-muted-foreground hover:text-foreground'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <Icon className={`w-4 h-4 transition-colors ${
                              activeFollowUp === followUp.id 
                                ? 'text-primary-foreground' 
                                : 'text-muted-foreground group-hover:text-foreground'
                            }`} />
                            <div className="flex-1 min-w-0">
                              <div className={`text-sm font-medium transition-colors ${
                                activeFollowUp === followUp.id 
                                  ? 'text-primary-foreground' 
                                  : 'text-foreground'
                              }`}>
                                {followUp.label}
                              </div>
                              <div className={`text-xs transition-colors ${
                                activeFollowUp === followUp.id 
                                  ? 'text-primary-foreground/80' 
                                  : 'text-muted-foreground'
                              }`}>
                                {followUp.description}
                              </div>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </nav>
                </div>
              </div>

              {/* Main Content Area */}
              <div className="flex-1 space-y-6">

                {/* Premium Email Editor */}
                <div className="space-y-8">
                  
                  {/* Luxe Header met Variant Info */}
                  <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-white to-black/5 dark:from-black dark:to-white/5 border border-black/10 dark:border-white/10 shadow-xl">
                    <div className="absolute inset-0 bg-gradient-to-r from-white/60 to-transparent dark:from-white/5 dark:to-transparent"></div>
                    <div className="relative px-8 py-6">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 rounded-xl bg-white dark:bg-black border border-black/20 dark:border-white/20 flex items-center justify-center shadow-lg">
                            <Mail className="w-6 h-6 text-black dark:text-white" />
                          </div>
                          <div>
                            <h3 className="text-xl font-semibold text-black dark:text-white tracking-tight">
                              Email Variant {activeVariant}
                            </h3>
                            <p className="text-sm text-black/70 dark:text-white/70 font-medium">
                              {activeFollowUp === 'initial' ? 'Eerste Email' : 'Follow-up Email'}
                            </p>
                          </div>
                        </div>
                        
                        {/* Premium Variant Pills */}
                        <div className="flex items-center gap-2 bg-white/80 dark:bg-black/80 backdrop-blur-sm rounded-xl p-1 border border-black/20 dark:border-white/20">
                          {['A', 'B'].map((variant) => (
                            <button
                              key={variant}
                              onClick={() => setActiveVariant(variant as 'A' | 'B')}
                              className={`px-4 py-2.5 text-sm font-semibold rounded-lg transition-all duration-300 ${
                                activeVariant === variant
                                  ? 'bg-black dark:bg-white text-white dark:text-black shadow-lg transform scale-105'
                                  : 'hover:bg-black/10 dark:hover:bg-white/10 text-black/70 dark:text-white/70'
                              }`}
                            >
                              {variant}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Subject Line - Apart van Email */}
                  <div className="bg-white dark:bg-black border border-black/20 dark:border-white/20 rounded-2xl p-6 shadow-lg">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-8 h-8 rounded-lg bg-black dark:bg-white border border-black/20 dark:border-white/20 flex items-center justify-center">
                        <Mail className="w-4 h-4 text-white dark:text-black" />
                      </div>
                      <span className="text-sm font-semibold text-black dark:text-white tracking-wide uppercase">Onderwerp</span>
                    </div>
                    <input
                      id={`subject-${activeVariant.toLowerCase()}-${activeFollowUp}`}
                      value={(() => {
                        const key = `subject_${activeVariant.toLowerCase()}` as keyof CampaignData;
                        return (campaign?.[key] as string) || '';
                      })()}
                      onChange={(e) => {
                        const key = `subject_${activeVariant.toLowerCase()}` as keyof CampaignData;
                        setCampaign(prev => prev ? { ...prev, [key]: e.target.value } : null);
                      }}
                      onBlur={() => {
                        const key = `subject_${activeVariant.toLowerCase()}`;
                        const value = campaign?.[key as keyof CampaignData] as string;
                        saveCampaign({ [key]: value });
                      }}
                      placeholder={`Voeg een onderwerp toe voor variant ${activeVariant}...`}
                      className="w-full bg-transparent border-0 text-lg font-medium text-black dark:text-white placeholder:text-black/40 dark:placeholder:text-white/40 focus:ring-0 focus:outline-none tracking-tight p-0"
                    />
                  </div>

                  {/* Premium Email Preview Container */}
                  <div className="space-y-4">
                      
                      {/* Premium Email Structure */}
                      <div className="relative overflow-hidden rounded-2xl border border-black/20 dark:border-white/20 shadow-2xl bg-white dark:bg-black backdrop-blur-sm">
                        {/* Greeting Block - Hardcoded */}
                        <div className="bg-black/5 dark:bg-white/5 px-8 py-5 border-b border-black/10 dark:border-white/10">
                          <div className="text-lg text-black dark:text-white select-none font-medium tracking-tight">
                            <span className="text-black dark:text-white">Hey</span>
                            <span className="mx-2"></span>
                            <span className="bg-white dark:bg-black border border-black/20 dark:border-white/20 px-3 py-1.5 rounded-lg text-sm font-mono text-black dark:text-white">{"{voornaam}"}</span>
                            <span className="text-black dark:text-white">,</span>
                          </div>
                        </div>

                        {/* Icebreaker Block - Hardcoded */}
                        <div className="bg-black/10 dark:bg-white/10 px-8 py-5 border-b border-black/10 dark:border-white/10">
                          <div className="text-base text-black dark:text-white select-none">
                            <span className="bg-white dark:bg-black border border-black/20 dark:border-white/20 px-3 py-1.5 rounded-lg text-sm font-mono italic text-black dark:text-white">{"{personalized_icebreaker}"}</span>
                          </div>
                        </div>

                        {/* Editable Pitch Content */}
                        <div className="bg-white dark:bg-black relative">
                          <div className="absolute top-4 right-6 text-xs text-black/30 dark:text-white/30 font-medium pointer-events-none flex items-center gap-1.5">
                            <div className="w-2 h-2 bg-black/20 dark:bg-white/20 rounded-full"></div>
                            Bewerkbaar
                          </div>
                          <textarea
                            id={`email-${activeVariant.toLowerCase()}-${activeFollowUp}`}
                            value={(() => {
                              const key = `email_${activeVariant.toLowerCase()}` as keyof CampaignData;
                              return (campaign?.[key] as string) || '';
                            })()}
                            onChange={(e) => {
                              const key = `email_${activeVariant.toLowerCase()}` as keyof CampaignData;
                              setCampaign(prev => prev ? { ...prev, [key]: e.target.value } : null);
                            }}
                            onBlur={() => {
                              const key = `email_${activeVariant.toLowerCase()}`;
                              const value = campaign?.[key as keyof CampaignData] as string;
                              saveCampaign({ [key]: value });
                            }}
                            rows={8}
                            className="w-full px-8 py-6 border-0 bg-transparent text-black dark:text-white focus:ring-0 focus:outline-none resize-none font-sans text-base leading-relaxed min-h-[200px] placeholder:text-black/30 dark:placeholder:text-white/30 tracking-tight"
                            placeholder={`Schrijf hier jouw pitch voor variant ${activeVariant}...

Bijvoorbeeld:

Ik help {industrie} bedrijven om hun leads te automatiseren.

Interesse in een kort gesprek?`}
                          />
                        </div>

                        {/* Closing Block - Hardcoded */}
                        <div className="bg-black/5 dark:bg-white/5 px-8 py-5 border-t border-black/10 dark:border-white/10">
                          <div className="text-lg text-black dark:text-white select-none tracking-tight">
                            <span className="font-medium">Met vriendelijke groet,</span>
                            <br />
                            <span className="bg-white dark:bg-black border border-black/20 dark:border-white/20 px-3 py-1.5 rounded-lg text-sm font-mono mt-2 inline-block text-black dark:text-white">{"{jouw_naam}"}</span>
                          </div>
                        </div>
                      </div>
                    </div>


                    {/* Premium Tips */}
                    <div className="bg-gradient-to-br from-black/10 to-black/5 dark:from-white/10 dark:to-white/5 border border-black/20 dark:border-white/20 rounded-2xl p-6 shadow-lg">
                      <div className="flex items-start gap-4">
                        <div className="flex-shrink-0 w-10 h-10 bg-black dark:bg-white rounded-xl flex items-center justify-center shadow-md">
                          <span className="text-white dark:text-black text-lg">💡</span>
                        </div>
                        <div className="space-y-3 flex-1">
                          <h4 className="text-lg font-semibold text-black dark:text-white tracking-tight">Tips voor variant {activeVariant}</h4>
                          <div className="text-sm text-black/80 dark:text-white/80 space-y-2 leading-relaxed">
                            {activeVariant === 'A' && (
                              <>
                                <p><strong className="text-black dark:text-white">Controle versie:</strong> Houd het simpel en direct</p>
                                <p><strong className="text-black dark:text-white">Focus:</strong> Één duidelijke call-to-action</p>
                                <p><strong className="text-black dark:text-white">Structuur:</strong> Probleem → Oplossing → Verzoek</p>
                              </>
                            )}
                            {activeVariant === 'B' && (
                              <>
                                <p><strong className="text-black dark:text-white">Andere benadering:</strong> Test een andere toon dan variant A</p>
                                <p><strong className="text-black dark:text-white">Variatie:</strong> Probeer andere subject lines of email lengtes</p>
                                <p><strong className="text-black dark:text-white">Strategie:</strong> Social proof, urgentie, of andere value proposition</p>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
        )}

        {activeTab === 'preview' && (
          <Card>
            <CardHeader>
              <CardTitle>Campagne Preview</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <h4 className="font-medium">Doelgroep</h4>
                    <p className="text-sm text-muted-foreground">
                      {countLoading ? 'Berekenen...' : `${audienceCount} leads beschikbaar`}
                    </p>
                  </div>
                  
                  <div className="space-y-2">
                    <h4 className="font-medium">Varianten</h4>
                    <p className="text-sm text-muted-foreground">
                      {[campaign.subject_a, campaign.subject_b, campaign.subject_c].filter(Boolean).length} email varianten
                    </p>
                  </div>
                </div>
                
                <div className="p-4 bg-muted/50 rounded-lg">
                  <h4 className="font-medium mb-2">Email Preview (Variant A):</h4>
                  <div className="space-y-2 text-sm">
                    <div><strong>Onderwerp:</strong> {campaign.subject_a || 'Geen onderwerp'}</div>
                    <div className="bg-background p-3 rounded border">
                      <pre className="whitespace-pre-wrap font-sans">
                        {campaign.email_a || 'Geen email content'}
                      </pre>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}