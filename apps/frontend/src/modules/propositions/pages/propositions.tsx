import { Card, CardContent, CardDescription, CardHeader, CardTitle, Button, Badge, Input } from '@newbuildrs/ui';
import { Plus, FileText, Search, Filter, Eye, Edit, Send, Download, Calendar, DollarSign, Building2, User } from 'lucide-react';

const mockPropositions = [
  {
    id: 1,
    title: 'Enterprise Software Implementation',
    client: 'TechCorp Inc.',
    contact: 'John Doe',
    value: '$125,000',
    status: 'Sent',
    template: 'Enterprise Implementation',
    createdDate: '2024-01-10',
    sentDate: '2024-01-12',
    validUntil: '2024-02-12',
    description: 'Complete enterprise software implementation with training and support',
    services: ['Software License', 'Implementation', 'Training', '1-year Support'],
  },
  {
    id: 2,
    title: 'Marketing Automation Package',
    client: 'StartupXYZ',
    contact: 'Sarah Smith',
    value: '$35,000',
    status: 'Draft',
    template: 'Marketing Package',
    createdDate: '2024-01-14',
    sentDate: null,
    validUntil: '2024-03-01',
    description: 'Comprehensive marketing automation setup and optimization',
    services: ['Platform Setup', 'Campaign Creation', 'Analytics Dashboard', '6-month Support'],
  },
  {
    id: 3,
    title: 'Cloud Migration Services',
    client: 'Enterprise Ltd.',
    contact: 'Mike Johnson',
    value: '$85,000',
    status: 'Accepted',
    template: 'Cloud Services',
    createdDate: '2024-01-08',
    sentDate: '2024-01-09',
    validUntil: '2024-02-08',
    description: 'Full cloud infrastructure migration with security and optimization',
    services: ['Assessment', 'Migration', 'Security Setup', 'Performance Optimization'],
  },
  {
    id: 4,
    title: 'CRM Customization Project',
    client: 'Innovation Hub',
    contact: 'Lisa Chen',
    value: '$22,500',
    status: 'Under Review',
    template: 'CRM Services',
    createdDate: '2024-01-13',
    sentDate: '2024-01-15',
    validUntil: '2024-02-15',
    description: 'Custom CRM development with third-party integrations',
    services: ['Custom Development', 'API Integrations', 'Data Migration', 'User Training'],
  },
  {
    id: 5,
    title: 'Digital Transformation Consulting',
    client: 'Future Tech',
    contact: 'David Wilson',
    value: '$95,000',
    status: 'Negotiation',
    template: 'Consulting Services',
    createdDate: '2024-01-05',
    sentDate: '2024-01-07',
    validUntil: '2024-02-07',
    description: 'Strategic digital transformation roadmap and implementation',
    services: ['Strategic Planning', 'Technology Assessment', 'Implementation Roadmap', 'Change Management'],
  },
];

const getStatusColor = (status: string) => {
  switch (status) {
    case 'Draft':
      return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300';
    case 'Sent':
      return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300';
    case 'Under Review':
      return 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300';
    case 'Negotiation':
      return 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300';
    case 'Accepted':
      return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300';
    case 'Rejected':
      return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300';
    case 'Expired':
      return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300';
    default:
      return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300';
  }
};

const isExpiringSoon = (validUntil: string) => {
  const expiryDate = new Date(validUntil);
  const today = new Date();
  const diffTime = expiryDate.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays <= 7 && diffDays > 0;
};

