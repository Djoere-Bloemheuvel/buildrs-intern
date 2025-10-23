import { useState, useEffect, useCallback } from 'react';
import { adminService } from '../services/adminService';
import type { AdminPanelStats, ClientOverview, SystemMetrics, BuildrsAdminContextType } from '../types';

export const useAdminPanel = (): BuildrsAdminContextType => {
  const [stats, setStats] = useState<AdminPanelStats | null>(null);
  const [clients, setClients] = useState<ClientOverview[]>([]);
  const [metrics, setMetrics] = useState<SystemMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refreshData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch all data in parallel
      const [statsData, clientsData, metricsData] = await Promise.all([
        adminService.getAdminStats(),
        adminService.getClientsOverview(),
        adminService.getSystemMetrics(),
      ]);

      setStats(statsData);
      setClients(clientsData);
      setMetrics(metricsData);
    } catch (err) {
      console.error('Error refreshing admin data:', err);
      setError(err instanceof Error ? err.message : 'Failed to load admin data');
    } finally {
      setLoading(false);
    }
  }, []);

  // Load data on mount
  useEffect(() => {
    refreshData();
  }, [refreshData]);

  return {
    stats,
    clients,
    metrics,
    loading,
    error,
    refreshData,
  };
};