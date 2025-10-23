import { useState, useEffect } from 'react';
import { Badge, Button, Checkbox } from '@newbuildrs/ui';
import { 
  Play, 
  Pause, 
  MoreHorizontal, 
  Edit, 
  Copy, 
  Trash2, 
  ChevronDown, 
  ChevronRight,
  Clock,
  TrendingUp,
  AlertTriangle,
  CheckCircle,
  Calendar,
  Users
} from 'lucide-react';
import { formatDistanceToNow, format } from 'date-fns';
import { nl } from 'date-fns/locale';

// Types
export interface AutomationData {
  id: string;
  name: string;
  description?: string;
  is_enabled: boolean;
  template_id: string;
  schedule_cron?: string;
  last_run_at?: string;
  created_at: string;
  action_config?: {
    daily_limit?: number;
  };
  automation_templates?: {
    id: string;
    type: string;
    display_name: string;
    category: string;
  };
  // Aggregated stats (from RPC)
  stats?: {
    total_runs: number;
    success_count: number;
    failure_count: number;
    success_rate: number;
    next_run_at?: string;
    avg_duration_seconds?: number;
  };
  // Recent runs (for expander)
  recent_runs?: Array<{
    id: string;
    status: 'succeeded' | 'failed' | 'running' | 'queued';
    started_at: string;
    completed_at?: string;
    duration_seconds?: number;
    processed_count?: number;
    error_message?: string;
  }>;
}

interface AutomationsListProps {
  automations: AutomationData[];
  loading?: boolean;
  selectedIds: Set<string>;
  onSelectionChange: (selectedIds: Set<string>) => void;
  onToggleStatus: (id: string, currentStatus: boolean) => void;
  onRunNow: (id: string) => void;
  onEdit: (id: string) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
  sortField: string;
  sortDirection: 'asc' | 'desc';
  onSort: (field: string) => void;
}

// Status colors
const getStatusColor = (isEnabled: boolean) => 
  isEnabled ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300' 
            : 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300';

const getRunStatusColor = (status: string) => {
  switch (status) {
    case 'succeeded': return 'text-green-600 dark:text-green-400';
    case 'failed': return 'text-red-600 dark:text-red-400';
    case 'running': return 'text-blue-600 dark:text-blue-400';
    case 'queued': return 'text-orange-600 dark:text-orange-400';
    default: return 'text-gray-600 dark:text-gray-400';
  }
};

const getRunStatusIcon = (status: string) => {
  switch (status) {
    case 'succeeded': return <CheckCircle className="h-4 w-4" />;
    case 'failed': return <AlertTriangle className="h-4 w-4" />;
    case 'running': return <div className="h-4 w-4 border-2 border-current border-t-transparent rounded-full animate-spin" />;
    case 'queued': return <Clock className="h-4 w-4" />;
    default: return <div className="h-4 w-4 rounded-full bg-current opacity-50" />;
  }
};

// Automation type mapping
const AUTOMATION_TYPE_MAPPING = {
  'smart_conversion': { 
    name: 'Smart Conversion', 
    color: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300' 
  },
  'smart_assign': { 
    name: 'Smart Assignment', 
    color: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300' 
  },
  'email_sequence': { 
    name: 'Email Sequence', 
    color: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300' 
  },
  'lead_scoring': { 
    name: 'Lead Scoring', 
    color: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300' 
  },
  'deal_followup': { 
    name: 'Deal Follow-up', 
    color: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-300' 
  },
  'data_enrichment': { 
    name: 'Data Enrichment', 
    color: 'bg-pink-100 text-pink-800 dark:bg-pink-900/30 dark:text-pink-300' 
  },
  'custom': { 
    name: 'Custom', 
    color: 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-300' 
  }
};

