import { createContext, useContext, useEffect, useState, ReactNode, useRef } from 'react';
import { authService, type AuthSession } from '../services/auth.supabase';
import { logger } from '@newbuildrs/utils';

interface AuthContextType {
  session: AuthSession | null;
  loading: boolean;
  error: string | null;
  signIn: (email: string, password: string) => Promise<any>;
  signUp: (email: string, password: string, fullName?: string) => Promise<any>;
  signOut: () => Promise<any>;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

// Development safeguard to prevent duplicate listeners
let authListenerActive = false;

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const unsubscribeRef = useRef<(() => void) | null>(null);

  // Clear any previous error
  const clearError = () => setError(null);

  useEffect(() => {
    let isMounted = true;

    // Development safeguard: only one auth listener at a time
    if (authListenerActive) {
      logger.warn('Auth listener already active, skipping initialization', 'AuthProvider');
      return;
    }

    const initializeAuth = async () => {
      try {
        authListenerActive = true;
        
        // Get initial session
        const initialSession = await authService.getSession();
        if (isMounted) {
          setSession(initialSession);
          setLoading(false);
          setError(null);
        }

        // Listen to auth changes
        const unsubscribe = authService.onAuthStateChange((session) => {
          if (isMounted) {
            setSession(session);
            setLoading(false);
            setError(null);
          }
        });

        unsubscribeRef.current = unsubscribe;

      } catch (err) {
        logger.apiError('Authentication initialization failed', err instanceof Error ? err : new Error(String(err)), 'AuthProvider');
        if (isMounted) {
          setError('Authenticatie initialisatie mislukt');
          setLoading(false);
        }
      }
    };

    initializeAuth();

    // Cleanup function
    return () => {
      isMounted = false;
      authListenerActive = false;
      
      if (unsubscribeRef.current) {
        try {
          unsubscribeRef.current();
          unsubscribeRef.current = null;
        } catch (err) {
          console.warn('[AuthProvider] Cleanup warning:', err);
        }
      }
    };
  }, []);

  // Auth actions with proper error handling
  const signIn = async (email: string, password: string) => {
    setError(null);
    setLoading(true);
    
    try {
      const result = await authService.signIn(email, password);
      if (result.error) {
        setError(result.error.message || 'Inloggen mislukt');
        return { error: result.error };
      }
      return result;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Onbekende fout bij inloggen';
      setError(errorMessage);
      return { error: new Error(errorMessage) };
    } finally {
      setLoading(false);
    }
  };

  const signUp = async (email: string, password: string, fullName?: string) => {
    setError(null);
    setLoading(true);
    
    try {
      const result = await authService.signUp(email, password, fullName);
      if (result.error) {
        setError(result.error.message || 'Registratie mislukt');
        return { error: result.error };
      }
      return result;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Onbekende fout bij registratie';
      setError(errorMessage);
      return { error: new Error(errorMessage) };
    } finally {
      setLoading(false);
    }
  };

  const signOut = async () => {
    setError(null);
    
    try {
      const result = await authService.signOut();
      if (result.error) {
        setError(result.error.message || 'Uitloggen mislukt');
        return { error: result.error };
      }
      return result;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Onbekende fout bij uitloggen';
      setError(errorMessage);
      return { error: new Error(errorMessage) };
    }
  };

  const value = {
    session,
    loading,
    error,
    signIn,
    signUp,
    signOut,
    clearError,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};