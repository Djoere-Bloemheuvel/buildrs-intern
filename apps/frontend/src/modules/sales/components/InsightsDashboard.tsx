import React, { useState, useEffect } from 'react';
import { 
  BarChart3, 
  TrendingUp, 
  TrendingDown, 
  Target, 
  DollarSign,
  Users,
  Clock,
  Zap,
  Activity,
  PieChart,
  Filter,
  Download,
  RefreshCw,
  Calendar,
  ArrowUp,
  ArrowDown,
  Minus
} from 'lucide-react';
import { 
  Button, 
  Card, 
  CardContent, 
  CardHeader, 
  CardTitle,
  Badge,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  useToast
} from '@newbuildrs/ui';
import { salesService, type SalesMetrics } from '../../../services/sales';

interface InsightsDashboardProps {
  clientId: string;
}

type TimeRange = '7d' | '30d' | '90d' | '1y';
type MetricType = 'revenue' | 'deals' | 'conversion' | 'activity';

interface MetricCard {
  title: string;
  value: string | number;
  change: number;
  changeLabel: string;
  icon: React.ComponentType<any>;
  color: string;
  format: 'currency' | 'number' | 'percentage';
}

interface ChartData {
  labels: string[];
  datasets: Array<{
    label: string;
    data: number[];
    backgroundColor?: string;
    borderColor?: string;
  }>;
}

