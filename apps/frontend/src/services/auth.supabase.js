import { supabase } from './supabase';
// Transform Supabase user to our AuthUser format
const transformUser = (user) => ({
    id: user.id,
    email: user.email || '',
    fullName: user.user_metadata?.full_name || user.user_metadata?.name || '',
});
// Transform Supabase session to our format
const transformSession = (session) => ({
    user: transformUser(session.user),
    accessToken: session.access_token,
});
// NOTE: Removed module-level auth state management and listeners
// All auth state is now managed exclusively by AuthContext
export const authService = {
    // Sign in with email and password
    async signIn(email, password) {
        const { data, error } = await supabase.auth.signInWithPassword({
            email,
            password,
        });
        if (error) {
            return { user: null, error };
        }
        return {
            user: transformUser(data.user),
        };
    },
    // Sign up with email and password
    async signUp(email, password, fullName) {
        const { data, error } = await supabase.auth.signUp({
            email,
            password,
            options: {
                data: {
                    full_name: fullName,
                },
            },
        });
        if (error) {
            return { user: null, error };
        }
        return {
            user: data.user ? transformUser(data.user) : null,
        };
    },
    // Sign out
    async signOut() {
        const { error } = await supabase.auth.signOut();
        return { error: error || undefined };
    },
    // Get current session
    async getSession() {
        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
            return transformSession(session);
        }
        return null;
    },
    // Listen to auth state changes - returns unsubscribe function
    onAuthStateChange(callback) {
        const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
            if (session) {
                callback(transformSession(session));
            }
            else {
                callback(null);
            }
        });
        // Return unsubscribe function
        return () => {
            subscription.unsubscribe();
        };
    },
    // Reset password
    async resetPassword(email) {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
            redirectTo: `${window.location.origin}/reset-password`,
        });
        return { error: error || undefined };
    },
    // Update password
    async updatePassword(password) {
        const { error } = await supabase.auth.updateUser({ password });
        return { error: error || undefined };
    },
};
