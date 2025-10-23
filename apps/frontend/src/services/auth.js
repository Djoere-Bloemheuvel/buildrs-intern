// Legacy auth.ts - redirects to auth.supabase.ts for backwards compatibility
export * from './auth.supabase';
export { authService as default } from './auth.supabase';