export const InsightsDashboard: React.FC<InsightsDashboardProps> = ({ clientId }) => {
  const { toast } = useToast();
  const [metrics, setMetrics] = useState<SalesMetrics | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [timeRange, setTimeRange] = useState<TimeRange>('30d');
  const [selectedMetric, setSelectedMetric] = useState<MetricType>('revenue');

  useEffect(() => {
    const loadInsights = async () => {
      try {
        setIsLoading(true);
        
        // Calculate date range based on selection
        const endDate = new Date();
        const startDate = new Date();
        
        switch (timeRange) {
          case '7d':
            startDate.setDate(startDate.getDate() - 7);
            break;
          case '30d':
            startDate.setDate(startDate.getDate() - 30);
            break;
          case '90d':
            startDate.setDate(startDate.getDate() - 90);
            break;
          case '1y':
            startDate.setFullYear(startDate.getFullYear() - 1);
            break;
        }

        const metricsData = await salesService.getSalesMetrics(clientId, {
          startDate: startDate.toISOString(),
          endDate: endDate.toISOString()
        });
        
        setMetrics(metricsData);
      } catch (error) {
        console.error('Failed to load insights:', error);
        toast({
          title: 'Fout bij laden analytics',
          description: 'Er is een fout opgetreden bij het laden van de analytics data',
          variant: 'destructive'
        });
      } finally {
        setIsLoading(false);
      }
    };

    if (clientId) {
      loadInsights();
    }
  }, [clientId, timeRange, toast]);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('nl-NL', { 
      style: 'currency', 
      currency: 'EUR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
      notation: value >= 1000000 ? 'compact' : 'standard'
    }).format(value);
  };

  const formatPercentage = (value: number) => {
    return new Intl.NumberFormat('nl-NL', { 
      style: 'percent',
      minimumFractionDigits: 1,
      maximumFractionDigits: 1
    }).format(value);
  };

  const formatNumber = (value: number) => {
    return new Intl.NumberFormat('nl-NL').format(value);
  };

  const getChangeIcon = (change: number) => {
    if (change > 0) return ArrowUp;
    if (change < 0) return ArrowDown;
    return Minus;
  };

  const getChangeColor = (change: number) => {
    if (change > 0) return 'text-green-600';
    if (change < 0) return 'text-red-600';
    return 'text-gray-600';
  };

  const formatValue = (value: number | string, format: 'currency' | 'number' | 'percentage') => {
    const numValue = typeof value === 'string' ? parseFloat(value) : value;
    
    switch (format) {
      case 'currency':
        return formatCurrency(numValue);
      case 'percentage':
        return formatPercentage(numValue);
      case 'number':
        return formatNumber(numValue);
      default:
        return value.toString();
    }
  };

  const getTimeRangeLabel = (range: TimeRange) => {
    switch (range) {
      case '7d': return 'Laatste 7 dagen';
      case '30d': return 'Laatste 30 dagen';
      case '90d': return 'Laatste 90 dagen';
      case '1y': return 'Laatste jaar';
      default: return 'Laatste 30 dagen';
    }
  };

  // Mock data for demonstration - in real app this would come from API
  const metricCards: MetricCard[] = metrics ? [
    {
      title: 'Pipeline Waarde',
      value: metrics.totalValue,
      change: 0.12,
      changeLabel: 'vs vorige periode',
      icon: DollarSign,
      color: 'text-green-600',
      format: 'currency'
    },
    {
      title: 'Actieve Deals',
      value: metrics.totalDeals,
      change: 0.08,
      changeLabel: 'vs vorige periode',
      icon: Target,
      color: 'text-blue-600',
      format: 'number'
    },
    {
      title: 'Conversie Ratio',
      value: metrics.conversionRate,
      change: -0.03,
      changeLabel: 'vs vorige periode',
      icon: TrendingUp,
      color: 'text-purple-600',
      format: 'percentage'
    },
    {
      title: 'Gem. Deal Waarde',
      value: metrics.averageDealValue,
      change: 0.15,
      changeLabel: 'vs vorige periode',
      icon: BarChart3,
      color: 'text-orange-600',
      format: 'currency'
    },
    {
      title: 'Response Rate',
      value: metrics.responseRate,
      change: 0.05,
      changeLabel: 'vs vorige periode',
      icon: Activity,
      color: 'text-emerald-600',
      format: 'percentage'
    },
    {
      title: 'Pipeline Snelheid',
      value: metrics.pipelineVelocity,
      change: 0.22,
      changeLabel: 'vs vorige periode',
      icon: Zap,
      color: 'text-yellow-600',
      format: 'number'
    }
  ] : [];

  // Mock chart data - in real app this would come from API
  const chartData = {
    revenue: {
      labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4'],
      datasets: [{
        label: 'Pipeline Waarde',
        data: [120000, 135000, 128000, 142000],
        backgroundColor: 'rgba(34, 197, 94, 0.1)',
        borderColor: 'rgb(34, 197, 94)'
      }]
    },
    deals: {
      labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4'],
      datasets: [{
        label: 'Nieuwe Deals',
        data: [12, 15, 11, 18],
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        borderColor: 'rgb(59, 130, 246)'
      }]
    },
    conversion: {
      labels: ['Lead', 'Qualified', 'Proposal', 'Negotiation', 'Won'],
      datasets: [{
        label: 'Conversie Rate',
        data: [100, 65, 45, 30, 25],
        backgroundColor: 'rgba(147, 51, 234, 0.1)',
        borderColor: 'rgb(147, 51, 234)'
      }]
    },
    activity: {
      labels: ['Ma', 'Di', 'Wo', 'Do', 'Vr', 'Za', 'Zo'],
      datasets: [{
        label: 'Activiteiten',
        data: [45, 52, 48, 61, 55, 23, 12],
        backgroundColor: 'rgba(249, 115, 22, 0.1)',
        borderColor: 'rgb(249, 115, 22)'
      }]
    }
  };

  if (isLoading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      {/* Header & Controls */}
      <div className="p-6 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="space-y-4">
          {/* Title and Controls */}
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-semibold text-foreground">Sales Analytics</h2>
              <p className="text-sm text-muted-foreground">
                Prestaties & inzichten • {getTimeRangeLabel(timeRange)}
              </p>
            </div>
            
            <div className="flex items-center gap-3">
              <Select value={timeRange} onValueChange={(value: TimeRange) => setTimeRange(value)}>
                <SelectTrigger className="w-40">
                  <Calendar className="h-4 w-4 mr-2" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="7d">Laatste 7 dagen</SelectItem>
                  <SelectItem value="30d">Laatste 30 dagen</SelectItem>
                  <SelectItem value="90d">Laatste 90 dagen</SelectItem>
                  <SelectItem value="1y">Laatste jaar</SelectItem>
                </SelectContent>
              </Select>
              
              <Button variant="outline" size="sm">
                <RefreshCw className="h-4 w-4 mr-2" />
                Vernieuwen
              </Button>
              
              <Button variant="outline" size="sm">
                <Download className="h-4 w-4 mr-2" />
                Exporteren
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto p-6">
        <div className="space-y-6">
          {/* Key Metrics Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {metricCards.map((metric, index) => {
              const ChangeIcon = getChangeIcon(metric.change);
              
              return (
                <Card key={index}>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="space-y-2">
                        <p className="text-sm text-muted-foreground">{metric.title}</p>
                        <p className="text-2xl font-bold text-foreground">
                          {formatValue(metric.value, metric.format)}
                        </p>
                        <div className={`flex items-center gap-1 text-sm ${getChangeColor(metric.change)}`}>
                          <ChangeIcon className="h-3 w-3" />
                          <span>{formatPercentage(Math.abs(metric.change))}</span>
                          <span className="text-muted-foreground">{metric.changeLabel}</span>
                        </div>
                      </div>
                      <div className={`p-3 rounded-lg bg-opacity-10 ${metric.color.replace('text-', 'bg-')}`}>
                        <metric.icon className={`h-6 w-6 ${metric.color}`} />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {/* Charts Section */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Main Chart */}
            <Card className="lg:col-span-2">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2">
                    <BarChart3 className="h-5 w-5" />
                    Performance Trends
                  </CardTitle>
                  <Select value={selectedMetric} onValueChange={(value: MetricType) => setSelectedMetric(value)}>
                    <SelectTrigger className="w-40">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="revenue">Pipeline Waarde</SelectItem>
                      <SelectItem value="deals">Nieuwe Deals</SelectItem>
                      <SelectItem value="conversion">Conversie Rate</SelectItem>
                      <SelectItem value="activity">Activiteiten</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardHeader>
              <CardContent>
                {/* Placeholder for chart - in real app would use Chart.js or similar */}
                <div className="h-64 bg-muted/20 rounded-lg flex items-center justify-center">
                  <div className="text-center space-y-2">
                    <BarChart3 className="h-8 w-8 mx-auto text-muted-foreground" />
                    <p className="text-sm text-muted-foreground">
                      {chartData[selectedMetric]?.datasets[0]?.label} Chart
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Chart component would be rendered here with {chartData[selectedMetric]?.labels.join(', ')}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Detailed Analytics */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Pipeline Health */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Target className="h-5 w-5" />
                  Pipeline Health
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Deals in Pipeline</span>
                    <span className="font-medium">{metrics?.totalDeals || 0}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Totale Waarde</span>
                    <span className="font-medium">{formatCurrency(metrics?.totalValue || 0)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Gem. Deal Grootte</span>
                    <span className="font-medium">{formatCurrency(metrics?.averageDealValue || 0)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Conversie Ratio</span>
                    <span className="font-medium">{formatPercentage(metrics?.conversionRate || 0)}</span>
                  </div>
                </div>
                
                <div className="pt-3 border-t border-border">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">Pipeline Verdeling</span>
                  </div>
                  <div className="space-y-2">
                    {['Lead', 'Qualified', 'Proposal', 'Negotiation'].map((stage, index) => (
                      <div key={stage} className="flex items-center justify-between">
                        <span className="text-sm text-muted-foreground">{stage}</span>
                        <div className="flex items-center gap-2">
                          <div className="w-16 h-2 bg-muted rounded-full overflow-hidden">
                            <div 
                              className="h-full bg-primary rounded-full"
                              style={{ width: `${100 - (index * 20)}%` }}
                            />
                          </div>
                          <span className="text-sm font-medium w-8 text-right">
                            {Math.max(0, 20 - (index * 3))}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Activity Insights */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="h-5 w-5" />
                  Activiteit Inzichten
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Actieve Taken</span>
                    <span className="font-medium">{metrics?.activeTasks || 0}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Komende Meetings</span>
                    <span className="font-medium">{metrics?.upcomingMeetings || 0}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Response Rate</span>
                    <span className="font-medium">{formatPercentage(metrics?.responseRate || 0)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Gem. Sales Cyclus</span>
                    <span className="font-medium">{metrics?.averageSalesCycle || 0} dagen</span>
                  </div>
                </div>

                <div className="pt-3 border-t border-border">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-sm font-medium">Top Acties</span>
                  </div>
                  <div className="space-y-2">
                    {[
                      { action: 'Email Follow-ups', count: 23, color: 'bg-blue-500' },
                      { action: 'LinkedIn Berichten', count: 18, color: 'bg-purple-500' },
                      { action: 'Meeting Prep', count: 12, color: 'bg-green-500' },
                      { action: 'Deal Updates', count: 8, color: 'bg-orange-500' }
                    ].map((item) => (
                      <div key={item.action} className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className={`w-2 h-2 rounded-full ${item.color}`} />
                          <span className="text-sm text-muted-foreground">{item.action}</span>
                        </div>
                        <span className="text-sm font-medium">{item.count}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* AI Insights */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Zap className="h-5 w-5 text-yellow-600" />
                AI Prestatie Inzichten
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                  <div className="flex items-start gap-3">
                    <TrendingUp className="h-5 w-5 text-blue-600 mt-0.5" />
                    <div>
                      <h4 className="font-medium text-blue-900">Sterkste Pipeline Stage</h4>
                      <p className="text-sm text-blue-700 mt-1">
                        Je 'Proposal' stage heeft een conversie van 78%, significant hoger dan gemiddeld
                      </p>
                    </div>
                  </div>
                </div>

                <div className="p-4 bg-orange-50 border border-orange-200 rounded-lg">
                  <div className="flex items-start gap-3">
                    <Clock className="h-5 w-5 text-orange-600 mt-0.5" />
                    <div>
                      <h4 className="font-medium text-orange-900">Optimalisatie Kans</h4>
                      <p className="text-sm text-orange-700 mt-1">
                        Deals blijven 23% langer in 'Qualified' stage dan benchmark
                      </p>
                    </div>
                  </div>
                </div>

                <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                  <div className="flex items-start gap-3">
                    <Users className="h-5 w-5 text-green-600 mt-0.5" />
                    <div>
                      <h4 className="font-medium text-green-900">Top Performer</h4>
                      <p className="text-sm text-green-700 mt-1">
                        Je response rate van 67% is 15% hoger dan industry benchmark
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};