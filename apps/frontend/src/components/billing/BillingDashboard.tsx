import { useState } from 'react';
import { 
  CreditCard, 
  Crown, 
  TrendingUp, 
  Calendar, 
  Mail, 
  Users, 
  Zap,
  ArrowRight,
  CheckCircle,
  AlertTriangle,
  Clock
} from 'lucide-react';
import { Button, Card } from '@newbuildrs/ui';
import { useSubscriptionContext } from '../../contexts/SubscriptionContext';

export function BillingDashboard() {
  const { subscription, availablePlans, isLoading } = useSubscriptionContext();
  const [selectedBillingCycle, setSelectedBillingCycle] = useState<'monthly' | 'annual'>('monthly');

  if (isLoading) {
    return (
      <div className="p-8 space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-64 mb-4"></div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-48 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 space-y-8 max-w-7xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-foreground">Billing & Subscription</h1>
        <p className="text-muted-foreground mt-2">
          Manage your subscription, monitor usage, and upgrade your plan
        </p>
      </div>

      {/* Current Subscription Overview */}
      {subscription?.subscription && (
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
                <Crown className="h-6 w-6 text-white" />
              </div>
              <div>
                <h2 className="text-xl font-semibold text-foreground">
                  {subscription.subscription.plan.display_name}
                </h2>
                <p className="text-sm text-muted-foreground">
                  €{subscription.subscription.price}/{subscription.subscription.plan.billing_interval}
                  {subscription.subscription.status === 'trialing' && (
                    <span className="ml-2 text-blue-600 font-medium">• Free Trial</span>
                  )}
                </p>
              </div>
            </div>
            <div className="text-right">
              <div className="flex items-center gap-2 mb-1">
                <div className={`w-2 h-2 rounded-full ${
                  subscription.subscription.status === 'active' ? 'bg-green-500' : 
                  subscription.subscription.status === 'trialing' ? 'bg-blue-500' : 
                  'bg-orange-500'
                }`} />
                <span className="text-sm font-medium capitalize">
                  {subscription.subscription.status}
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                Renews {new Date(subscription.subscription.current_period_end).toLocaleDateString()}
              </p>
            </div>
          </div>
        </Card>
      )}

      {/* Usage Overview */}
      {subscription && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <UsageCard
            title="Email Credits"
            used={subscription.creditAllocation?.email_credits_used || 0}
            total={subscription.creditAllocation?.email_credits_total || 0}
            icon={Mail}
            color="blue"
            percentage={subscription.percentUsed.emailCredits}
          />
          <UsageCard
            title="Lead Credits"
            used={subscription.creditAllocation?.lead_credits_used || 0}
            total={subscription.creditAllocation?.lead_credits_total || 0}
            icon={Users}
            color="green"
            percentage={subscription.percentUsed.leadCredits}
          />
          <UsageCard
            title="Active Campaigns"
            used={subscription.usageLimits?.current_campaigns || 0}
            total={subscription.usageLimits?.max_campaigns}
            icon={Zap}
            color="purple"
            percentage={subscription.percentUsed.campaigns}
          />
          <UsageCard
            title="Team Members"
            used={subscription.usageLimits?.current_team_members || 1}
            total={subscription.usageLimits?.max_team_members || 1}
            icon={Users}
            color="orange"
            percentage={Math.round((subscription.usageLimits?.current_team_members || 1) / (subscription.usageLimits?.max_team_members || 1) * 100)}
          />
        </div>
      )}

      {/* Billing Cycle Toggle */}
      <div className="flex items-center justify-center">
        <div className="bg-muted rounded-lg p-1 flex">
          <button
            onClick={() => setSelectedBillingCycle('monthly')}
            className={`px-6 py-2 rounded-md text-sm font-medium transition-colors ${
              selectedBillingCycle === 'monthly'
                ? 'bg-background text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Monthly
          </button>
          <button
            onClick={() => setSelectedBillingCycle('annual')}
            className={`px-6 py-2 rounded-md text-sm font-medium transition-colors ${
              selectedBillingCycle === 'annual'
                ? 'bg-background text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Annual
            <span className="ml-1 text-xs bg-green-100 text-green-800 px-1.5 py-0.5 rounded">
              Save 20%
            </span>
          </button>
        </div>
      </div>

      {/* Available Plans */}
      <div>
        <h2 className="text-2xl font-bold text-foreground mb-6">Choose Your Plan</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {availablePlans.map((plan) => (
            <PlanCard
              key={plan.id}
              plan={plan}
              billingCycle={selectedBillingCycle}
              isCurrentPlan={subscription?.subscription?.plan.id === plan.id}
              isPopular={plan.name === 'professional'}
            />
          ))}
        </div>
      </div>

      {/* Feature Comparison */}
      <Card className="p-6">
        <h3 className="text-xl font-semibold text-foreground mb-6">Feature Comparison</h3>
        <FeatureComparison plans={availablePlans} />
      </Card>

      {/* Billing History */}
      <Card className="p-6">
        <h3 className="text-xl font-semibold text-foreground mb-6">Billing History</h3>
        <BillingHistory />
      </Card>
    </div>
  );
}

// Usage Card Component
interface UsageCardProps {
  title: string;
  used: number;
  total?: number;
  icon: any;
  color: 'blue' | 'green' | 'purple' | 'orange';
  percentage: number;
}

function UsageCard({ title, used, total, icon: Icon, color, percentage }: UsageCardProps) {
  const colorClasses = {
    blue: 'from-blue-500 to-blue-600',
    green: 'from-green-500 to-green-600',
    purple: 'from-purple-500 to-purple-600',
    orange: 'from-orange-500 to-orange-600'
  };

  const isWarning = percentage > 80;
  const isCritical = percentage > 95;

  return (
    <Card className="p-6">
      <div className="flex items-center justify-between mb-4">
        <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${colorClasses[color]} flex items-center justify-center`}>
          <Icon className="h-5 w-5 text-white" />
        </div>
        {(isWarning || isCritical) && (
          <AlertTriangle className={`h-4 w-4 ${isCritical ? 'text-red-500' : 'text-orange-500'}`} />
        )}
      </div>
      
      <div>
        <h3 className="text-sm font-medium text-muted-foreground mb-1">{title}</h3>
        <div className="flex items-baseline gap-2">
          <span className="text-2xl font-bold text-foreground">{used.toLocaleString()}</span>
          {total && (
            <span className="text-sm text-muted-foreground">
              / {total === null ? '∞' : total.toLocaleString()}
            </span>
          )}
        </div>
        
        {total && (
          <div className="mt-3">
            <div className="flex justify-between text-xs text-muted-foreground mb-1">
              <span>{percentage}% used</span>
            </div>
            <div className="w-full bg-muted rounded-full h-2">
              <div
                className={`h-2 rounded-full transition-all bg-gradient-to-r ${colorClasses[color]} ${
                  isCritical ? 'from-red-500 to-red-600' : 
                  isWarning ? 'from-orange-500 to-orange-600' : 
                  colorClasses[color]
                }`}
                style={{ width: `${Math.min(percentage, 100)}%` }}
              />
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}

// Plan Card Component
interface PlanCardProps {
  plan: any;
  billingCycle: 'monthly' | 'annual';
  isCurrentPlan: boolean;
  isPopular: boolean;
}

function PlanCard({ plan, billingCycle, isCurrentPlan, isPopular }: PlanCardProps) {
  const isOneTime = plan.billing_interval === 'one-time';
  const isPilot = plan.metadata?.pilot_package;
  const validDays = plan.metadata?.valid_days;
  
  // For one-time payments, always show the original price
  const price = isOneTime ? plan.price : (billingCycle === 'annual' ? plan.price * 12 * 0.8 : plan.price);
  const displayPrice = isOneTime ? plan.price : (billingCycle === 'annual' ? price / 12 : price);

  return (
    <Card className={`p-6 relative ${isPopular || isPilot ? 'border-primary shadow-lg' : ''} ${isCurrentPlan ? 'bg-primary/5' : ''} ${isPilot ? 'bg-gradient-to-br from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20' : ''}`}>
      {isPilot && (
        <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
          <span className="bg-gradient-to-r from-blue-500 to-purple-600 text-white text-xs font-medium px-3 py-1 rounded-full">
            🚀 Try First
          </span>
        </div>
      )}
      
      {isPopular && !isPilot && (
        <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
          <span className="bg-primary text-primary-foreground text-xs font-medium px-3 py-1 rounded-full">
            Most Popular
          </span>
        </div>
      )}
      
      {isCurrentPlan && (
        <div className="absolute -top-3 right-4">
          <span className="bg-green-500 text-white text-xs font-medium px-3 py-1 rounded-full">
            Current Plan
          </span>
        </div>
      )}

      <div className="text-center mb-6">
        <h3 className="text-xl font-bold text-foreground mb-2">{plan.display_name}</h3>
        <div className="mb-2">
          <span className="text-3xl font-bold text-foreground">
            €{displayPrice.toFixed(2)}
          </span>
          <span className="text-muted-foreground">
            {isOneTime ? ' one-time' : `/${billingCycle === 'annual' ? 'mo' : plan.billing_interval}`}
          </span>
        </div>
        {isOneTime && validDays && (
          <p className="text-sm text-blue-600 font-medium">
            Valid for {validDays} days
          </p>
        )}
        {!isOneTime && billingCycle === 'annual' && plan.price > 0 && (
          <p className="text-sm text-green-600 font-medium">
            Save €{((plan.price * 12) - (plan.price * 12 * 0.8)).toFixed(2)} per year
          </p>
        )}
        {plan.description && (
          <p className="text-sm text-muted-foreground mt-2">{plan.description}</p>
        )}
      </div>

      <div className="space-y-3 mb-6">
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">Email Credits</span>
          <span className="text-sm font-medium text-foreground">
            {plan.email_credits_per_period.toLocaleString()}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">Lead Credits</span>
          <span className="text-sm font-medium text-foreground">
            {plan.lead_credits_per_period.toLocaleString()}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">Campaigns</span>
          <span className="text-sm font-medium text-foreground">
            {plan.max_campaigns === null ? 'Unlimited' : plan.max_campaigns}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">Team Members</span>
          <span className="text-sm font-medium text-foreground">
            {plan.max_team_members}
          </span>
        </div>
      </div>

      <Button
        className={`w-full ${isCurrentPlan ? 'opacity-50 cursor-not-allowed' : ''} ${isPilot ? 'bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700' : ''}`}
        disabled={isCurrentPlan}
        variant={isPopular || isPilot ? 'default' : 'outline'}
      >
        {isCurrentPlan ? 'Current Plan' : isOneTime ? 'Get Started' : 'Upgrade'}
        {!isCurrentPlan && <ArrowRight className="h-4 w-4 ml-2" />}
      </Button>
    </Card>
  );
}

// Feature Comparison Component
function FeatureComparison({ plans }: { plans: any[] }) {
  const allFeatures = Array.from(
    new Set(plans.flatMap(plan => plan.features.map((f: any) => f.feature_key)))
  );

  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr className="border-b">
            <th className="text-left py-3 px-4">Feature</th>
            {plans.map(plan => (
              <th key={plan.id} className="text-center py-3 px-4">
                {plan.display_name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {allFeatures.slice(0, 10).map(featureKey => {
            const featureName = plans[0]?.features.find((f: any) => f.feature_key === featureKey)?.feature_name || featureKey;
            
            return (
              <tr key={featureKey} className="border-b">
                <td className="py-3 px-4 text-sm font-medium text-foreground">
                  {featureName}
                </td>
                {plans.map(plan => {
                  const feature = plan.features.find((f: any) => f.feature_key === featureKey);
                  return (
                    <td key={plan.id} className="py-3 px-4 text-center">
                      {feature?.is_enabled ? (
                        <CheckCircle className="h-5 w-5 text-green-500 mx-auto" />
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

// Billing History Component
function BillingHistory() {
  // Mock data for now
  const billingHistory = [
    {
      id: '1',
      date: '2024-12-01',
      description: 'Professional Plan - Monthly',
      amount: 29.00,
      status: 'paid'
    },
    {
      id: '2',
      date: '2024-11-01',
      description: 'Professional Plan - Monthly',
      amount: 29.00,
      status: 'paid'
    },
    {
      id: '3',
      date: '2024-10-01',
      description: 'Starter Plan - Monthly',
      amount: 0.00,
      status: 'paid'
    }
  ];

  if (billingHistory.length === 0) {
    return (
      <div className="text-center py-8">
        <CreditCard className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
        <p className="text-muted-foreground">No billing history yet</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {billingHistory.map(item => (
        <div key={item.id} className="flex items-center justify-between py-3 border-b border-border last:border-0">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center">
              <CreditCard className="h-5 w-5 text-muted-foreground" />
            </div>
            <div>
              <p className="text-sm font-medium text-foreground">{item.description}</p>
              <p className="text-xs text-muted-foreground">
                {new Date(item.date).toLocaleDateString()}
              </p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-sm font-medium text-foreground">
              €{item.amount.toFixed(2)}
            </p>
            <div className="flex items-center gap-1">
              <div className={`w-2 h-2 rounded-full ${
                item.status === 'paid' ? 'bg-green-500' : 'bg-orange-500'
              }`} />
              <span className="text-xs text-muted-foreground capitalize">
                {item.status}
              </span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}