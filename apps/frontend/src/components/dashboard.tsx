import { Card, CardContent, CardDescription, CardHeader, CardTitle, Button } from '@newbuildrs/ui';
import { Users, TrendingUp, BarChart3, Plus, Building2, Handshake, Mail, Target } from 'lucide-react';

const stats = [
  {
    title: 'Total Leads',
    value: '2,450',
    description: '+20.1% from last month',
    icon: Users,
  },
  {
    title: 'Active Deals',
    value: '18',
    description: '+3 from last week',
    icon: Handshake,
  },
  {
    title: 'Companies',
    value: '127',
    description: '+12 from last month',
    icon: Building2,
  },
  {
    title: 'Conversion Rate',
    value: '12.5%',
    description: '+2.3% from last month',
    icon: TrendingUp,
  },
  {
    title: 'Revenue',
    value: '$45,231',
    description: '+15.7% from last month',
    icon: BarChart3,
  },
  {
    title: 'Email Campaigns',
    value: '24',
    description: '8 active campaigns',
    icon: Mail,
  },
];

export function Dashboard() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground">
            Welcome back! Here's what's happening with your business.
          </p>
        </div>
        <Button>
          <Plus className="mr-2 h-4 w-4" />
          New Campaign
        </Button>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3">
        {stats.map((stat) => (
          <Card key={stat.title}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
              <stat.icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value}</div>
              <p className="text-xs text-muted-foreground">{stat.description}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="grid gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Lead Engine</CardTitle>
            <CardDescription>
              Manage your leads and contacts efficiently
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button className="w-full" variant="outline">
              Go to Lead Engine
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
