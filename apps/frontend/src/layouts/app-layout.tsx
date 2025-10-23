import { useState, useCallback, useEffect, type ReactNode } from 'react';
import { Outlet, useLocation, Link } from 'react-router-dom';
import { 
  Home, 
  Database, 
  Inbox,
  Users2,
  PieChart,
  Tags, 
  Settings, 
  Zap, 
  FileText,
  Search,
  Brain,
  Shield,
  TrendingUp,
  DollarSign
} from 'lucide-react';
import { Navbar, Sidebar, ThemeToggle, Input, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@newbuildrs/ui';
import { logger } from '@newbuildrs/utils';
import { useTenant } from '../contexts/TenantContext';
import { isAdminClient } from '../modules/buildrs';
import { LeadAllocationBadge } from '../modules/lead-engine/components/LeadAllocationBadge';

function SearchBar() {
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');

  // Debounce search query (300ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Handle search submit
  const handleSearchSubmit = useCallback((query: string) => {
    if (!query.trim()) return;
    
    // TODO: Implement actual search logic
    logger.debug('Zoeken naar:', query);
    
    // Optional: Navigate to search results page
    // navigate(`/search?q=${encodeURIComponent(query)}`);
  }, []);

  // Handle form submit (Enter key)
  const handleSubmit = useCallback((e: React.FormEvent) => {
    e.preventDefault();
    handleSearchSubmit(searchQuery);
  }, [searchQuery, handleSearchSubmit]);

  // Global keyboard shortcut: / to focus search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === '/' && !['INPUT', 'TEXTAREA'].includes((e.target as Element)?.tagName)) {
        e.preventDefault();
        const searchInput = document.getElementById('global-search');
        searchInput?.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <div role="search" className="relative max-w-sm w-full">
      <form onSubmit={handleSubmit}>
        <div className="relative">
          <Search 
            className="absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground pointer-events-none" 
          />
          <Input
            id="global-search"
            type="search"
            placeholder="Zoeken…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-[180px] sm:w-[220px] md:w-[280px] lg:w-[320px] pl-8 h-9"
            aria-label="Zoeken"
            title="Sneltoets: / om te zoeken"
            autoComplete="off"
          />
        </div>
      </form>
    </div>
  );
}

export function AppLayout({ rightActions }: { rightActions?: ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const { activeClientId } = useTenant();
  const isAdmin = isAdminClient(activeClientId);

  // Debug: log the current client ID
  console.log('🔍 AppLayout Debug (Sales icon updated):', { 
    activeClientId, 
    isAdmin, 
    expectedClientId: '0ec583bf-fc33-460a-b5db-00e98660e208' 
  });

  const navigationItems = [
    {
      title: 'Inbox',
      href: '/inbox',
      icon: Inbox,
      isActive: location.pathname === '/' || location.pathname === '/inbox',
    },
    {
      title: 'Lead Engine',
      href: '/lead-engine',
      icon: Zap,
      isActive: location.pathname === '/lead-engine',
    },
    {
      title: 'LinkedIn Engine',
      href: '/linkedin-engine',
      icon: Users2,
      isActive: location.pathname === '/linkedin-engine',
    },
    {
      title: 'Deals',
      href: '/deals',
      icon: TrendingUp,
      isActive: location.pathname === '/deals',
    },
    {
      title: 'Sales',
      href: '/sales',
      icon: DollarSign,
      isActive: location.pathname === '/sales',
    },
    {
      title: 'Database',
      href: '/database',
      icon: Database,
      isActive: location.pathname === '/database',
    },
    {
      title: 'Proposities',
      href: '/propositions',
      icon: FileText,
      isActive: location.pathname === '/propositions',
    },
    {
      title: 'Segmenten',
      href: '/segments',
      icon: Tags,
      isActive: location.pathname === '/segments',
    },
    {
      title: 'Analytics',
      href: '/analytics',
      icon: PieChart,
      isActive: location.pathname === '/analytics',
    },
    {
      title: 'Settings',
      href: '/settings',
      icon: Settings,
      isActive: location.pathname === '/settings',
    },
    // Admin panel - only visible for buildrs.ai client
    ...(isAdmin ? [{
      title: 'Admin Panel',
      href: '/admin',
      icon: Shield,
      isActive: location.pathname === '/admin',
      isAdmin: true,
    }] : []),
  ];

  return (
    <TooltipProvider delayDuration={150}>
      <div className="min-h-screen bg-background">
        {/* Navbar */}
        <Navbar
          title=""
          onMenuClick={() => setSidebarOpen(!sidebarOpen)}
          rightActions={rightActions}
          showLogo={false}
        >
          <div className="flex items-center gap-4">
            <SearchBar />
            <LeadAllocationBadge />
          </div>
        </Navbar>

        <div className="flex">
          {/* Sidebar */}
          <Sidebar
            isOpen={sidebarOpen}
            onClose={() => setSidebarOpen(false)}
          >
            {/* Logo */}
            <div className="flex items-center justify-center h-14 mb-4">
              <div className="flex items-center justify-center w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105">
                <Brain className="h-5 w-5 text-white" />
              </div>
            </div>
            
            {/* Divider */}
            <div className="h-px bg-border mb-4 mx-2"></div>
            
            <div className="space-y-2">
              {navigationItems.map((item, index) => (
                <Tooltip key={index}>
                  <TooltipTrigger asChild>
                    <Link
                      to={item.href}
                      className={`flex items-center justify-center w-12 h-12 rounded-lg transition-all duration-200 hover:bg-accent hover:text-accent-foreground hover:scale-105 ${
                        item.isActive ? 'bg-accent text-accent-foreground shadow-sm' : ''
                      } ${
                        'isAdmin' in item && item.isAdmin 
                          ? 'bg-gradient-to-br from-amber-500/20 to-orange-500/20 border border-amber-500/30 hover:from-amber-500/30 hover:to-orange-500/30' 
                          : ''
                      }`}
                    >
                      <item.icon className={`h-5 w-5 ${'isAdmin' in item && item.isAdmin ? 'text-amber-600 dark:text-amber-400' : ''}`} />
                    </Link>
                  </TooltipTrigger>
                  <TooltipContent 
                    side="right" 
                    className="ml-4 px-4 py-3 bg-background/95 backdrop-blur-sm border border-border/50 shadow-lg rounded-lg"
                    sideOffset={8}
                  >
                    <div className="flex items-center gap-3">
                      <item.icon className="h-4 w-4 text-primary" />
                      <p className="font-semibold text-sm text-foreground">{item.title}</p>
                    </div>
                  </TooltipContent>
                </Tooltip>
              ))}
            </div>
          </Sidebar>

          {/* Main content */}
          <main className="flex-1 overflow-auto ml-16 pt-14">
            <div className="w-full px-8 py-6">
              <Outlet />
            </div>
          </main>
        </div>
      </div>
    </TooltipProvider>
  );
}
