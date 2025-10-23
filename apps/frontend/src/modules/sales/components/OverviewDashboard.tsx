import React, { useState, useEffect } from 'react';
import { 
  TrendingUp, 
  Users, 
  CheckSquare, 
  Calendar,
  Target,
  ArrowUp,
  ArrowDown,
  Clock,
  Zap,
  DollarSign,
  Activity,
  AlertTriangle,
  ChevronRight,
  Star,
  MessageCircle
} from 'lucide-react';
import { Button, Card, CardContent, CardHeader, CardTitle } from '@newbuildrs/ui';
import { salesService, type SalesMetrics } from '../../../services/sales';

interface OverviewDashboardProps {
  clientId: string;
}

export const OverviewDashboard: React.FC<OverviewDashboardProps> = ({ clientId }) => {
  const [metrics, setMetrics] = useState<SalesMetrics | null>(null);
  const [aiInsights, setAiInsights] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadDashboardData = async () => {
      try {
        setIsLoading(true);
        const [metricsData, insightsData] = await Promise.all([
          salesService.getSalesMetrics(clientId),
          salesService.getAIInsights(clientId)
        ]);
        
        setMetrics(metricsData);
        setAiInsights(insightsData);
      } catch (error) {
        console.error('Failed to load dashboard data:', error);
      } finally {
        setIsLoading(false);
      }
    };

    if (clientId) {
      loadDashboardData();
    }
  }, [clientId]);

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
      minimumFractionDigits: 0,
      maximumFractionDigits: 1
    }).format(value);
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'text-red-600 bg-red-50 border-red-200';
      case 'medium': return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'low': return 'text-green-600 bg-green-50 border-green-200';
      default: return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const getActionIcon = (type: string) => {
    switch (type) {
      case 'follow_up': return CheckSquare;
      case 'meeting': return Calendar;
      case 'email': return MessageCircle;
      case 'call': return Activity;
      default: return Clock;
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
    <div className="h-full overflow-auto">
      <div className="p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Sales Overzicht</h1>
            <p className="text-muted-foreground">AI-powered cockpit voor dagelijkse sales activiteiten</p>
          </div>
          <div className="text-right">
            <p className="text-sm text-muted-foreground">Laatste update</p>
            <p className="font-medium">{new Date().toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' })}</p>
          </div>
        </div>

        {/* Key Metrics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Pipeline Waarde</p>
                  <p className="text-2xl font-bold text-foreground">
                    {metrics ? formatCurrency(metrics.totalValue) : '€0'}
                  </p>
                  <div className="flex items-center gap-1 mt-1">
                    <ArrowUp className="h-3 w-3 text-green-600" />
                    <span className="text-xs text-green-600">+12% deze maand</span>
                  </div>
                </div>
                <div className="p-2 bg-primary/10 rounded-lg">
                  <DollarSign className="h-5 w-5 text-primary" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Actieve Deals</p>
                  <p className="text-2xl font-bold text-foreground">
                    {metrics?.totalDeals || 0}
                  </p>
                  <div className="flex items-center gap-1 mt-1">
                    <ArrowUp className="h-3 w-3 text-green-600" />
                    <span className="text-xs text-green-600">+3 deze week</span>
                  </div>
                </div>
                <div className="p-2 bg-blue-50 rounded-lg">
                  <TrendingUp className="h-5 w-5 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Conversie Ratio</p>
                  <p className="text-2xl font-bold text-foreground">
                    {metrics ? formatPercentage(metrics.conversionRate) : '0%'}
                  </p>
                  <div className="flex items-center gap-1 mt-1">
                    <ArrowDown className="h-3 w-3 text-red-600" />
                    <span className="text-xs text-red-600">-2% vs vorige maand</span>
                  </div>
                </div>
                <div className="p-2 bg-green-50 rounded-lg">
                  <Target className="h-5 w-5 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Response Rate</p>
                  <p className="text-2xl font-bold text-foreground">
                    {metrics ? formatPercentage(metrics.responseRate) : '0%'}
                  </p>
                  <div className="flex items-center gap-1 mt-1">
                    <ArrowUp className="h-3 w-3 text-green-600" />
                    <span className="text-xs text-green-600">+5% deze week</span>
                  </div>
                </div>
                <div className="p-2 bg-purple-50 rounded-lg">
                  <Activity className="h-5 w-5 text-purple-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Daily Actions */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <Zap className="h-5 w-5 text-orange-600" />
                  Dagelijkse Acties
                </CardTitle>
                <span className="text-xs bg-orange-100 text-orange-800 px-2 py-1 rounded-full">
                  {aiInsights?.dailyActions?.length || 0} acties
                </span>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {aiInsights?.dailyActions?.length > 0 ? (
                aiInsights.dailyActions.slice(0, 5).map((action: any, index: number) => {
                  const Icon = getActionIcon(action.type);
                  return (
                    <div key={index} className="flex items-start gap-3 p-3 bg-muted/20 rounded-lg">
                      <div className="p-1.5 bg-background rounded-md">
                        <Icon className="h-4 w-4 text-muted-foreground" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-medium text-sm">{action.title}</p>
                          <span className={`text-xs px-1.5 py-0.5 rounded border ${getPriorityColor(action.priority)}`}>
                            {action.priority}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">{action.description}</p>
                      </div>
                      <Button variant="ghost" size="sm" className="p-1 h-auto">
                        <ChevronRight className="h-3 w-3" />
                      </Button>
                    </div>
                  );
                })
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <Clock className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">Geen acties voor vandaag</p>
                  <p className="text-xs">Je bent helemaal bij!</p>
                </div>
              )}
              
              {aiInsights?.dailyActions?.length > 5 && (
                <Button variant="outline" className="w-full text-sm">
                  Bekijk alle {aiInsights.dailyActions.length} acties
                </Button>
              )}
            </CardContent>
          </Card>

          {/* AI Recommendations */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <Star className="h-5 w-5 text-yellow-600" />
                  AI Aanbevelingen
                </CardTitle>
                <span className="text-xs bg-yellow-100 text-yellow-800 px-2 py-1 rounded-full">
                  {aiInsights?.recommendations?.length || 0} tips
                </span>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {aiInsights?.recommendations?.length > 0 ? (
                aiInsights.recommendations.map((rec: any, index: number) => (
                  <div key={index} className="flex items-start gap-3 p-3 bg-muted/20 rounded-lg">
                    <div className="p-1.5 bg-background rounded-md">
                      {rec.type === 'deal_risk' && <AlertTriangle className="h-4 w-4 text-red-600" />}
                      {rec.type === 'opportunity' && <Target className="h-4 w-4 text-green-600" />}
                      {rec.type === 'optimization' && <Zap className="h-4 w-4 text-blue-600" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-sm">{rec.title}</p>
                        <span className={`text-xs px-1.5 py-0.5 rounded border ${getPriorityColor(rec.impact)}`}>
                          {rec.impact} impact
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">{rec.description}</p>
                    </div>
                    <Button variant="ghost" size="sm" className="p-1 h-auto">
                      <ChevronRight className="h-3 w-3" />
                    </Button>
                  </div>
                ))
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <Star className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">Geen aanbevelingen</p>
                  <p className="text-xs">AI analyseert je data...</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Quick Stats Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4 text-center">
              <div className="p-2 bg-blue-50 rounded-lg w-fit mx-auto mb-2">
                <CheckSquare className="h-5 w-5 text-blue-600" />
              </div>
              <p className="text-xl font-bold">{metrics?.activeTasks || 0}</p>
              <p className="text-xs text-muted-foreground">Actieve taken</p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4 text-center">
              <div className="p-2 bg-green-50 rounded-lg w-fit mx-auto mb-2">
                <Calendar className="h-5 w-5 text-green-600" />
              </div>
              <p className="text-xl font-bold">{metrics?.upcomingMeetings || 0}</p>
              <p className="text-xs text-muted-foreground">Meetings gepland</p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4 text-center">
              <div className="p-2 bg-purple-50 rounded-lg w-fit mx-auto mb-2">
                <Clock className="h-5 w-5 text-purple-600" />
              </div>
              <p className="text-xl font-bold">{metrics?.averageSalesCycle || 0}d</p>
              <p className="text-xs text-muted-foreground">Gem. sales cyclus</p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4 text-center">
              <div className="p-2 bg-orange-50 rounded-lg w-fit mx-auto mb-2">
                <TrendingUp className="h-5 w-5 text-orange-600" />
              </div>
              <p className="text-xl font-bold">{metrics?.pipelineVelocity?.toFixed(1) || 0}x</p>
              <p className="text-xs text-muted-foreground">Pipeline snelheid</p>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle>Snelle Acties</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <Button variant="outline" className="h-auto p-4 flex flex-col gap-2">
                <Users className="h-5 w-5" />
                <span className="text-sm">Nieuwe Deal</span>
              </Button>
              <Button variant="outline" className="h-auto p-4 flex flex-col gap-2">
                <Calendar className="h-5 w-5" />
                <span className="text-sm">Meeting Plannen</span>
              </Button>
              <Button variant="outline" className="h-auto p-4 flex flex-col gap-2">
                <CheckSquare className="h-5 w-5" />
                <span className="text-sm">Taak Toevoegen</span>
              </Button>
              <Button variant="outline" className="h-auto p-4 flex flex-col gap-2">
                <MessageCircle className="h-5 w-5" />
                <span className="text-sm">AI Vraag</span>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};