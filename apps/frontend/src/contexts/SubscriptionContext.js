import { jsx as _jsx } from "react/jsx-runtime";
import { createContext, useContext } from 'react';
import { useSubscription } from '../hooks/useSubscription';
const SubscriptionContext = createContext(null);
export function SubscriptionProvider({ children }) {
    const subscription = useSubscription();
    return (_jsx(SubscriptionContext.Provider, { value: subscription, children: children }));
}
export function useSubscriptionContext() {
    const context = useContext(SubscriptionContext);
    if (!context) {
        throw new Error('useSubscriptionContext must be used within a SubscriptionProvider');
    }
    return context;
}
