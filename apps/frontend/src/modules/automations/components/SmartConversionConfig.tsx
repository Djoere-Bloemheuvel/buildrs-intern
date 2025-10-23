import { useState, useEffect } from 'react';
import { Button, Card, Badge, Input, Checkbox } from '@newbuildrs/ui';
import { 
  Settings, 
  Zap, 
  Users, 
  TrendingUp, 
  Calendar,
  AlertCircle,
  CheckCircle,
  Filter,
  Building,
  MapPin,
  Briefcase,
  Hash
} from 'lucide-react';
import { smartConversionApi } from '../services/smartConversionApi';
import type { SmartConversionConfig as TSmartConversionConfig, SmartConversionStats, SmartConversionFilters } from '../services/smartConversionApi';
import { logger } from '@newbuildrs/utils';

interface SmartConversionConfigProps {
  onConfigChange?: (config: TSmartConversionConfig) => void;
}

export function SmartConversionConfig({ onConfigChange }: SmartConversionConfigProps) {
  const [config, setConfig] = useState<TSmartConversionConfig | null>(null);
  const [stats, setStats] = useState<SmartConversionStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  
  // Form state
  const [formData, setFormData] = useState({
    isEnabled: false,
    dailyLeadQuota: 10,
    filters: {
      functionGroup: [] as string[],
      industry: [] as string[],
      subIndustry: [] as string[],
      location: [] as string[],
      companySize: { min: undefined as number | undefined, max: undefined as number | undefined }
    } as SmartConversionFilters
  });

  // Toast state
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | null }>({ message: '', type: null });

  // Toast helper
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast({ message: '', type: null }), 3000);
  };

  // Load configuration and stats
  const loadData = async () => {
    try {
      setError(null);
      const [configData, statsData] = await Promise.all([
        smartConversionApi.getConfig(),
        smartConversionApi.getTodayStats()
      ]);

      setConfig(configData);
      setStats(statsData);

      // Initialize form with existing config or defaults
      if (configData) {
        setFormData({
          isEnabled: configData.isEnabled,
          dailyLeadQuota: configData.dailyLeadQuota,
          filters: configData.filters || {
            functionGroup: [],
            industry: [],
            subIndustry: [],
            location: [],
            companySize: {}
          }
        });
      }

      onConfigChange?.(configData);
    } catch (error) {
      logger.error('Error loading Smart Conversion data:', error);
      setError(error instanceof Error ? error.message : 'Fout bij laden van configuratie');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Save configuration
  const handleSave = async () => {
    try {
      setSaving(true);
      setError(null);

      await smartConversionApi.upsertConfig(formData);
      
      showToast('Smart Conversion configuratie opgeslagen', 'success');
      setIsEditing(false);
      
      // Reload data to get updated config
      await loadData();
    } catch (error) {
      logger.error('Error saving configuration:', error);
      const message = error instanceof Error ? error.message : 'Fout bij opslaan van configuratie';
      setError(message);
      showToast(message, 'error');
    } finally {
      setSaving(false);
    }
  };

  // Cancel editing
  const handleCancel = () => {
    setIsEditing(false);
    setError(null);
    
    // Reset form to current config
    if (config) {
      setFormData({
        isEnabled: config.isEnabled,
        dailyLeadQuota: config.dailyLeadQuota,
        filters: config.filters || {
          functionGroup: [],
          industry: [],
          subIndustry: [],
          location: [],
          companySize: {}
        }
      });
    }
  };


  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-primary/20 border-t-primary rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-sm text-muted-foreground">Smart Conversion configuratie laden...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
            <Zap className="h-6 w-6 text-blue-600 dark:text-blue-400" />
          </div>
          <div>
            <h2 className="text-xl font-semibold">Smart Conversion</h2>
            <p className="text-sm text-muted-foreground">
              Automatische lead conversie naar contacts op basis van filters
            </p>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          
          {isEditing ? (
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleCancel}
                disabled={saving}
              >
                Annuleren
              </Button>
              <Button
                size="sm"
                onClick={handleSave}
                disabled={saving}
              >
                {saving ? 'Opslaan...' : 'Opslaan'}
              </Button>
            </div>
          ) : (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsEditing(true)}
            >
              <Settings className="h-4 w-4 mr-2" />
              Configureren
            </Button>
          )}
        </div>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="p-4">
            <div className="flex items-center gap-3">
              <Calendar className="h-5 w-5 text-blue-600" />
              <div>
                <p className="text-sm text-muted-foreground">Vandaag geclaimd</p>
                <p className="text-2xl font-bold">{stats.claimed_count}</p>
              </div>
            </div>
          </Card>

          <Card className="p-4">
            <div className="flex items-center gap-3">
              <TrendingUp className="h-5 w-5 text-green-600" />
              <div>
                <p className="text-sm text-muted-foreground">Dagelijks quotum</p>
                <p className="text-2xl font-bold">{stats.daily_quota}</p>
              </div>
            </div>
          </Card>

          <Card className="p-4">
            <div className="flex items-center gap-3">
              <Users className="h-5 w-5 text-orange-600" />
              <div>
                <p className="text-sm text-muted-foreground">Resterend</p>
                <p className="text-2xl font-bold">{stats.remaining}</p>
              </div>
            </div>
          </Card>

          <Card className="p-4">
            <div className="flex items-center gap-3">
              {stats.is_enabled ? (
                <CheckCircle className="h-5 w-5 text-green-600" />
              ) : (
                <AlertCircle className="h-5 w-5 text-red-600" />
              )}
              <div>
                <p className="text-sm text-muted-foreground">Status</p>
                <Badge variant={stats.is_enabled ? "default" : "secondary"}>
                  {stats.is_enabled ? 'Actief' : 'Inactief'}
                </Badge>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* Configuration Form */}
      <Card className="p-6">
        <div className="space-y-6">
          {/* Basic Settings */}
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-medium">Smart Conversion inschakelen</h3>
              <p className="text-sm text-muted-foreground">
                Schakel automatische lead conversie in of uit
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Checkbox
                checked={formData.isEnabled}
                onCheckedChange={(checked) =>
                  setFormData(prev => ({ ...prev, isEnabled: Boolean(checked) }))
                }
                disabled={!isEditing}
                id="sc-enabled"
              />
              <label htmlFor="sc-enabled" className="text-sm select-none cursor-pointer">
                {formData.isEnabled ? 'Ingeschakeld' : 'Uitgeschakeld'}
              </label>
            </div>
          </div>

          {/* Daily Quota */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Dagelijks quotum</label>
            <div className="flex items-center gap-2">
              <Hash className="h-4 w-4 text-muted-foreground" />
              <Input
                type="number"
                min="1"
                max="100"
                value={formData.dailyLeadQuota}
                onChange={(e) => 
                  setFormData(prev => ({ 
                    ...prev, 
                    dailyLeadQuota: parseInt(e.target.value) || 1 
                  }))
                }
                disabled={!isEditing}
                className="w-32"
              />
              <span className="text-sm text-muted-foreground">leads per dag</span>
            </div>
            <p className="text-xs text-muted-foreground">
              Maximum aantal leads dat per dag geconverteerd wordt naar contacts
            </p>
          </div>

          {/* Filters Section */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4" />
              <h3 className="text-lg font-medium">Filters</h3>
            </div>
            
            {/* Function Group Filter */}
            <div className="space-y-2">
              <label className="text-sm font-medium flex items-center gap-2">
                <Briefcase className="h-4 w-4" />
                Functiegroepen
              </label>
              <Input
                placeholder="IT, Sales, Executive (komma gescheiden)"
                value={formData.filters.functionGroup?.join(', ') || ''}
                onChange={(e) => 
                  setFormData(prev => ({
                    ...prev,
                    filters: {
                      ...prev.filters,
                      functionGroup: e.target.value.split(',').map(s => s.trim()).filter(Boolean)
                    }
                  }))
                }
                disabled={!isEditing}
              />
            </div>

            {/* Industry Filter */}
            <div className="space-y-2">
              <label className="text-sm font-medium flex items-center gap-2">
                <Building className="h-4 w-4" />
                Industrieën
              </label>
              <Input
                placeholder="Technology, Healthcare, Finance (komma gescheiden)"
                value={formData.filters.industry?.join(', ') || ''}
                onChange={(e) => 
                  setFormData(prev => ({
                    ...prev,
                    filters: {
                      ...prev.filters,
                      industry: e.target.value.split(',').map(s => s.trim()).filter(Boolean)
                    }
                  }))
                }
                disabled={!isEditing}
              />
            </div>

            {/* Location Filter */}
            <div className="space-y-2">
              <label className="text-sm font-medium flex items-center gap-2">
                <MapPin className="h-4 w-4" />
                Locaties
              </label>
              <Input
                placeholder="Nederland, Verenigde Staten (komma gescheiden)"
                value={formData.filters.location?.join(', ') || ''}
                onChange={(e) => 
                  setFormData(prev => ({
                    ...prev,
                    filters: {
                      ...prev.filters,
                      location: e.target.value.split(',').map(s => s.trim()).filter(Boolean)
                    }
                  }))
                }
                disabled={!isEditing}
              />
            </div>

            {/* Company Size Filter */}
            <div className="space-y-2">
              <label className="text-sm font-medium flex items-center gap-2">
                <Users className="h-4 w-4" />
                Bedrijfsgrootte
              </label>
              <div className="flex items-center gap-2">
                <Input
                  type="number"
                  placeholder="Min"
                  value={formData.filters.companySize?.min || ''}
                  onChange={(e) => 
                    setFormData(prev => ({
                      ...prev,
                      filters: {
                        ...prev.filters,
                        companySize: {
                          ...prev.filters.companySize,
                          min: e.target.value ? parseInt(e.target.value) : undefined
                        }
                      }
                    }))
                  }
                  disabled={!isEditing}
                  className="w-24"
                />
                <span className="text-muted-foreground">-</span>
                <Input
                  type="number"
                  placeholder="Max"
                  value={formData.filters.companySize?.max || ''}
                  onChange={(e) => 
                    setFormData(prev => ({
                      ...prev,
                      filters: {
                        ...prev.filters,
                        companySize: {
                          ...prev.filters.companySize,
                          max: e.target.value ? parseInt(e.target.value) : undefined
                        }
                      }
                    }))
                  }
                  disabled={!isEditing}
                  className="w-24"
                />
                <span className="text-sm text-muted-foreground">werknemers</span>
              </div>
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="flex items-center gap-2 p-3 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800 rounded-md">
              <AlertCircle className="h-4 w-4 text-red-600" />
              <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
            </div>
          )}
        </div>
      </Card>

      {/* Toast */}
      {toast.type && (
        <div className="fixed top-4 right-4 z-50 animate-in slide-in-from-right duration-200">
          <div className={`
            px-4 py-2 rounded-md shadow-lg text-sm font-medium
            ${toast.type === 'success' 
              ? 'bg-green-600 text-white' 
              : 'bg-red-600 text-white'
            }
          `}>
            {toast.message}
          </div>
        </div>
      )}
    </div>
  );
}