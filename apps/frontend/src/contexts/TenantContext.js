import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { useAuth } from './AuthContext';
import { tenantService } from '../services/tenant';
import { ProvisioningModal } from '../components/tenant/ProvisioningModal';
import { logger } from '@newbuildrs/utils';
const TenantContext = createContext(undefined);
export const useTenant = () => {
    const context = useContext(TenantContext);
    if (context === undefined) {
        throw new Error('useTenant must be used within a TenantProvider');
    }
    return context;
};
export const TenantProvider = ({ children }) => {
    const { session } = useAuth();
    const [activeClientId, setActiveClientId] = useState(null);
    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [showProvisioning, setShowProvisioning] = useState(false);
    // Cache voor sneller laden - gebruik useRef zodat het niet reset bij re-renders
    const profileCache = useRef(new Map());
    const CACHE_DURATION = 5 * 60 * 1000; // 5 minuten cache
    const loadProfile = useCallback(async () => {
        // Minimaal logging voor snelheid
        console.log('🚀 TenantContext: loadProfile called', { sessionUserId: session?.user?.id });
        if (!session?.user?.id) {
            console.log('❌ TenantContext: No session user ID');
            setLoading(false);
            setError(session?.user ? 'Gebruikerssessie ongeldig' : null);
            return;
        }
        // Check cache eerst
        const userId = session.user.id;
        const now = Date.now();
        const cached = profileCache.current.get(userId);
        if (cached && (now - cached.timestamp) < CACHE_DURATION) {
            logger.debug('⚡ Using cached profile for fast load');
            console.log('📦 TenantContext: Using cached profile', { activeClientId: cached.profile.active_client_id });
            setProfile(cached.profile);
            setActiveClientId(cached.profile.active_client_id || null);
            setLoading(false);
            return;
        }
        setError(null);
        try {
            // Parallel loading voor snelheid
            const [userProfile, clientResult] = await Promise.allSettled([
                tenantService.getProfile(userId),
                // Gelijk proberen client te vinden/maken
                session.user.email ? tenantService.ensureUserHasClient(session.user.email) : Promise.resolve(null)
            ]);
            if (userProfile.status === 'rejected' || !userProfile.value) {
                throw new Error('User profile not found');
            }
            const profile = userProfile.value;
            console.log('📋 TenantContext: Got profile from DB', { profile, activeClientId: profile.active_client_id });
            // Cache profile voor volgende keer
            profileCache.current.set(userId, { profile, timestamp: now });
            setProfile(profile);
            // Bepaal active client ID
            let finalClientId = profile.active_client_id;
            // Als geen active client, gebruik result van ensureUserHasClient
            if (!finalClientId && clientResult.status === 'fulfilled' && clientResult.value) {
                finalClientId = clientResult.value.id;
                // Update profile in database (fire-and-forget)
                tenantService.switchActiveClient(userId, finalClientId)
                    .then(() => {
                    // Update cache
                    const updatedProfile = { ...profile, active_client_id: finalClientId };
                    setProfile(updatedProfile);
                    profileCache.current.set(userId, { profile: updatedProfile, timestamp: now });
                })
                    .catch(err => logger.warn('Failed to update active client:', err));
            }
            console.log('🎯 TenantContext: Setting activeClientId to', finalClientId);
            setActiveClientId(finalClientId || null);
            // Debug: Log after setting
            setTimeout(() => {
                console.log('🔍 TenantContext: activeClientId after setting:', finalClientId);
            }, 100);
            if (!finalClientId) {
                console.log('❌ TenantContext: No finalClientId, showing provisioning');
                setError('Geen workspace gevonden');
                setShowProvisioning(true);
            }
        }
        catch (error) {
            logger.error('❌ Error loading profile:', error);
            setError(`Profile laden mislukt: ${error.message || 'Unknown error'}`);
        }
        finally {
            setLoading(false);
        }
    }, [session?.user?.id, session?.user?.email]); // Alleen re-run als user ID of email verandert
    const handleProvisioningComplete = async () => {
        setShowProvisioning(false);
        await loadProfile(); // Reload profile after provisioning
    };
    const switchClient = async (clientId) => {
        if (!session || clientId === activeClientId)
            return false;
        try {
            const success = await tenantService.switchActiveClient(session.user.id, clientId);
            if (success) {
                setActiveClientId(clientId);
                // Update profile in state
                setProfile(prev => prev ? { ...prev, active_client_id: clientId } : null);
            }
            return success;
        }
        catch (error) {
            logger.error('Error switching client:', error);
            return false;
        }
    };
    const refetchProfile = async () => {
        if (!session?.user?.id)
            return;
        // Clear cache om fresh data te krijgen
        profileCache.current.delete(session.user.id);
        // Reload profile
        await loadProfile();
    };
    const clearError = () => {
        setError(null);
    };
    useEffect(() => {
        // Minimaal logging en direct loadProfile callen
        if (session?.user?.id) {
            loadProfile();
        }
    }, [loadProfile]); // Use the memoized loadProfile function
    const value = {
        activeClientId,
        profile,
        loading,
        error,
        switchClient,
        refetchProfile,
        clearError,
    };
    return (_jsxs(TenantContext.Provider, { value: value, children: [children, showProvisioning && session && (_jsx(ProvisioningModal, { userId: session.user.id, onComplete: handleProvisioningComplete }))] }));
};
