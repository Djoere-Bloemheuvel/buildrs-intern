import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '../services/supabase';
import { logger } from '@newbuildrs/utils';

export interface SubscriptionPlan {
  id: string;
  name: string;
  display_name: string;
  description?: string;
  price: number;
  currency: string;
  billing_interval: string;
  email_credits_per_period: number;
  lead_credits_per_period: number;
  max_campaigns?: number;
  max_pipelines?: number;
  max_team_members: number;
  max_integrations: number;
  features: Array<{
    feature_key: string;
    feature_name: string;
    description?: string;
    is_enabled: boolean;
    value?: any;
    category: string;
  }>;
}

export interface Subscription {
  id: string;
  status: string;
  current_period_start: string;
  current_period_end: string;
  trial_start?: string;
  trial_end?: string;
  price: number;
  currency: string;
  plan: SubscriptionPlan;
}

export interface CreditAllocation {
  id: string;
  period_start: string;
  period_end: string;
  email_credits_allocated: number;
  lead_credits_allocated: number;
  email_credits_total: number;
  lead_credits_total: number;
  email_credits_used: number;
  lead_credits_used: number;
  email_credits_overage: number;
  lead_credits_overage: number;
}

export interface UsageLimits {
  id: string;
  max_campaigns?: number;
  max_pipelines?: number;
  max_team_members: number;
  max_integrations: number;
  current_campaigns: number;
  current_pipelines: number;
  current_team_members: number;
  current_integrations: number;
  enforce_hard_limits: boolean;
  allow_overages: boolean;
}

export interface SubscriptionUsage {
  subscription?: Subscription;
  creditAllocation?: CreditAllocation;
  usageLimits?: UsageLimits;
  percentUsed: {
    emailCredits: number;
    leadCredits: number;
    campaigns: number;
    pipelines: number;
  };
}

export interface SubscriptionState {
  loading: boolean;
  error: string | null;
  lastUpdated: Date | null;
  usage?: SubscriptionUsage;
  availablePlans: SubscriptionPlan[];
}