export function PropositionsPage() {
  const totalValue = mockPropositions.reduce((sum, prop) => sum + parseFloat(prop.value.replace('$', '').replace(',', '')), 0);
  const acceptedValue = mockPropositions
    .filter(prop => prop.status === 'Accepted')
    .reduce((sum, prop) => sum + parseFloat(prop.value.replace('$', '').replace(',', '')), 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Propositions</h1>
          <p className="text-muted-foreground">
            Create, manage, and track your business proposals
          </p>
        </div>
        <Button>
          <Plus className="mr-2 h-4 w-4" />
          Add New Proposition
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Proposals</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{mockPropositions.length}</div>
            <p className="text-xs text-muted-foreground">
              {mockPropositions.filter(p => p.status === 'Sent' || p.status === 'Under Review').length} pending review
            </p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Value</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${totalValue.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              All proposals combined
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Accepted Value</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${acceptedValue.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              {mockPropositions.filter(p => p.status === 'Accepted').length} accepted proposals
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Win Rate</CardTitle>
            <Building2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {Math.round((mockPropositions.filter(p => p.status === 'Accepted').length / mockPropositions.length) * 100)}%
            </div>
            <p className="text-xs text-muted-foreground">
              Acceptance rate
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Search and Filters */}
      <div className="flex items-center space-x-4">
        <div className="flex-1">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search proposals..."
              className="pl-10"
            />
          </div>
        </div>
        <Button variant="outline">
          <Filter className="mr-2 h-4 w-4" />
          Filter by Status
        </Button>
        <Button variant="outline">
          <Filter className="mr-2 h-4 w-4" />
          Filter by Client
        </Button>
      </div>

      {/* Propositions List */}
      <div className="grid gap-4">
        {mockPropositions.map((proposition) => (
          <Card key={proposition.id} className="hover:shadow-md transition-shadow">
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="space-y-1 flex-1">
                  <div className="flex items-center gap-2">
                    <FileText className="h-5 w-5 text-muted-foreground" />
                    <CardTitle className="text-lg">{proposition.title}</CardTitle>
                    {isExpiringSoon(proposition.validUntil) && (
                      <Badge variant="destructive" className="text-xs">
                        Expires Soon
                      </Badge>
                    )}
                  </div>
                  <CardDescription>
                    {proposition.description}
                  </CardDescription>
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <Building2 className="h-4 w-4" />
                      {proposition.client}
                    </div>
                    <div className="flex items-center gap-1">
                      <User className="h-4 w-4" />
                      {proposition.contact}
                    </div>
                    <div className="flex items-center gap-1">
                      <Calendar className="h-4 w-4" />
                      Valid until {proposition.validUntil}
                    </div>
                  </div>
                </div>
                <div className="text-right space-y-2">
                  <div className="text-2xl font-bold">{proposition.value}</div>
                  <Badge className={getStatusColor(proposition.status)}>
                    {proposition.status}
                  </Badge>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                <div className="space-y-1">
                  <div className="text-sm text-muted-foreground">Template</div>
                  <div className="font-medium">{proposition.template}</div>
                </div>
                <div className="space-y-1">
                  <div className="text-sm text-muted-foreground">Created</div>
                  <div className="font-medium">{proposition.createdDate}</div>
                </div>
                <div className="space-y-1">
                  <div className="text-sm text-muted-foreground">Sent Date</div>
                  <div className="font-medium">{proposition.sentDate || 'Not sent'}</div>
                </div>
                <div className="space-y-1">
                  <div className="text-sm text-muted-foreground">Valid Until</div>
                  <div className="font-medium">{proposition.validUntil}</div>
                </div>
              </div>
              
              <div className="space-y-2 mb-4">
                <div className="text-sm text-muted-foreground">Services Included</div>
                <div className="flex flex-wrap gap-2">
                  {proposition.services.map((service, index) => (
                    <Badge key={index} variant="secondary">
                      {service}
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="flex gap-2">
                <Button size="sm" variant="outline">
                  <Eye className="mr-2 h-4 w-4" />
                  Preview
                </Button>
                <Button size="sm" variant="outline">
                  <Edit className="mr-2 h-4 w-4" />
                  Edit
                </Button>
                <Button size="sm" variant="outline">
                  <Download className="mr-2 h-4 w-4" />
                  Download PDF
                </Button>
                {proposition.status === 'Draft' ? (
                  <Button size="sm">
                    <Send className="mr-2 h-4 w-4" />
                    Send Proposal
                  </Button>
                ) : (
                  <Button size="sm">
                    <Send className="mr-2 h-4 w-4" />
                    Resend
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}