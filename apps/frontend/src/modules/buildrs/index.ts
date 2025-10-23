// Buildrs module exports
export { AdminPanel } from './pages/admin-panel';
export { useAdminPanel } from './hooks/useAdminPanel';
export { adminService } from './services/adminService';
export { default as BUILDRS_MODULE_CONFIG } from './module.config';
export * from './types';

// Helper function to check if user has access to buildrs module
export const isAdminClient = (clientId: string | null): boolean => {
  return clientId === '0ec583bf-fc33-460a-b5db-00e98660e208';
};