export function AutomationsList({
  automations,
  loading = false,
  selectedIds,
  onSelectionChange,
  onToggleStatus,
  onRunNow,
  onEdit,
  onDuplicate,
  onDelete,
  sortField,
  sortDirection,
  onSort
}: AutomationsListProps) {
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());

  // Select all functionality
  const isAllSelected = automations.length > 0 && selectedIds.size === automations.length;
  const isIndeterminate = selectedIds.size > 0 && selectedIds.size < automations.length;

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      onSelectionChange(new Set(automations.map(a => a.id)));
    } else {
      onSelectionChange(new Set());
    }
  };

  const handleSelectRow = (id: string, checked: boolean) => {
    const newSelection = new Set(selectedIds);
    if (checked) {
      newSelection.add(id);
    } else {
      newSelection.delete(id);
    }
    onSelectionChange(newSelection);
  };

  const toggleRowExpanded = (id: string) => {
    const newExpanded = new Set(expandedRows);
    if (newExpanded.has(id)) {
      newExpanded.delete(id);
    } else {
      newExpanded.add(id);
    }
    setExpandedRows(newExpanded);
  };

  const renderSortableHeader = (field: string, label: string, className?: string) => (
    <th 
      className={`px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider cursor-pointer hover:bg-muted/50 transition-colors ${className || ''}`}
      onClick={() => onSort(field)}
    >
      <div className="flex items-center gap-1">
        {label}
        {sortField === field && (
          <div className="text-primary">
            {sortDirection === 'asc' ? '↑' : '↓'}
          </div>
        )}
      </div>
    </th>
  );

  const formatSchedule = (cronExpr?: string) => {
    if (!cronExpr) return '-';
    
    // Simple cron display (could be enhanced)
    if (cronExpr.includes('0 9 * * *')) return 'Dagelijks 09:00';
    if (cronExpr.includes('0 * * * *')) return 'Elk uur';
    if (cronExpr.includes('*/15 * * * *')) return 'Elke 15 min';
    
    return cronExpr;
  };

  if (loading) {
    return (
      <div className="border rounded-lg bg-background">
        <div className="animate-pulse">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="border-b last:border-b-0 p-4">
              <div className="flex items-center gap-4">
                <div className="h-4 w-4 bg-muted rounded"></div>
                <div className="h-4 w-32 bg-muted rounded"></div>
                <div className="h-4 w-24 bg-muted rounded"></div>
                <div className="h-4 w-16 bg-muted rounded"></div>
                <div className="ml-auto h-4 w-20 bg-muted rounded"></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="border rounded-lg bg-background overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-muted/30 border-b">
            <tr>
              {/* Selection checkbox */}
              <th className="px-4 py-3 w-12">
                <Checkbox
                  checked={isAllSelected}
                  ref={(el) => {
                    if (el) el.indeterminate = isIndeterminate;
                  }}
                  onCheckedChange={handleSelectAll}
                  aria-label="Selecteer alle automatiseringen"
                />
              </th>
              
              {/* Expand column */}
              <th className="px-2 py-3 w-8"></th>
              
              {renderSortableHeader('name', 'Naam', 'min-w-[200px]')}
              {renderSortableHeader('type', 'Type/Template', 'min-w-[140px]')}
              {renderSortableHeader('is_enabled', 'Status', 'w-24')}
              {renderSortableHeader('schedule_cron', 'Schema', 'w-32')}
              {renderSortableHeader('daily_limit', 'Daglimiet', 'w-24')}
              {renderSortableHeader('last_run_at', 'Laatste Run', 'w-32')}
              {renderSortableHeader('next_run_at', 'Volgende Run', 'w-32')}
              {renderSortableHeader('success_rate', 'Succes', 'w-20')}
              {renderSortableHeader('failure_count', 'Fouten', 'w-20')}
              
              {/* Actions */}
              <th className="px-4 py-3 w-32 text-right">Acties</th>
            </tr>
          </thead>
          <tbody>
            {automations.map((automation) => {
              const isExpanded = expandedRows.has(automation.id);
              const typeInfo = AUTOMATION_TYPE_MAPPING[automation.automation_templates?.type as keyof typeof AUTOMATION_TYPE_MAPPING] || AUTOMATION_TYPE_MAPPING.custom;
              
              return (
                <React.Fragment key={automation.id}>
                  {/* Main row */}
                  <tr 
                    className={`border-b hover:bg-muted/20 transition-colors ${
                      selectedIds.has(automation.id) ? 'bg-blue-50 dark:bg-blue-950/20' : ''
                    }`}
                  >
                    {/* Selection */}
                    <td className="px-4 py-3">
                      <Checkbox
                        checked={selectedIds.has(automation.id)}
                        onCheckedChange={(checked) => handleSelectRow(automation.id, checked as boolean)}
                      />
                    </td>
                    
                    {/* Expand toggle */}
                    <td className="px-2 py-3">
                      {automation.recent_runs && automation.recent_runs.length > 0 && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-6 w-6 p-0"
                          onClick={() => toggleRowExpanded(automation.id)}
                        >
                          {isExpanded ? (
                            <ChevronDown className="h-4 w-4" />
                          ) : (
                            <ChevronRight className="h-4 w-4" />
                          )}
                        </Button>
                      )}
                    </td>
                    
                    {/* Name */}
                    <td className="px-4 py-3">
                      <div className="font-medium text-sm">{automation.name}</div>
                      {automation.description && (
                        <div className="text-xs text-muted-foreground mt-1 line-clamp-1">
                          {automation.description}
                        </div>
                      )}
                    </td>
                    
                    {/* Type */}
                    <td className="px-4 py-3">
                      <Badge variant="secondary" className={typeInfo.color}>
                        {typeInfo.name}
                      </Badge>
                    </td>
                    
                    {/* Status with inline toggle */}
                    <td className="px-4 py-3">
                      <Button
                        variant="ghost"
                        size="sm"
                        className={`h-6 px-2 text-xs font-medium transition-all hover:scale-105 ${
                          automation.is_enabled 
                            ? 'bg-green-100 text-green-800 hover:bg-green-200 dark:bg-green-900/30 dark:text-green-300 dark:hover:bg-green-900/50'
                            : 'bg-orange-100 text-orange-800 hover:bg-orange-200 dark:bg-orange-900/30 dark:text-orange-300 dark:hover:bg-orange-900/50'
                        }`}
                        onClick={() => onToggleStatus(automation.id, automation.is_enabled)}
                      >
                        {automation.is_enabled ? 'Actief' : 'Pauze'}
                      </Button>
                    </td>
                    
                    {/* Schedule */}
                    <td className="px-4 py-3 text-sm text-muted-foreground">
                      {formatSchedule(automation.schedule_cron)}
                    </td>
                    
                    {/* Daily limit */}
                    <td className="px-4 py-3 text-sm font-mono">
                      {automation.action_config?.daily_limit || 0}
                    </td>
                    
                    {/* Last run */}
                    <td className="px-4 py-3 text-sm text-muted-foreground">
                      {automation.last_run_at 
                        ? formatDistanceToNow(new Date(automation.last_run_at), { addSuffix: true, locale: nl })
                        : 'Nooit'
                      }
                    </td>
                    
                    {/* Next run */}
                    <td className="px-4 py-3 text-sm text-muted-foreground">
                      {automation.stats?.next_run_at 
                        ? format(new Date(automation.stats.next_run_at), 'HH:mm', { locale: nl })
                        : '-'
                      }
                    </td>
                    
                    {/* Success rate */}
                    <td className="px-4 py-3 text-sm font-mono">
                      {automation.stats?.success_rate !== undefined 
                        ? `${automation.stats.success_rate}%`
                        : '-'
                      }
                    </td>
                    
                    {/* Failure count */}
                    <td className="px-4 py-3">
                      {automation.stats?.failure_count ? (
                        <Badge variant="destructive" className="text-xs">
                          {automation.stats.failure_count}
                        </Badge>
                      ) : (
                        <span className="text-sm text-muted-foreground">0</span>
                      )}
                    </td>
                    
                    {/* Actions */}
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1 justify-end">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 px-2 text-xs"
                          onClick={() => onRunNow(automation.id)}
                          disabled={!automation.is_enabled}
                        >
                          <Play className="h-3 w-3 mr-1" />
                          Run
                        </Button>
                        
                        {/* Overflow menu */}
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 w-7 p-0"
                        >
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                  
                  {/* Expanded row for recent runs */}
                  {isExpanded && automation.recent_runs && (
                    <tr>
                      <td colSpan={11} className="px-4 py-3 bg-muted/10 border-b">
                        <div className="space-y-2">
                          <div className="text-sm font-medium text-muted-foreground mb-3">
                            Laatste 5 uitvoeringen
                          </div>
                          <div className="grid gap-2">
                            {automation.recent_runs.slice(0, 5).map((run) => (
                              <div key={run.id} className="flex items-center justify-between p-2 bg-background rounded border text-sm">
                                <div className="flex items-center gap-3">
                                  <div className={`flex items-center gap-2 ${getRunStatusColor(run.status)}`}>
                                    {getRunStatusIcon(run.status)}
                                    <span className="font-medium capitalize">{run.status}</span>
                                  </div>
                                  <div className="text-muted-foreground">
                                    {format(new Date(run.started_at), 'dd/MM HH:mm', { locale: nl })}
                                  </div>
                                  {run.duration_seconds && (
                                    <div className="text-muted-foreground">
                                      {run.duration_seconds}s
                                    </div>
                                  )}
                                </div>
                                <div className="flex items-center gap-3">
                                  {run.processed_count !== undefined && (
                                    <div className="text-muted-foreground">
                                      <Users className="h-3 w-3 inline mr-1" />
                                      {run.processed_count}
                                    </div>
                                  )}
                                  {run.error_message && (
                                    <div className="text-red-600 text-xs max-w-xs truncate" title={run.error_message}>
                                      {run.error_message}
                                    </div>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}