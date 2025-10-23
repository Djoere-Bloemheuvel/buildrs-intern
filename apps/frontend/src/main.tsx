import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider, keepPreviousData } from '@tanstack/react-query';
// import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import '@newbuildrs/ui/globals.css';
import App from './App';
// Remove SessionContextProvider - using custom AuthProvider instead

// Create a client with robust defaults
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 2 * 60 * 1000, // 2 minutes - balance tussen freshness en performance
      gcTime: 5 * 60 * 1000, // 5 minutes garbage collection
      retry: (failureCount: number, error: any) => {
        // Don't retry on authentication errors
        if (error?.message?.includes('Authenticatie') || 
            error?.message?.includes('401') ||
            error?.message?.includes('403') ||
            error?.message?.includes('Geen toegang')) {
          return false;
        }
        
        // Don't retry on client errors except timeouts
        if (error?.message?.includes('400') || 
            error?.message?.includes('404') || 
            error?.message?.includes('422')) {
          return false;
        }
        
        // Retry network/server errors up to 3 times
        return failureCount < 3;
      },
      retryDelay: (attemptIndex: number) => {
        // Exponential backoff with jitter: 300ms, 600ms, 1200ms (±25%)
        const baseDelay = Math.min(300 * Math.pow(2, attemptIndex), 1200);
        const jitter = baseDelay * 0.25 * (Math.random() - 0.5);
        return Math.round(baseDelay + jitter);
      },
      placeholderData: keepPreviousData, // Behoud vorige data tijdens nieuwe fetches
      refetchOnWindowFocus: false, // Voorkom onnodige refetches
      refetchOnReconnect: true, // Wel refetch na reconnect
      networkMode: 'offlineFirst', // Try cache first when offline
    },
    mutations: {
      retry: (failureCount: number, error: any) => {
        // Mutations minder agressief retryën - meestal user actions
        if (failureCount >= 2) return false;
        
        // Alleen network errors retryën, niet auth/client errors
        const isNetworkError = error?.name === 'AbortError' || 
                              error?.message?.includes('timeout') ||
                              error?.message?.includes('network') ||
                              error?.message?.includes('500') ||
                              error?.message?.includes('502') ||
                              error?.message?.includes('503');
        return isNetworkError;
      },
      retryDelay: 1000, // 1 seconde vaste delay voor mutations
    },
  },
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
      {/* <ReactQueryDevtools initialIsOpen={false} /> */}
    </QueryClientProvider>
  </StrictMode>,
);
