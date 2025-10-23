// Admin configuration
export const ADMIN_CONFIG = {
    // Buildrs.ai client ID - only users with this client ID can access admin panel
    BUILDRS_CLIENT_ID: '0ec583bf-fc33-460a-b5db-00e98660e208',
};
// Helper function to check if current user is admin
export const isAdminClient = (clientId) => {
    return clientId === ADMIN_CONFIG.BUILDRS_CLIENT_ID;
};
