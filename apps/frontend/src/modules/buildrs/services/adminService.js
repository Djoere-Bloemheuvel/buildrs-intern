import { supabase } from '../../../services/supabase';
class AdminService {
    // Get overall admin panel statistics
    async getAdminStats() {
        try {
            // Get total clients count
            const { count: totalClients } = await supabase
                .from('clients')
                .select('*', { count: 'exact', head: true });
            // Get active users count (users who logged in last 30 days)
            const thirtyDaysAgo = new Date();
            thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
            const { count: activeUsers } = await supabase
                .from('users')
                .select('*', { count: 'exact', head: true })
                .gte('last_sign_in_at', thirtyDaysAgo.toISOString());
            // Get total campaigns count
            const { count: totalCampaigns } = await supabase
                .from('campaigns')
                .select('*', { count: 'exact', head: true });
            return {
                totalClients: totalClients || 0,
                activeUsers: activeUsers || 0,
                totalCampaigns: totalCampaigns || 0,
                systemHealth: 'healthy', // TODO: Implement actual health check
            };
        }
        catch (error) {
            console.error('Error fetching admin stats:', error);
            throw error;
        }
    }
    // Get clients overview
    async getClientsOverview() {
        try {
            const { data: clients, error } = await supabase
                .from('clients')
                .select(`
          id,
          company_name,
          domain,
          created_at,
          users!inner(id),
          campaigns(id)
        `)
                .order('created_at', { ascending: false });
            if (error)
                throw error;
            return (clients || []).map(client => ({
                id: client.id,
                company_name: client.company_name || 'Unknown Company',
                domain: client.domain || '',
                created_at: client.created_at,
                status: 'active', // TODO: Implement actual status logic
                userCount: Array.isArray(client.users) ? client.users.length : 0,
                campaignCount: Array.isArray(client.campaigns) ? client.campaigns.length : 0,
                lastActivity: client.created_at, // TODO: Implement actual last activity tracking
            }));
        }
        catch (error) {
            console.error('Error fetching clients overview:', error);
            throw error;
        }
    }
    // Get system metrics (placeholder - would normally come from monitoring service)
    async getSystemMetrics() {
        // This would normally call a monitoring API
        // For now, return mock data
        return {
            cpuUsage: Math.random() * 50 + 20,
            memoryUsage: Math.random() * 40 + 30,
            diskUsage: Math.random() * 30 + 40,
            apiResponseTime: Math.random() * 100 + 50,
            errorRate: Math.random() * 2,
        };
    }
    // Helper method to check if user has admin access
    async hasAdminAccess(clientId) {
        return clientId === '0ec583bf-fc33-460a-b5db-00e98660e208';
    }
}
export const adminService = new AdminService();
