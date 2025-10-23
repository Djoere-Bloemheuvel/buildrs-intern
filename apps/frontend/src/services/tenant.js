import { supabase } from './supabase';
export const tenantService = {
    // Get user profile - optimized for speed
    async getProfile(userId) {
        if (!userId) {
            console.error('❌ getProfile called with empty userId');
            return null;
        }
        const { data, error } = await supabase
            .from('users')
            .select('id,email,full_name,active_client_id,created_at')
            .eq('id', userId)
            .single();
        if (error) {
            console.error('❌ Error fetching profile:', error.message);
            return null;
        }
        return data;
    },
    // Get user's owned clients (simplified - no multi-tenant for now)
    async getUserClients(userId) {
        const { data, error } = await supabase
            .from('clients')
            .select('*')
            .eq('owner_user_id', userId);
        if (error) {
            console.error('Error fetching clients:', error);
            return [];
        }
        return data || [];
    },
    // Create default client for new user (provisioning)
    async provisionDefaultClient(userId, companyName, domain) {
        try {
            // Create client
            const { data: client, error: clientError } = await supabase
                .from('clients')
                .insert({
                owner_user_id: userId,
                company_name: companyName,
                domain: domain,
            })
                .select()
                .single();
            if (clientError || !client) {
                console.error('Error creating client:', clientError);
                return null;
            }
            // Update user with active client
            const { error: userError } = await supabase
                .from('users')
                .update({ active_client_id: client.id })
                .eq('id', userId);
            if (userError) {
                console.error('Error updating user:', userError);
            }
            return client;
        }
        catch (error) {
            console.error('Error in provisioning:', error);
            return null;
        }
    },
    // Switch active client
    async switchActiveClient(userId, clientId) {
        const { error } = await supabase
            .from('users')
            .update({ active_client_id: clientId })
            .eq('id', userId);
        if (error) {
            console.error('Error switching client:', error);
            return false;
        }
        return true;
    },
    // Get active client ID (with userId parameter or parameterless - gets current user from auth)
    async getActiveClientId(userId) {
        if (userId) {
            // Original implementation with userId
            const user = await this.getProfile(userId);
            return user?.active_client_id || null;
        }
        else {
            // New implementation without userId - get current user from Supabase auth
            try {
                const { data: { user } } = await supabase.auth.getUser();
                if (!user?.id) {
                    console.error('No user session found');
                    return null;
                }
                return await this.getActiveClientId(user.id);
            }
            catch (error) {
                console.error('Error getting current user:', error);
                return null;
            }
        }
    },
    // Ensure user has a client (domain-based matching or create new)
    async ensureUserHasClient(userEmail) {
        try {
            const { data, error } = await supabase.rpc('ensure_user_has_client', {
                user_email: userEmail
            });
            if (error) {
                console.error('Error ensuring user has client:', error);
                return null;
            }
            // The RPC returns a single row
            if (data && data.length > 0) {
                const clientData = data[0];
                return {
                    id: clientData.client_id,
                    company_name: clientData.company_name,
                    domain: clientData.domain,
                    created_at: new Date().toISOString() // RPC doesn't return created_at
                };
            }
            return null;
        }
        catch (error) {
            console.error('Error in ensureUserHasClient:', error);
            return null;
        }
    },
};
