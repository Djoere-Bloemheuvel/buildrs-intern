import { Button } from '@newbuildrs/ui';
import { ChevronRight, ChevronDown, Filter } from 'lucide-react';
import { useState, useEffect } from 'react';
import { DatabaseFilters as DatabaseFiltersType } from '../types/index';
import { logger } from '@newbuildrs/utils';

interface DatabaseFiltersProps {
  filters: DatabaseFiltersType;
  onFiltersChange: (filters: DatabaseFiltersType) => void;
  onResetFilters: () => void;
}

// Function groups will be loaded dynamically from the API

const INDUSTRIES = [
  'Technology',
  'Fintech',
  'E-commerce',
  'SaaS',
  'Healthcare',
  'Education',
  'Manufacturing',
  'Consulting'
];

const SUB_INDUSTRIES = {
  'Technology': ['Software Development', 'AI/ML', 'Cybersecurity', 'Cloud Services'],
  'Fintech': ['Payment Processing', 'Digital Banking', 'Cryptocurrency', 'InsurTech'],
  'E-commerce': ['Marketplace', 'B2B Commerce', 'Retail Tech', 'Logistics'],
  'SaaS': ['CRM', 'HR Tech', 'Marketing Tech', 'Analytics'],
  'Healthcare': ['HealthTech', 'MedTech', 'Digital Health', 'Pharma'],
  'Education': ['EdTech', 'Online Learning', 'University', 'Training'],
  'Manufacturing': ['Industrial', 'Automotive', 'Electronics', 'Consumer Goods'],
  'Consulting': ['Strategy', 'IT Consulting', 'Management', 'Digital Transformation']
};

const COUNTRIES = [
  'Nederland',
  'België', 
  'Duitsland',
  'Frankrijk',
  'Verenigd Koninkrijk',
  'Verenigde Staten',
  'Canada'
];

const PROVINCES = {
  'Nederland': ['Noord-Holland', 'Zuid-Holland', 'Utrecht', 'Gelderland', 'Noord-Brabant', 'Overijssel', 'Groningen', 'Friesland', 'Drenthe', 'Flevoland', 'Zeeland', 'Limburg'],
  'België': ['Antwerpen', 'Brussel', 'Vlaams-Brabant', 'West-Vlaanderen', 'Oost-Vlaanderen', 'Limburg', 'Luik', 'Namen', 'Luxemburg', 'Henegouwen', 'Waals-Brabant'],
  'Duitsland': ['Noordrijn-Westfalen', 'Beieren', 'Baden-Württemberg', 'Neder-Saksen', 'Hessen', 'Saksen', 'Rijnland-Palts', 'Berlijn', 'Hamburg'],
  'Frankrijk': ['Île-de-France', 'Auvergne-Rhône-Alpes', 'Provence-Alpes-Côte d\'Azur', 'Occitanie', 'Nouvelle-Aquitaine', 'Grand Est', 'Hauts-de-France'],
  'Verenigd Koninkrijk': ['Engeland', 'Schotland', 'Wales', 'Noord-Ierland'],
  'Verenigde Staten': ['Californië', 'New York', 'Texas', 'Florida', 'Illinois', 'Pennsylvania', 'Ohio', 'Michigan', 'Georgia', 'Washington'],
  'Canada': ['Ontario', 'Quebec', 'British Columbia', 'Alberta', 'Manitoba', 'Saskatchewan', 'Nova Scotia', 'New Brunswick']
};

interface FilterSectionProps {
  title: string;
  isExpanded: boolean;
  onToggle: () => void;
  children: React.ReactNode;
  count?: number;
}

function FilterSection({ title, isExpanded, onToggle, children, count }: FilterSectionProps) {
  return (
    <div className="border-b border-border/30 last:border-b-0">
      <button
        onClick={onToggle}
        className="flex items-center justify-between w-full px-6 py-5 text-base font-semibold text-foreground hover:bg-muted/30 transition-all duration-200 group"
      >
        <span className="flex items-center gap-3">
          <div className={`transition-transform duration-200 ${
            isExpanded ? 'rotate-90' : ''
          }`}>
            <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-foreground" />
          </div>
          <span className="group-hover:text-primary transition-colors duration-200">{title}</span>
        </span>
        {count && count > 0 && (
          <div className="bg-primary/10 text-primary border border-primary/20 rounded-full px-3 py-1 text-xs font-semibold">
            {count}
          </div>
        )}
      </button>
      {isExpanded && (
        <div className="px-6 pb-6 pt-2 bg-gradient-to-b from-muted/5 to-transparent backdrop-blur-sm">
          {children}
        </div>
      )}
    </div>
  );
}

