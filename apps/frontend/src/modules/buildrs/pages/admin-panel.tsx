import { useEffect } from 'react';
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardHeader, 
  CardTitle,
  Button,
  Badge
} from '@newbuildrs/ui';
import { 
  Users, 
  Building2, 
  Zap, 
  Activity, 
  RefreshCw,
  Shield,
  AlertTriangle,
  CheckCircle,
  Clock
} from 'lucide-react';
import { useAdminPanel } from '../hooks/useAdminPanel';
import { useTenant } from '../../../contexts/TenantContext';
import { adminService } from '../services/adminService';
import BUILDRS_MODULE_CONFIG from '../module.config';

export function AdminPanel() {
  const { activeClientId } = useTenant();
  const { stats, clients, metrics, loading, error, refreshData } = useAdminPanel();

  // Security check - ensure user has admin access
  useEffect(() => {
    const checkAccess = async () => {
      if (!activeClientId) return;
      
      const hasAccess = await adminService.hasAdminAccess(activeClientId);
      if (!hasAccess) {
        console.warn('Unauthorized access attempt to admin panel');
        // TODO: Redirect to dashboard or show access denied
      }
    };

    checkAccess();
  }, [activeClientId]);

  if (!activeClientId || activeClientId !== BUILDRS_MODULE_CONFIG.requiredClientId) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="w-96">
          <CardHeader className="text-center">
            <Shield className="h-12 w-12 text-destructive mx-auto mb-4" />
            <CardTitle>Access Denied</CardTitle>
            <CardDescription>
              You don't have permission to access the admin panel.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex items-center gap-2">
          <RefreshCw className="h-5 w-5 animate-spin" />
          <span>Loading admin panel...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="w-96">
          <CardHeader className="text-center">
            <AlertTriangle className="h-12 w-12 text-destructive mx-auto mb-4" />
            <CardTitle>Error</CardTitle>
            <CardDescription>{error}</CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={refreshData} className="w-full">
              <RefreshCw className="h-4 w-4 mr-2" />
              Try Again
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const getHealthIcon = (health: string) => {
    switch (health) {
      case 'healthy':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'warning':
        return <AlertTriangle className="h-4 w-4 text-yellow-500" />;
      case 'critical':
        return <AlertTriangle className="h-4 w-4 text-red-500" />;
      default:
        return <Clock className="h-4 w-4 text-gray-500" />;
    }
  };

  const getHealthColor = (health: string) => {
    switch (health) {
      case 'healthy':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300';
      case 'warning':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300';
      case 'critical':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center">
              <Shield className="h-5 w-5 text-white" />
            </div>
            Buildrs Admin Panel
          </h1>
          <p className="text-muted-foreground mt-1">
            System overview and client management for Buildrs.ai
          </p>
        </div>
        <Button onClick={refreshData} variant="outline" size="sm">
          <RefreshCw className="h-4 w-4 mr-2" />
          Refresh
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Clients</CardTitle>
            <Building2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.totalClients || 0}</div>
            <p className="text-xs text-muted-foreground">
              Active workspaces
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Users</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.activeUsers || 0}</div>
            <p className="text-xs text-muted-foreground">
              Last 30 days
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Campaigns</CardTitle>
            <Zap className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.totalCampaigns || 0}</div>
            <p className="text-xs text-muted-foreground">
              All-time campaigns
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">System Health</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              {getHealthIcon(stats?.systemHealth || 'unknown')}
              <Badge className={getHealthColor(stats?.systemHealth || 'unknown')}>
                {stats?.systemHealth || 'Unknown'}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Overall system status
            </p>
          </CardContent>
        </Card>
      </div>

      {/* System Metrics */}
      {metrics && (
        <Card>
          <CardHeader>
            <CardTitle>System Metrics</CardTitle>
            <CardDescription>Real-time system performance indicators</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
              <div className="space-y-2">
                <div className="text-sm font-medium">CPU Usage</div>
                <div className="text-2xl font-bold">{metrics.cpuUsage.toFixed(1)}%</div>
              </div>
              <div className="space-y-2">
                <div className="text-sm font-medium">Memory</div>
                <div className="text-2xl font-bold">{metrics.memoryUsage.toFixed(1)}%</div>
              </div>
              <div className="space-y-2">
                <div className="text-sm font-medium">Disk Usage</div>
                <div className="text-2xl font-bold">{metrics.diskUsage.toFixed(1)}%</div>
              </div>
              <div className="space-y-2">
                <div className="text-sm font-medium">API Response</div>
                <div className="text-2xl font-bold">{metrics.apiResponseTime.toFixed(0)}ms</div>
              </div>
              <div className="space-y-2">
                <div className="text-sm font-medium">Error Rate</div>
                <div className="text-2xl font-bold">{metrics.errorRate.toFixed(2)}%</div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Clients Overview */}
      <Card>
        <CardHeader>
          <CardTitle>Clients Overview</CardTitle>
          <CardDescription>Recent client workspaces and their activity</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {clients.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">No clients found</p>
            ) : (
              clients.slice(0, 10).map((client) => (
                <div key={client.id} className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="space-y-1">
                    <div className="font-medium">{client.company_name}</div>
                    <div className="text-sm text-muted-foreground">{client.domain}</div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-sm">
                      <span className="font-medium">{client.userCount}</span> users
                    </div>
                    <div className="text-sm">
                      <span className="font-medium">{client.campaignCount}</span> campaigns
                    </div>
                    <Badge variant={client.status === 'active' ? 'default' : 'secondary'}>
                      {client.status}
                    </Badge>
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}