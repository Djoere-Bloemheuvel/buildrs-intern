import { useState } from 'react';
import { 
  Home, 
  TrendingUp, 
  Users, 
  CheckSquare, 
  Calendar, 
  BarChart3, 
  Search,
  Plus,
  Command,
  Bot
} from 'lucide-react';
import { Button, Input } from '@newbuildrs/ui';
import { cn } from '@/lib/utils';
import { useTenant } from '../../../contexts/TenantContext';

// Import the overview dashboard component (we'll create this next)
import { OverviewDashboard } from '../components/OverviewDashboard';
import { PipelineBoard } from '../components/PipelineBoard';
import { ContactsManager } from '../components/ContactsManager';
import { TaskCenter } from '../components/TaskCenter';
import { MeetingsScheduler } from '../components/MeetingsScheduler';
import { InsightsDashboard } from '../components/InsightsDashboard';
import { SarahAI } from '../components/SarahAI';

type SalesView = 'overview' | 'pipeline' | 'contacts' | 'tasks' | 'meetings' | 'insights';

const salesNavigation = [
  {
    id: 'overview' as SalesView,
    label: 'Overzicht',
    icon: Home,
    description: 'AI-powered cockpit met dagelijkse acties'
  },
  {
    id: 'pipeline' as SalesView,
    label: 'Pipeline',
    icon: TrendingUp,
    description: 'Kanban board voor alle deals'
  },
  {
    id: 'contacts' as SalesView,
    label: 'Contacten',
    icon: Users,
    description: 'Unified contacten en bedrijven'
  },
  {
    id: 'tasks' as SalesView,
    label: 'Taken',
    icon: CheckSquare,
    description: 'Follow-ups en AI suggesties'
  },
  {
    id: 'meetings' as SalesView,
    label: 'Meetings',
    icon: Calendar,
    description: 'Planning en voorbereiding'
  },
  {
    id: 'insights' as SalesView,
    label: 'Inzichten',
    icon: BarChart3,
    description: 'Analytics en prestaties'
  }
];

export const SalesWorkspace = () => {
  const { activeClientId } = useTenant();
  const [activeView, setActiveView] = useState<SalesView>('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [showSarahAI, setShowSarahAI] = useState(false);

  // Temporary fix: Use known client ID from seed data if TenantContext fails
  const effectiveClientId = activeClientId || '550e8400-e29b-41d4-a716-446655440000';

  const renderContent = () => {
    switch (activeView) {
      case 'overview':
        return <OverviewDashboard clientId={effectiveClientId} />;
      case 'pipeline':
        return <PipelineBoard clientId={effectiveClientId} />;
      case 'contacts':
        return <ContactsManager clientId={effectiveClientId} searchQuery={searchQuery} />;
      case 'tasks':
        return <TaskCenter clientId={effectiveClientId} />;
      case 'meetings':
        return <MeetingsScheduler clientId={effectiveClientId} />;
      case 'insights':
        return <InsightsDashboard clientId={effectiveClientId} />;
      default:
        return <OverviewDashboard clientId={effectiveClientId} />;
    }
  };

  const activeNavItem = salesNavigation.find(item => item.id === activeView);

  return (
    <div className="fixed inset-0 top-14 left-16 flex bg-background">
      {/* Left Sidebar */}
      <div className={cn(
        "flex flex-col bg-card border-r border-border transition-all duration-300",
        isSidebarCollapsed ? "w-16" : "w-72"
      )}>
        {/* Sidebar Header */}
        <div className="p-4 border-b border-border">
          <div className="flex items-center justify-between">
            {!isSidebarCollapsed && (
              <div>
                <h1 className="text-lg font-semibold text-foreground">Sales Workspace</h1>
                <p className="text-sm text-muted-foreground">AI-driven sales cockpit</p>
              </div>
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
              className="p-2"
            >
              <Command className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Quick Actions */}
        {!isSidebarCollapsed && (
          <div className="p-4 border-b border-border">
            <Button 
              className="w-full gap-2 bg-primary text-primary-foreground hover:bg-primary/90"
              onClick={() => {/* TODO: Implement quick action modal */}}
            >
              <Plus className="h-4 w-4" />
              Nieuwe Actie
            </Button>
          </div>
        )}

        {/* Navigation */}
        <nav className="flex-1 p-2">
          <div className="space-y-1">
            {salesNavigation.map((item) => {
              const Icon = item.icon;
              const isActive = activeView === item.id;
              
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveView(item.id)}
                  className={cn(
                    "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-colors",
                    isActive 
                      ? "bg-primary text-primary-foreground" 
                      : "text-muted-foreground hover:text-foreground hover:bg-muted"
                  )}
                  title={isSidebarCollapsed ? item.label : undefined}
                >
                  <Icon className="h-5 w-5 flex-shrink-0" />
                  {!isSidebarCollapsed && (
                    <div className="flex-1 min-w-0">
                      <div className="font-medium">{item.label}</div>
                      <div className="text-xs opacity-70 truncate">{item.description}</div>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </nav>

        {/* SARAH AI Toggle */}
        <div className="p-4 border-t border-border">
          <Button
            variant={showSarahAI ? "default" : "outline"}
            onClick={() => setShowSarahAI(!showSarahAI)}
            className={cn(
              "w-full gap-2",
              isSidebarCollapsed ? "px-2" : ""
            )}
            title={isSidebarCollapsed ? "SARAH AI" : undefined}
          >
            <Bot className="h-4 w-4" />
            {!isSidebarCollapsed && "SARAH AI"}
          </Button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top Bar */}
        <div className="bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/60 border-b border-border">
          <div className="flex items-center justify-between px-6 py-4">
            <div className="flex items-center gap-4">
              <div>
                <h2 className="text-xl font-semibold text-foreground">
                  {activeNavItem?.label}
                </h2>
                <p className="text-sm text-muted-foreground">
                  {activeNavItem?.description}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {/* Global Search */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Zoek contacten, deals, taken..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 w-80"
                />
              </div>

              {/* Command Palette Trigger */}
              <Button
                variant="outline"
                size="sm"
                className="gap-2"
                onClick={() => {/* TODO: Implement command palette */}}
              >
                <Command className="h-4 w-4" />
                <span className="hidden md:inline">⌘K</span>
              </Button>
            </div>
          </div>
        </div>

        {/* Dynamic Content */}
        <div className="flex-1 overflow-auto">
          {renderContent()}
        </div>
      </div>

      {/* SARAH AI Sidebar */}
      {showSarahAI && (
        <div className="w-80 bg-card border-l border-border">
          <SarahAI 
            clientId={effectiveClientId}
            currentView={activeView}
            onClose={() => setShowSarahAI(false)}
          />
        </div>
      )}
    </div>
  );
};