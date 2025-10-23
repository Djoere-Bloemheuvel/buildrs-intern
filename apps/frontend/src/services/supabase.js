import { createClient } from '@supabase/supabase-js';
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error('Missing Supabase environment variables');
}
// Debug: Log environment variables in development
if (import.meta.env.DEV) {
    console.log('🔑 Supabase Config:', {
        url: supabaseUrl,
        anonKey: supabaseAnonKey ? `${supabaseAnonKey.substring(0, 20)}...${supabaseAnonKey.substring(-10)}` : 'Missing',
    });
    // Decode and verify JWT payload
    if (supabaseAnonKey) {
        try {
            const payload = JSON.parse(atob(supabaseAnonKey.split('.')[1]));
            console.log('🔑 JWT Payload:', {
                ref: payload.ref,
                role: payload.role,
                exp: new Date(payload.exp * 1000).toISOString()
            });
            // Verify project ref matches URL
            const urlRef = supabaseUrl?.split('//')[1]?.split('.')[0];
            if (payload.ref !== urlRef) {
                console.error('❌ PROJECT REF MISMATCH!', {
                    jwtRef: payload.ref,
                    urlRef: urlRef
                });
            }
            else {
                console.log('✅ Project ref matches URL');
            }
        }
        catch (error) {
            console.error('❌ Failed to decode JWT:', error);
        }
    }
}
// Development safeguard: prevent multiple Supabase clients in HMR
let supabaseInstance = null;
const getSupabaseClient = () => {
    if (!supabaseInstance) {
        supabaseInstance = createClient(supabaseUrl, supabaseAnonKey, {
            auth: {
                persistSession: true,
                storageKey: 'buildrs-auth',
                storage: window.localStorage,
            },
        });
        if (process.env.NODE_ENV === 'development') {
            console.log('[Supabase] New client instance created');
        }
    }
    return supabaseInstance;
};
export const supabase = getSupabaseClient();
// HMR cleanup
if (import.meta.hot) {
    import.meta.hot.dispose(() => {
        if (supabaseInstance) {
            console.log('[Supabase] Cleaning up client instance for HMR');
            supabaseInstance = null;
        }
    });
}