export function DatabaseFilters({ filters, onFiltersChange, onResetFilters }: DatabaseFiltersProps) {
  // Dynamic function groups state
  const [functionGroups, setFunctionGroups] = useState<string[]>([]);
  const [functionGroupsLoading, setFunctionGroupsLoading] = useState(true);
  
  const [expandedSections, setExpandedSections] = useState({
    functie: true,
    aantalMedewerkers: true,
    branche: true,
    locatie: true
  });

  const [companySize, setCompanySize] = useState({ 
    min: filters.companySize?.min || 1, 
    max: filters.companySize?.max || 1000 
  });

  // Fetch function groups from API on component mount
  useEffect(() => {
    const fetchFunctionGroups = async () => {
      try {
        const response = await fetch('/api/leads/function-groups');
        if (response.ok) {
          const data = await response.json();
          setFunctionGroups(data.functionGroups || []);
        } else {
          logger.error('Failed to fetch function groups:', response.status);
        }
      } catch (error) {
        logger.error('Error fetching function groups:', error);
      } finally {
        setFunctionGroupsLoading(false);
      }
    };

    fetchFunctionGroups();
  }, []);

  const toggleSection = (section: keyof typeof expandedSections) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  const updateFilter = (key: keyof DatabaseFiltersType, value: any) => {
    onFiltersChange({ ...filters, [key]: value });
  };

  const handleMultiSelectChange = (key: keyof DatabaseFiltersType, value: string) => {
    const currentValues = (filters[key] as string[]) || [];
    const newValues = currentValues.includes(value)
      ? currentValues.filter(v => v !== value)
      : [...currentValues, value];
    
    updateFilter(key, newValues.length > 0 ? newValues : undefined);
  };

  const handleCompanySizeChange = (newSize: { min: number; max: number }) => {
    setCompanySize(newSize);
    updateFilter('companySize', newSize);
  };

  // Get available sub-industries based on selected industries
  const availableSubIndustries = filters.industry?.length 
    ? filters.industry.flatMap(ind => SUB_INDUSTRIES[ind as keyof typeof SUB_INDUSTRIES] || [])
    : Object.values(SUB_INDUSTRIES).flat();

  // Get available provinces based on selected countries with unique identifiers
  const availableProvincesWithContext = filters.location?.length 
    ? filters.location.flatMap(country => 
        (PROVINCES[country as keyof typeof PROVINCES] || []).map(province => ({ 
          country, 
          province, 
          key: `${country}-${province}` 
        }))
      )
    : Object.entries(PROVINCES).flatMap(([country, provinces]) => 
        provinces.map(province => ({ 
          country, 
          province, 
          key: `${country}-${province}` 
        }))
      );

  // Remove duplicates by province name but keep the key unique
  const availableProvinces = availableProvincesWithContext.filter((item, index, self) =>
    index === self.findIndex(p => p.province === item.province)
  );

  const hasActiveFilters = !!(filters.functionGroup?.length || filters.industry?.length || filters.subIndustry?.length || filters.companySize || filters.location?.length || filters.province?.length);
  
  const getFilterCount = () => {
    let count = 0;
    if (filters.functionGroup?.length) count += filters.functionGroup.length;
    if (filters.industry?.length) count += filters.industry.length;
    if (filters.subIndustry?.length) count += filters.subIndustry.length;
    if (filters.companySize) count += 1;
    if (filters.location?.length) count += filters.location.length;
    if (filters.province?.length) count += filters.province.length;
    return count;
  };

  return (
    <div className="h-full bg-background border-r border-border/50 flex-shrink-0 flex flex-col">
      {/* Enhanced Header */}
      <div className="px-6 py-4 border-b border-border/30 bg-gradient-to-r from-muted/40 via-muted/20 to-muted/40 backdrop-blur-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
              <Filter className="h-4 w-4 text-primary" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-foreground">Filters</h2>
              {getFilterCount() > 0 ? (
                <p className="text-sm text-muted-foreground">
                  {getFilterCount()} actieve filters
                </p>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Geen filters actief
                </p>
              )}
            </div>
          </div>
          {hasActiveFilters && (
            <Button
              onClick={onResetFilters}
              variant="ghost"
              size="sm"
              className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors duration-200 hover:bg-muted/50 px-3 py-2 rounded-lg"
            >
              Reset alle
            </Button>
          )}
        </div>
      </div>
      
      {/* Filter Sections with improved styling */}
      <div className="flex-1 overflow-y-auto">
        {/* Functie */}
        <FilterSection 
          title="Functie" 
          isExpanded={expandedSections.functie}
          onToggle={() => toggleSection('functie')}
          count={filters.functionGroup?.length}
        >
          <div className="space-y-2">
            {functionGroupsLoading ? (
              <div className="text-sm text-muted-foreground">
                Functiegroepen laden...
              </div>
            ) : functionGroups.length === 0 ? (
              <div className="text-sm text-muted-foreground">
                Geen functiegroepen beschikbaar
              </div>
            ) : (
              functionGroups.map(group => (
                <label key={group} className="flex items-center">
                  <input
                    type="checkbox"
                    checked={filters.functionGroup?.includes(group) || false}
                    onChange={(e) => {
                      if (e.target.checked) {
                        const current = filters.functionGroup || [];
                        updateFilter('functionGroup', [...current, group]);
                      } else {
                        const current = filters.functionGroup || [];
                        updateFilter('functionGroup', current.filter(f => f !== group));
                      }
                    }}
                    className="mr-3 h-4 w-4 text-primary focus:ring-primary border-border rounded"
                  />
                  <span className="text-sm text-foreground">{group}</span>
                </label>
              ))
            )}
          </div>
        </FilterSection>

        {/* Aantal Medewerkers */}
        <FilterSection 
          title="Aantal medewerkers" 
          isExpanded={expandedSections.aantalMedewerkers}
          onToggle={() => toggleSection('aantalMedewerkers')}
          count={filters.companySize ? 1 : 0}
        >
          <div className="space-y-4">
            <div className="text-sm text-muted-foreground mb-2">
              {companySize.min} - {companySize.max} medewerkers
            </div>
            
            {/* Range Slider */}
            <div className="relative">
              {/* Track Background */}
              <div className="relative h-2 bg-muted rounded-lg mb-8">
                {/* Filled Range */}
                <div 
                  className="absolute h-2 bg-primary rounded-lg"
                  style={{
                    left: `${((companySize.min - 1) / 999) * 100}%`,
                    width: `${((companySize.max - companySize.min) / 999) * 100}%`
                  }}
                />
                
                {/* Min Range Input */}
                <input
                  type="range"
                  min="1"
                  max="1000"
                  value={companySize.min}
                  onChange={(e) => {
                    const newMin = parseInt(e.target.value);
                    if (newMin <= companySize.max) {
                      handleCompanySizeChange({ ...companySize, min: newMin });
                    }
                  }}
                  className="absolute w-full h-2 bg-transparent appearance-none cursor-pointer pointer-events-none [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-primary [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:shadow-sm [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-background"
                  style={{ zIndex: 1 }}
                />
                
                {/* Max Range Input */}
                <input
                  type="range"
                  min="1"
                  max="1000"
                  value={companySize.max}
                  onChange={(e) => {
                    const newMax = parseInt(e.target.value);
                    if (newMax >= companySize.min) {
                      handleCompanySizeChange({ ...companySize, max: newMax });
                    }
                  }}
                  className="absolute w-full h-2 bg-transparent appearance-none cursor-pointer pointer-events-none [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-primary [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:shadow-sm [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-background"
                  style={{ zIndex: 2 }}
                />
              </div>
              
              {/* Min/Max Inputs */}
              <div className="flex justify-between">
                <input
                  type="number"
                  placeholder="Min"
                  value={companySize.min}
                  onChange={(e) => {
                    const newMin = parseInt(e.target.value) || 1;
                    if (newMin <= companySize.max) {
                      handleCompanySizeChange({ ...companySize, min: newMin });
                    }
                  }}
                  className="w-24 px-3 py-2 text-sm border border-border rounded text-center bg-background focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none [&]:[-moz-appearance:textfield]"
                />
                <input
                  type="number"
                  placeholder="Max"
                  value={companySize.max}
                  onChange={(e) => {
                    const newMax = parseInt(e.target.value) || 1000;
                    if (newMax >= companySize.min) {
                      handleCompanySizeChange({ ...companySize, max: newMax });
                    }
                  }}
                  className="w-24 px-3 py-2 text-sm border border-border rounded text-center bg-background focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none [&]:[-moz-appearance:textfield]"
                />
              </div>
            </div>
          </div>
        </FilterSection>

        {/* Industrie */}
        <FilterSection 
          title="Industrie" 
          isExpanded={expandedSections.branche}
          onToggle={() => toggleSection('branche')}
          count={(filters.industry?.length || 0) + (filters.subIndustry?.length || 0)}
        >
          <div className="space-y-4">
            {/* Industrie Dropdown */}
            <div>
              <label className="text-sm font-medium text-foreground mb-2 block">
                Industrie
              </label>
              <div className="relative">
                <select
                  value={filters.industry?.[0] || ''}
                  onChange={(e) => {
                    if (e.target.value) {
                      updateFilter('industry', [e.target.value]);
                      // Clear sub-industry when industry changes
                      updateFilter('subIndustry', undefined);
                    } else {
                      updateFilter('industry', undefined);
                      updateFilter('subIndustry', undefined);
                    }
                  }}
                  className="w-full px-3 py-2 text-sm border border-border rounded bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent appearance-none cursor-pointer"
                >
                  <option value="">Selecteer industrie</option>
                  {INDUSTRIES.map(industry => (
                    <option key={industry} value={industry}>
                      {industry}
                    </option>
                  ))}
                </select>
                <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                  <ChevronDown className="h-4 w-4 text-muted-foreground" />
                </div>
              </div>
            </div>

            {/* Subindustrie Dropdown */}
            <div>
              <label className="text-sm font-medium text-foreground mb-2 block">
                Subindustrie
              </label>
              {filters.industry?.length ? (
                <div className="relative">
                  <select
                    value={filters.subIndustry?.[0] || ''}
                    onChange={(e) => {
                      if (e.target.value) {
                        updateFilter('subIndustry', [e.target.value]);
                      } else {
                        updateFilter('subIndustry', undefined);
                      }
                    }}
                    className="w-full px-3 py-2 text-sm border border-border rounded bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent appearance-none cursor-pointer"
                  >
                    <option value="">Selecteer subindustrie</option>
                    {availableSubIndustries.map(subIndustry => (
                      <option key={subIndustry} value={subIndustry}>
                        {subIndustry}
                      </option>
                    ))}
                  </select>
                  <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                    <ChevronDown className="h-4 w-4 text-muted-foreground" />
                  </div>
                </div>
              ) : (
                <div className="relative">
                  <select
                    disabled
                    className="w-full px-3 py-2 text-sm border border-border rounded bg-muted text-muted-foreground cursor-not-allowed appearance-none"
                  >
                    <option>Selecteer eerst een industrie</option>
                  </select>
                  <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                    <ChevronDown className="h-4 w-4 text-muted-foreground" />
                  </div>
                </div>
              )}
            </div>
          </div>
        </FilterSection>

        {/* Locatie */}
        <FilterSection 
          title="Locatie" 
          isExpanded={expandedSections.locatie}
          onToggle={() => toggleSection('locatie')}
          count={(filters.location?.length || 0) + (filters.province?.length || 0)}
        >
          <div className="space-y-4">
            {/* Landen Multi-select */}
            <div>
              <label className="text-sm font-medium text-foreground mb-2 block">
                Land
              </label>
              <div className="space-y-2">
                {COUNTRIES.map(country => (
                  <label key={country} className="flex items-center">
                    <input
                      type="checkbox"
                      checked={filters.location?.includes(country) || false}
                      onChange={(e) => {
                        if (e.target.checked) {
                          const current = filters.location || [];
                          updateFilter('location', [...current, country]);
                        } else {
                          const current = filters.location || [];
                          const newLocation = current.filter(l => l !== country);
                          updateFilter('location', newLocation.length > 0 ? newLocation : undefined);
                          
                          // Clear province if no countries selected
                          if (newLocation.length === 0) {
                            updateFilter('province', undefined);
                          }
                        }
                      }}
                      className="mr-3 h-4 w-4 text-primary focus:ring-primary border-border rounded"
                    />
                    <span className="text-sm text-foreground">{country}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Provincies Multi-select */}
            <div>
              <label className="text-sm font-medium text-foreground mb-2 block">
                Provincie/Staat
              </label>
              {filters.location?.length ? (
                <div className="space-y-2 max-h-32 overflow-y-auto">
                  {availableProvinces.map(item => (
                    <label key={item.key} className="flex items-center">
                      <input
                        type="checkbox"
                        checked={filters.province?.includes(item.province) || false}
                        onChange={(e) => {
                          if (e.target.checked) {
                            const current = filters.province || [];
                            updateFilter('province', [...current, item.province]);
                          } else {
                            const current = filters.province || [];
                            const newProvince = current.filter(p => p !== item.province);
                            updateFilter('province', newProvince.length > 0 ? newProvince : undefined);
                          }
                        }}
                        className="mr-3 h-4 w-4 text-primary focus:ring-primary border-border rounded"
                      />
                      <span className="text-sm text-foreground">{item.province}</span>
                    </label>
                  ))}
                </div>
              ) : (
                <div className="text-sm text-muted-foreground p-4 bg-muted/20 rounded-md">
                  Selecteer eerst een land om provincies te zien
                </div>
              )}
            </div>
          </div>
        </FilterSection>
      </div>

      {/* Live Count Display */}
      {getFilterCount() > 0 && (
        <div className="p-6 border-t border-border/50 bg-muted/20">
          <div className="text-center">
            <div className="text-sm font-medium text-muted-foreground mb-1">
              Filters toegepast
            </div>
            <div className="text-2xl font-bold text-primary">
              {getFilterCount()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}