export function useSubscription() {
  const [state, setState] = useState<SubscriptionState>({
    loading: true,
    error: null,
    lastUpdated: null,
    availablePlans: []
  });

  const refreshTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Fetch current subscription and usage
  const fetchSubscriptionUsage = useCallback(async (silent = false) => {
    try {
      if (!silent) {
        setState(prev => ({ ...prev, loading: true, error: null }));
      }

      // Get current subscription with all related data
      const { data: subscriptionData, error: subError } = await supabase
        .from('client_subscriptions')
        .select(`
          *,
          plan:subscription_plans!inner(*,
            features:plan_features(
              feature_key,
              feature_name,
              description,
              is_enabled,
              value,
              category
            )
          ),
          credit_allocations!inner(
            id,
            period_start,
            period_end,
            email_credits_allocated,
            lead_credits_allocated,
            email_credits_total,
            lead_credits_total,
            email_credits_used,
            lead_credits_used,
            email_credits_overage,
            lead_credits_overage
          ),
          usage_limits!inner(
            id,
            max_campaigns,
            max_pipelines,
            max_team_members,
            max_integrations,
            current_campaigns,
            current_pipelines,
            current_team_members,
            current_integrations,
            enforce_hard_limits,
            allow_overages
          )
        `)
        .eq('status', 'active')
        .eq('credit_allocations.is_active', true)
        .single();

      if (subError && subError.code !== 'PGRST116') {
        throw subError;
      }

      let usage: SubscriptionUsage | undefined;

      if (subscriptionData) {
        const creditAllocation = subscriptionData.credit_allocations[0];
        const usageLimits = subscriptionData.usage_limits[0];

        usage = {
          subscription: subscriptionData as Subscription,
          creditAllocation,
          usageLimits,
          percentUsed: {
            emailCredits: creditAllocation 
              ? Math.round((creditAllocation.email_credits_used / creditAllocation.email_credits_total) * 100)
              : 0,
            leadCredits: creditAllocation
              ? Math.round((creditAllocation.lead_credits_used / creditAllocation.lead_credits_total) * 100)
              : 0,
            campaigns: usageLimits && usageLimits.max_campaigns
              ? Math.round((usageLimits.current_campaigns / usageLimits.max_campaigns) * 100)
              : 0,
            pipelines: usageLimits && usageLimits.max_pipelines
              ? Math.round((usageLimits.current_pipelines / usageLimits.max_pipelines) * 100)
              : 0
          }
        };
      }

      setState(prev => ({
        ...prev,
        usage,
        loading: false,
        error: null,
        lastUpdated: new Date()
      }));

      return usage;
    } catch (error) {
      logger.error('Error fetching subscription usage:', error);
      setState(prev => ({
        ...prev,
        loading: false,
        error: error instanceof Error ? error.message : 'Failed to fetch subscription data'
      }));
      throw error;
    }
  }, []);

  // Fetch available plans
  const fetchAvailablePlans = useCallback(async () => {
    try {
      const { data: plans, error } = await supabase
        .from('subscription_plans')
        .select(`
          *,
          features:plan_features(
            feature_key,
            feature_name,
            description,
            is_enabled,
            value,
            category
          )
        `)
        .eq('is_active', true)
        .eq('is_visible', true)
        .order('sort_order');

      if (error) {
        throw error;
      }

      setState(prev => ({
        ...prev,
        availablePlans: plans as SubscriptionPlan[]
      }));

      return plans as SubscriptionPlan[];
    } catch (error) {
      logger.error('Error fetching plans:', error);
      return [];
    }
  }, []);

  // Check if user can perform an action
  const canPerformAction = useCallback((action: string, quantity = 1) => {
    if (!state.usage) {
      return { allowed: false, reason: 'No active subscription found', requiresUpgrade: true };
    }

    const { creditAllocation, usageLimits } = state.usage;

    switch (action) {
      case 'send_email':
      case 'add_to_campaign':
        if (creditAllocation) {
          const remaining = creditAllocation.email_credits_total - creditAllocation.email_credits_used;
          if (remaining < quantity) {
            return {
              allowed: false,
              reason: `Insufficient email credits. ${remaining} remaining, ${quantity} needed.`,
              requiresUpgrade: true
            };
          }
        }
        break;

      case 'convert_lead':
        if (creditAllocation) {
          const remaining = creditAllocation.lead_credits_total - creditAllocation.lead_credits_used;
          if (remaining < quantity) {
            return {
              allowed: false,
              reason: `Insufficient lead credits. ${remaining} remaining, ${quantity} needed.`,
              requiresUpgrade: true
            };
          }
        }
        break;

      case 'create_campaign':
        if (usageLimits && usageLimits.max_campaigns && usageLimits.enforce_hard_limits) {
          if (usageLimits.current_campaigns >= usageLimits.max_campaigns) {
            return {
              allowed: false,
              reason: `Campaign limit reached (${usageLimits.max_campaigns} max).`,
              requiresUpgrade: true
            };
          }
        }
        break;

      case 'create_pipeline':
        if (usageLimits && usageLimits.max_pipelines && usageLimits.enforce_hard_limits) {
          if (usageLimits.current_pipelines >= usageLimits.max_pipelines) {
            return {
              allowed: false,
              reason: `Pipeline limit reached (${usageLimits.max_pipelines} max).`,
              requiresUpgrade: true
            };
          }
        }
        break;
    }

    return { allowed: true };
  }, [state.usage]);

  // Check feature access
  const hasFeature = useCallback((featureKey: string) => {
    if (!state.usage?.subscription?.plan) {
      return false;
    }

    const feature = state.usage.subscription.plan.features.find(f => f.feature_key === featureKey);
    return feature?.is_enabled || false;
  }, [state.usage]);

  // Get feature value/config
  const getFeatureValue = useCallback((featureKey: string, defaultValue?: any) => {
    if (!state.usage?.subscription?.plan) {
      return defaultValue;
    }

    const feature = state.usage.subscription.plan.features.find(f => f.feature_key === featureKey);
    return feature?.value || defaultValue;
  }, [state.usage]);

  // Legacy compatibility - extract credit balances in old format
  const credits = {
    email: state.usage?.creditAllocation?.email_credits_total - (state.usage?.creditAllocation?.email_credits_used || 0) || 0,
    lead_conversion: state.usage?.creditAllocation?.lead_credits_total - (state.usage?.creditAllocation?.lead_credits_used || 0) || 0,
    loading: state.loading,
    error: state.error,
    lastUpdated: state.lastUpdated
  };

  // Legacy compatibility functions
  const isLowBalance = useCallback((balance: number, type: 'email' | 'lead_conversion') => {
    const thresholds = { email: 20, lead_conversion: 10 };
    return balance <= thresholds[type];
  }, []);

  const formatNumber = useCallback((num: number) => {
    if (num >= 1000) {
      return `${(num / 1000).toFixed(1)}k`;
    }
    return num.toLocaleString();
  }, []);

  const refreshAfterDelay = useCallback((delayMs: number = 2000) => {
    if (refreshTimeoutRef.current) {
      clearTimeout(refreshTimeoutRef.current);
    }
    
    refreshTimeoutRef.current = setTimeout(() => {
      fetchSubscriptionUsage(true); // Silent refresh
    }, delayMs);
  }, [fetchSubscriptionUsage]);

  // Initial load
  useEffect(() => {
    fetchSubscriptionUsage();
    fetchAvailablePlans();
  }, [fetchSubscriptionUsage, fetchAvailablePlans]);

  // Auto-refresh every 30 seconds
  useEffect(() => {
    const interval = setInterval(() => fetchSubscriptionUsage(true), 30000);
    return () => clearInterval(interval);
  }, [fetchSubscriptionUsage]);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (refreshTimeoutRef.current) {
        clearTimeout(refreshTimeoutRef.current);
      }
    };
  }, []);

  // Real-time updates via Supabase realtime
  useEffect(() => {
    const channel = supabase
      .channel('subscription-updates')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'credit_allocations'
        },
        () => {
          refreshAfterDelay(1000);
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'usage_limits'
        },
        () => {
          refreshAfterDelay(1000);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [refreshAfterDelay]);

  const refresh = useCallback(() => {
    return fetchSubscriptionUsage(false);
  }, [fetchSubscriptionUsage]);

  const refreshAfterUsage = useCallback(() => {
    refreshAfterDelay(1500);
  }, [refreshAfterDelay]);

  return {
    // New subscription-aware API
    subscription: state.usage,
    availablePlans: state.availablePlans,
    canPerformAction,
    hasFeature,
    getFeatureValue,
    isLoading: state.loading,
    hasError: !!state.error,
    error: state.error,
    
    // Legacy API for backward compatibility
    credits,
    refresh,
    refreshAfterUsage,
    isLowBalance,
    formatNumber
  };
}