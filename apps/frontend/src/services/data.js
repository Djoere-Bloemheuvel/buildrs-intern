import { supabase } from './supabase';
// Data Service - Focus on leads and database functionality only
export const dataService = {
    // Leads
    async getLeads() {
        const { data, error } = await supabase
            .from('leads')
            .select('*')
            .order('created_at', { ascending: false });
        if (error) {
            console.error('Error fetching leads:', error);
            throw error;
        }
        return data || [];
    },
    // Available leads (using Edge Function for complex filtering)
    async getAvailableLeads(filters) {
        const { data, error } = await supabase.functions.invoke('leads', {
            body: filters || {}
        });
        if (error) {
            console.error('Error fetching available leads:', error);
            throw error;
        }
        return data;
    },
    // Company data for leads database
    async getCompaniesForLeads() {
        const { data, error } = await supabase
            .from('companies')
            .select('id, name, domain, industry, location, size, created_at')
            .order('name', { ascending: true });
        if (error) {
            console.error('Error fetching companies:', error);
            throw error;
        }
        return data || [];
    },
    // Search companies for lead database
    async searchCompanies(query, limit = 25) {
        if (!query || query.trim().length < 1) {
            return [];
        }
        const searchTerm = query.trim().toLowerCase();
        const { data, error } = await supabase
            .from('companies')
            .select('id, name, domain, industry, location, size, created_at')
            .or(`name.ilike.${searchTerm}%,domain.ilike.${searchTerm}%`)
            .order('name', { ascending: true })
            .limit(limit);
        if (error) {
            console.error('Error searching companies:', error);
            throw error;
        }
        return data || [];
    },
};
