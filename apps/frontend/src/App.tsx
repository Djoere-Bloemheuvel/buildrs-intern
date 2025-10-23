import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { ThemeProvider, Toaster } from '@newbuildrs/ui';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { AuthErrorBoundary } from './components/auth/AuthErrorBoundary';
import { TenantProvider } from './contexts/TenantContext';
import { AppLayout } from './layouts/app-layout';
import { Dashboard } from './components/dashboard';
import { LeadEnginePage } from './modules/lead-engine/pages/lead-engine';
import { CampaignEditor } from './modules/lead-engine/pages/campaign-editor';
import { DatabasePage } from './pages/database';
import { AutomationsPage } from './modules/automations/pages/automations';
import { PropositionsPage } from './modules/propositions/pages/propositions';
import { SettingsPage } from './pages/settings';
import { InboxPage } from './modules/inbox/pages/inbox';
import { LinkedInEnginePage } from './modules/linkedin-engine/pages/linkedin-engine';
import { SegmentsPage } from './modules/segments/pages/segments';
import { AnalyticsPage } from './modules/analytics/pages/analytics';
import { LoginForm } from './components/auth/LoginForm';
import { UserButton } from './components/auth/UserButton';
import { TenantSwitcher } from './components/tenant/TenantSwitcher';
import { AdminPanel } from './modules/buildrs';
import { DealsPage } from './pages/deals';
import { SalesWorkspace } from './modules/sales/pages/sales-workspace';

function AuthenticatedApp() {
  return (
    <TenantProvider>
      <Router future={{ v7_relativeSplatPath: true, v7_startTransition: true }}>
        <Routes>
          <Route path="/" element={<AppLayout rightActions={<div className="flex items-center gap-4"><TenantSwitcher /><UserButton /></div>} />}>
            <Route index element={<InboxPage />} />
            <Route path="inbox" element={<InboxPage />} />
            <Route path="lead-engine" element={<LeadEnginePage />} />
            <Route path="lead-engine/campaign/:campaignId" element={<CampaignEditor />} />
            <Route path="linkedin-engine" element={<LinkedInEnginePage />} />
            <Route path="deals" element={<DealsPage />} />
            <Route path="sales" element={<SalesWorkspace />} />
            <Route path="database" element={<DatabasePage />} />
            <Route path="propositions" element={<PropositionsPage />} />
            <Route path="segments" element={<SegmentsPage />} />
            <Route path="analytics" element={<AnalyticsPage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="admin" element={<AdminPanel />} />
          </Route>
        </Routes>
      </Router>
    </TenantProvider>
  );
}

function SignInPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold tracking-tight">
            Welcome to Buildrs
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Your all-in-one sales and marketing platform
          </p>
        </div>
        <LoginForm />
      </div>
    </div>
  );
}

function AppContent() {
  const { session, loading, error } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-sm text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <div className="text-center max-w-md">
          <h2 className="text-xl font-semibold mb-2">Authenticatie Error</h2>
          <p className="text-muted-foreground mb-4">{error}</p>
          <button 
            onClick={() => window.location.reload()} 
            className="px-4 py-2 bg-primary text-primary-foreground rounded hover:bg-primary/90"
          >
            Pagina herladen
          </button>
        </div>
      </div>
    );
  }

  return session ? <AuthenticatedApp /> : <SignInPage />;
}

export default function App() {
  return (
    <ThemeProvider defaultTheme="system">
      <AuthErrorBoundary>
        <AuthProvider>
          <AppContent />
          <Toaster />
        </AuthProvider>
      </AuthErrorBoundary>
    </ThemeProvider>
  );
}
