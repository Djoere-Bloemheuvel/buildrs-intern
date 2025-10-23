// Buildrs module types

export interface AdminPanelStats {
  totalClients: number;
  activeUsers: number;
  totalCampaigns: number;
  systemHealth: 'healthy' | 'warning' | 'critical';
}

export interface ClientOverview {
  id: string;
  company_name: string;
  domain: string;
  created_at: string;
  status: 'active' | 'inactive' | 'suspended';
  userCount: number;
  campaignCount: number;
  lastActivity: string;
}

export interface SystemMetrics {
  cpuUsage: number;
  memoryUsage: number;
  diskUsage: number;
  apiResponseTime: number;
  errorRate: number;
}

export interface BuildrsAdminContextType {
  stats: AdminPanelStats | null;
  clients: ClientOverview[];
  metrics: SystemMetrics | null;
  loading: boolean;
  error: string | null;
  refreshData: () => Promise<void>;
}