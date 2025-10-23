import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  Button,
  Input,
  Label,
  Badge,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@newbuildrs/ui';
import { 
  ArrowRight, 
  ArrowLeft, 
  Check, 
  Info, 
  Zap, 
  Calendar, 
  Users, 
  Target,
  Clock,
  Play
} from 'lucide-react';
import { useEnterNavigation } from '../../../hooks/useEnterNavigation';
import { supabase } from '../../../services/supabase';
import { tenantService } from '../../../services/tenant';
import { useAuth } from '../../../contexts/AuthContext';
import { logger } from '@newbuildrs/utils';

// Types
interface AutomationConfig {
  name: string;
  description: string;
  templateId: string;
  templateType: string;
  // Filter configuration (reused from DirectConversionModal)
  filter: {
    function_groups: string[];
    industries: string[];
    locations: string[];
    company_size_min?: number;
    company_size_max?: number;
  };
  // Schedule configuration
  schedule: {
    type: 'daily' | 'weekly' | 'manual';
    time: string; // HH:MM format
    days?: string[]; // for weekly
    cron?: string;
  };
  // Action configuration
  action: {
    daily_limit: number;
    concurrent_runs: number;
    timeout_minutes: number;
  };
}

interface AutomationEditorProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  automationId?: string; // For editing existing automation
  onSave: (config: AutomationConfig) => void;
}

// Template definitions
const AUTOMATION_TEMPLATES = [
  {
    id: 'smart_conversion_v1',
    type: 'smart_conversion',
    name: 'Smart Conversion',
    description: 'Automatisch leads converteren naar contacten op basis van filters',
    category: 'Lead Management',
    icon: Target,
    defaultConfig: {
      daily_limit: 10,
      concurrent_runs: 1,
      timeout_minutes: 30,
    }
  },
  {
    id: 'smart_assign_v1',
    type: 'smart_assign',
    name: 'Smart Assignment',
    description: 'Automatisch leads toewijzen aan team members',
    category: 'Sales',
    icon: Users,
    defaultConfig: {
      daily_limit: 25,
      concurrent_runs: 2,
      timeout_minutes: 15,
    }
  },
  {
    id: 'lead_scoring_v1',
    type: 'lead_scoring',
    name: 'Lead Scoring',
    description: 'Automatisch leads scoren op basis van eigenschappen',
    category: 'Lead Management',
    icon: Zap,
    defaultConfig: {
      daily_limit: 50,
      concurrent_runs: 3,
      timeout_minutes: 10,
    }
  }
];

// Step definitions
const STEPS = [
  { id: 1, name: 'Basis', description: 'Naam en type automatisering' },
  { id: 2, name: 'Filters', description: 'Selecteer leads criteria' },
  { id: 3, name: 'Schema', description: 'Wanneer en hoe vaak uitvoeren' },
  { id: 4, name: 'Review', description: 'Controleer en activeer' }
];

export function AutomationEditor({ open, onOpenChange, automationId, onSave }: AutomationEditorProps) {
  const { session } = useAuth();
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [clientId, setClientId] = useState<string>('');
  
  // Configuration state
  const [config, setConfig] = useState<AutomationConfig>({
    name: '',
    description: '',
    templateId: '',
    templateType: '',
    filter: {
      function_groups: [],
      industries: [],
      locations: [],
      company_size_min: 1,
      company_size_max: 1000,
    },
    schedule: {
      type: 'daily',
      time: '09:00',
    },
    action: {
      daily_limit: 10,
      concurrent_runs: 1,
      timeout_minutes: 30,
    },
  });

  // Filter options (loaded from API)
  const [filterOptions, setFilterOptions] = useState({
    function_groups: [] as string[],
    industries: [] as string[],
    locations: [] as string[],
  });

  // Live lead count
  const [leadCount, setLeadCount] = useState(0);
  const [leadCountLoading, setLeadCountLoading] = useState(false);

  // Load initial data
  useEffect(() => {
    if (open && session) {
      loadInitialData();
    }
  }, [open, session]);

  // Load lead count when filters change
  useEffect(() => {
    if (currentStep === 2 && hasActiveFilters()) {
      loadLeadCount();
    }
  }, [config.filter, currentStep]);

  const loadInitialData = async () => {
    try {
      setLoading(true);
      const activeClientId = await tenantService.getActiveClientId();
      setClientId(activeClientId);

      // Load filter options
      await loadFilterOptions();

      // If editing, load existing automation
      if (automationId) {
        await loadExistingAutomation(automationId);
      }
    } catch (error) {
      logger.error('Error loading initial data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadFilterOptions = async () => {
    try {
      const { data } = await supabase
        .from('available_leads')
        .select('function_group, industry, location');

      if (data) {
        const functionGroups = [...new Set(data.map(d => d.function_group).filter(Boolean))];
        const industries = [...new Set(data.map(d => d.industry).filter(Boolean))];
        const locations = [...new Set(data.map(d => d.location).filter(Boolean))];

        setFilterOptions({
          function_groups: functionGroups.sort(),
          industries: industries.sort(),
          locations: locations.sort(),
        });
      }
    } catch (error) {
      logger.error('Error loading filter options:', error);
    }
  };

  const loadExistingAutomation = async (id: string) => {
    try {
      const { data, error } = await supabase
        .from('automations')
        .select(`
          name,
          description,
          template_id,
          filter,
          schedule_cron,
          action_config,
          automation_templates (
            id,
            type,
            display_name
          )
        `)
        .eq('id', id)
        .single();

      if (error) throw error;

      // Convert database format to editor format
      setConfig({
        name: data.name,
        description: data.description || '',
        templateId: data.template_id,
        templateType: data.automation_templates?.type || '',
        filter: data.filter || config.filter,
        schedule: {
          type: 'daily', // Parse from cron
          time: '09:00', // Parse from cron
          cron: data.schedule_cron,
        },
        action: {
          daily_limit: data.action_config?.daily_limit || 10,
          concurrent_runs: data.action_config?.concurrent_runs || 1,
          timeout_minutes: data.action_config?.timeout_minutes || 30,
        },
      });
    } catch (error) {
      logger.error('Error loading automation:', error);
    }
  };

  const loadLeadCount = async () => {
    try {
      setLeadCountLoading(true);
      
      // Build query conditions
      const conditions: any = {};
      
      if (config.filter.function_groups.length > 0) {
        conditions.function_group = { in: config.filter.function_groups };
      }
      if (config.filter.industries.length > 0) {
        conditions.industry = { in: config.filter.industries };
      }
      if (config.filter.locations.length > 0) {
        conditions.location = { in: config.filter.locations };
      }
      if (config.filter.company_size_min) {
        conditions.company_size = { gte: config.filter.company_size_min };
      }
      if (config.filter.company_size_max) {
        conditions.company_size = { lte: config.filter.company_size_max };
      }

      let query = supabase
        .from('available_leads')
        .select('id', { count: 'exact', head: true });

      // Apply filters
      Object.entries(conditions).forEach(([field, condition]) => {
        if (typeof condition === 'object' && 'in' in condition) {
          query = query.in(field, condition.in);
        } else if (typeof condition === 'object' && 'gte' in condition) {
          query = query.gte(field, condition.gte);
        } else if (typeof condition === 'object' && 'lte' in condition) {
          query = query.lte(field, condition.lte);
        }
      });

      const { count, error } = await query;
      
      if (error) throw error;
      
      setLeadCount(count || 0);
    } catch (error) {
      logger.error('Error loading lead count:', error);
      setLeadCount(0);
    } finally {
      setLeadCountLoading(false);
    }
  };

  const hasActiveFilters = () => {
    return config.filter.function_groups.length > 0 ||
           config.filter.industries.length > 0 ||
           config.filter.locations.length > 0;
  };

  // Step validation
  const canProceed = () => {
    switch (currentStep) {
      case 1:
        return config.name.trim() !== '' && config.templateId !== '';
      case 2:
        return hasActiveFilters();
      case 3:
        return config.schedule.time !== '' && config.action.daily_limit > 0;
      case 4:
        return true;
      default:
        return false;
    }
  };

  // Navigation handlers
  const handleNext = () => {
    if (currentStep < STEPS.length) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handlePrevious = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      
      // Generate cron expression
      let cronExpression = '';
      if (config.schedule.type === 'daily') {
        const [hours, minutes] = config.schedule.time.split(':');
        cronExpression = `${minutes} ${hours} * * *`;
      }

      const finalConfig = {
        ...config,
        schedule: {
          ...config.schedule,
          cron: cronExpression,
        }
      };

      await onSave(finalConfig);
      onOpenChange(false);
      
      // Reset form
      setCurrentStep(1);
      setConfig({
        name: '',
        description: '',
        templateId: '',
        templateType: '',
        filter: {
          function_groups: [],
          industries: [],
          locations: [],
          company_size_min: 1,
          company_size_max: 1000,
        },
        schedule: {
          type: 'daily',
          time: '09:00',
        },
        action: {
          daily_limit: 10,
          concurrent_runs: 1,
          timeout_minutes: 30,
        },
      });
    } catch (error) {
      logger.error('Error saving automation:', error);
    } finally {
      setSaving(false);
    }
  };

  // Enable enter navigation
  useEnterNavigation({
    currentStep,
    totalSteps: STEPS.length,
    onNext: handleNext,
    onSubmit: handleSave,
    canProceed: canProceed(),
    isLoading: saving,
    isOpen: open,
  });

  // Template selection handler
  const handleTemplateSelect = (templateId: string) => {
    const template = AUTOMATION_TEMPLATES.find(t => t.id === templateId);
    if (template) {
      setConfig(prev => ({
        ...prev,
        templateId,
        templateType: template.type,
        action: {
          ...prev.action,
          ...template.defaultConfig,
        }
      }));
    }
  };

  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="space-y-6">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="automation-name">Automatisering naam *</Label>
                <Input
                  id="automation-name"
                  placeholder="Bijv. Dagelijkse lead conversie"
                  value={config.name}
                  onChange={(e) => setConfig(prev => ({ ...prev, name: e.target.value }))}
                  className="w-full"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="automation-description">Beschrijving</Label>
                <Input
                  id="automation-description"
                  placeholder="Optionele beschrijving van wat deze automatisering doet"
                  value={config.description}
                  onChange={(e) => setConfig(prev => ({ ...prev, description: e.target.value }))}
                  className="w-full"
                />
              </div>
            </div>

            <div className="space-y-3">
              <Label>Kies een template *</Label>
              <div className="grid gap-3">
                {AUTOMATION_TEMPLATES.map((template) => {
                  const Icon = template.icon;
                  const isSelected = config.templateId === template.id;
                  
                  return (
                    <div
                      key={template.id}
                      className={`border rounded-lg p-4 cursor-pointer transition-all hover:border-primary/50 ${
                        isSelected ? 'border-primary bg-primary/5' : 'border-border'
                      }`}
                      onClick={() => handleTemplateSelect(template.id)}
                    >
                      <div className="flex items-start gap-3">
                        <div className={`p-2 rounded-md ${isSelected ? 'bg-primary/10' : 'bg-muted'}`}>
                          <Icon className={`h-5 w-5 ${isSelected ? 'text-primary' : 'text-muted-foreground'}`} />
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <h3 className="font-medium">{template.name}</h3>
                            <Badge variant="secondary" className="text-xs">
                              {template.category}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground mt-1">
                            {template.description}
                          </p>
                        </div>
                        {isSelected && (
                          <Check className="h-5 w-5 text-primary" />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        );

      case 2:
        return (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-medium">Filter Criteria</h3>
                <p className="text-sm text-muted-foreground">
                  Selecteer welke leads deze automatisering moet verwerken
                </p>
              </div>
              {hasActiveFilters() && (
                <div className="text-right">
                  <div className="text-lg font-semibold text-primary">
                    {leadCountLoading ? (
                      <div className="flex items-center gap-2">
                        <div className="w-4 h-4 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
                        Laden...
                      </div>
                    ) : (
                      `${leadCount.toLocaleString()} leads`
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">beschikbaar</p>
                </div>
              )}
            </div>

            {/* Filter implementation would go here - reusing DirectConversionModal logic */}
            <div className="space-y-4">
              <div>
                <Label>Functiegroepen</Label>
                <div className="flex flex-wrap gap-2 mt-2">
                  {filterOptions.function_groups.slice(0, 6).map((group) => (
                    <Button
                      key={group}
                      variant={config.filter.function_groups.includes(group) ? "default" : "outline"}
                      size="sm"
                      onClick={() => {
                        const newGroups = config.filter.function_groups.includes(group)
                          ? config.filter.function_groups.filter(g => g !== group)
                          : [...config.filter.function_groups, group];
                        setConfig(prev => ({
                          ...prev,
                          filter: { ...prev.filter, function_groups: newGroups }
                        }));
                      }}
                    >
                      {group}
                    </Button>
                  ))}
                </div>
              </div>

              <div>
                <Label>Industrieën</Label>
                <div className="flex flex-wrap gap-2 mt-2">
                  {filterOptions.industries.slice(0, 6).map((industry) => (
                    <Button
                      key={industry}
                      variant={config.filter.industries.includes(industry) ? "default" : "outline"}
                      size="sm"
                      onClick={() => {
                        const newIndustries = config.filter.industries.includes(industry)
                          ? config.filter.industries.filter(i => i !== industry)
                          : [...config.filter.industries, industry];
                        setConfig(prev => ({
                          ...prev,
                          filter: { ...prev.filter, industries: newIndustries }
                        }));
                      }}
                    >
                      {industry}
                    </Button>
                  ))}
                </div>
              </div>

              <div>
                <Label>Locaties</Label>
                <div className="flex flex-wrap gap-2 mt-2">
                  {filterOptions.locations.slice(0, 6).map((location) => (
                    <Button
                      key={location}
                      variant={config.filter.locations.includes(location) ? "default" : "outline"}
                      size="sm"
                      onClick={() => {
                        const newLocations = config.filter.locations.includes(location)
                          ? config.filter.locations.filter(l => l !== location)
                          : [...config.filter.locations, location];
                        setConfig(prev => ({
                          ...prev,
                          filter: { ...prev.filter, locations: newLocations }
                        }));
                      }}
                    >
                      {location}
                    </Button>
                  ))}
                </div>
              </div>
            </div>

            {!hasActiveFilters() && (
              <div className="bg-yellow-50 dark:bg-yellow-950/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
                <div className="flex items-center gap-2 text-yellow-700 dark:text-yellow-300">
                  <Info className="h-4 w-4" />
                  <span className="text-sm font-medium">Selecteer minimaal één filter criterium</span>
                </div>
              </div>
            )}
          </div>
        );

      case 3:
        return (
          <div className="space-y-6">
            <div>
              <h3 className="font-medium">Schema & Limieten</h3>
              <p className="text-sm text-muted-foreground">
                Wanneer en hoe vaak moet deze automatisering draaien
              </p>
            </div>

            <div className="grid grid-cols-2 gap-6">
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Schema type</Label>
                  <Select
                    value={config.schedule.type}
                    onValueChange={(value: 'daily' | 'weekly' | 'manual') =>
                      setConfig(prev => ({
                        ...prev,
                        schedule: { ...prev.schedule, type: value }
                      }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="daily">Dagelijks</SelectItem>
                      <SelectItem value="weekly">Wekelijks</SelectItem>
                      <SelectItem value="manual">Alleen handmatig</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {config.schedule.type !== 'manual' && (
                  <div className="space-y-2">
                    <Label>Tijdstip</Label>
                    <Input
                      type="time"
                      value={config.schedule.time}
                      onChange={(e) =>
                        setConfig(prev => ({
                          ...prev,
                          schedule: { ...prev.schedule, time: e.target.value }
                        }))
                      }
                    />
                  </div>
                )}
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Dagelijks limiet</Label>
                  <Input
                    type="number"
                    min="1"
                    max="1000"
                    value={config.action.daily_limit}
                    onChange={(e) =>
                      setConfig(prev => ({
                        ...prev,
                        action: { ...prev.action, daily_limit: parseInt(e.target.value) || 0 }
                      }))
                    }
                  />
                  <p className="text-xs text-muted-foreground">
                    Maximum leads per dag
                  </p>
                </div>

                <div className="space-y-2">
                  <Label>Timeout (minuten)</Label>
                  <Input
                    type="number"
                    min="5"
                    max="120"
                    value={config.action.timeout_minutes}
                    onChange={(e) =>
                      setConfig(prev => ({
                        ...prev,
                        action: { ...prev.action, timeout_minutes: parseInt(e.target.value) || 30 }
                      }))
                    }
                  />
                </div>
              </div>
            </div>
          </div>
        );

      case 4:
        return (
          <div className="space-y-6">
            <div>
              <h3 className="font-medium">Review & Activeer</h3>
              <p className="text-sm text-muted-foreground">
                Controleer de configuratie voordat je de automatisering activeert
              </p>
            </div>

            <div className="bg-muted/30 rounded-lg p-4 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-sm font-medium text-muted-foreground">Naam</div>
                  <div className="font-medium">{config.name}</div>
                </div>
                <div>
                  <div className="text-sm font-medium text-muted-foreground">Type</div>
                  <div className="font-medium">
                    {AUTOMATION_TEMPLATES.find(t => t.id === config.templateId)?.name}
                  </div>
                </div>
                <div>
                  <div className="text-sm font-medium text-muted-foreground">Schema</div>
                  <div className="font-medium">
                    {config.schedule.type === 'daily' ? `Dagelijks ${config.schedule.time}` : 
                     config.schedule.type === 'weekly' ? 'Wekelijks' : 'Alleen handmatig'}
                  </div>
                </div>
                <div>
                  <div className="text-sm font-medium text-muted-foreground">Dagelijks limiet</div>
                  <div className="font-medium">{config.action.daily_limit} leads</div>
                </div>
              </div>

              <div>
                <div className="text-sm font-medium text-muted-foreground mb-2">Filter criteria</div>
                <div className="flex flex-wrap gap-2">
                  {config.filter.function_groups.map(group => (
                    <Badge key={group} variant="secondary">{group}</Badge>
                  ))}
                  {config.filter.industries.map(industry => (
                    <Badge key={industry} variant="secondary">{industry}</Badge>
                  ))}
                  {config.filter.locations.map(location => (
                    <Badge key={location} variant="secondary">{location}</Badge>
                  ))}
                </div>
              </div>

              <div className="bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded p-3">
                <div className="flex items-center gap-2 text-blue-700 dark:text-blue-300">
                  <Users className="h-4 w-4" />
                  <span className="text-sm font-medium">
                    Deze automatisering verwerkt ~{leadCount} beschikbare leads
                  </span>
                </div>
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader className="pb-4">
          <DialogTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5" />
            {automationId ? 'Bewerk Automatisering' : 'Nieuwe Automatisering'}
          </DialogTitle>
          
          {/* Progress indicator */}
          <div className="flex items-center gap-2 mt-4">
            {STEPS.map((step, index) => (
              <div key={step.id} className="flex items-center">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium transition-colors ${
                    step.id <= currentStep
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted text-muted-foreground'
                  }`}
                >
                  {step.id < currentStep ? <Check className="h-4 w-4" /> : step.id}
                </div>
                <div className="ml-2 hidden sm:block">
                  <div className={`text-sm font-medium ${
                    step.id <= currentStep ? 'text-foreground' : 'text-muted-foreground'
                  }`}>
                    {step.name}
                  </div>
                </div>
                {index < STEPS.length - 1 && (
                  <ArrowRight className="mx-2 h-4 w-4 text-muted-foreground hidden sm:block" />
                )}
              </div>
            ))}
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-1">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="w-6 h-6 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
            </div>
          ) : (
            renderStepContent()
          )}
        </div>

        {/* Footer with navigation */}
        <div className="flex items-center justify-between pt-4 border-t">
          <Button
            variant="outline"
            onClick={handlePrevious}
            disabled={currentStep === 1}
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Vorige
          </Button>

          <div className="text-sm text-muted-foreground">
            Stap {currentStep} van {STEPS.length}
          </div>

          {currentStep < STEPS.length ? (
            <Button
              onClick={handleNext}
              disabled={!canProceed()}
            >
              Volgende
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          ) : (
            <Button
              onClick={handleSave}
              disabled={!canProceed() || saving}
              className="bg-green-600 hover:bg-green-700 text-white"
            >
              {saving ? (
                <>
                  <div className="mr-2 w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Opslaan...
                </>
              ) : (
                <>
                  <Play className="mr-2 h-4 w-4" />
                  Opslaan & Activeren
                </>
              )}
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}