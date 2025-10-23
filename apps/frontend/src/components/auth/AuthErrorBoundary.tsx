import { Component, ErrorInfo, ReactNode } from 'react';
import { Card, Button } from '@newbuildrs/ui';
import { RefreshCw, AlertTriangle } from 'lucide-react';
import { logger } from '@newbuildrs/utils';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

export class AuthErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      error,
      errorInfo: null,
    };
  }

  override componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    logger.error('[AuthErrorBoundary] Auth error caught:', error, errorInfo);
    
    this.setState({
      error,
      errorInfo,
    });

    // Only log auth-related errors to avoid noise
    if (error.message.includes('useAuth') || 
        error.message.includes('AuthProvider') || 
        error.message.includes('auth')) {
      logger.error('[AuthErrorBoundary] Authentication error details:', {
        error: error.message,
        stack: error.stack,
        componentStack: errorInfo.componentStack,
      });
    }
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null, errorInfo: null });
  };

  handleReload = () => {
    window.location.reload();
  };

  override render() {
    if (this.state.hasError) {
      // Custom fallback UI
      if (this.props.fallback) {
        return this.props.fallback;
      }

      // Default error UI
      return (
        <div className="min-h-screen flex items-center justify-center bg-background p-4">
          <Card className="w-full max-w-md p-6 text-center space-y-4">
            <div className="flex justify-center">
              <AlertTriangle className="h-12 w-12 text-destructive" />
            </div>
            
            <div className="space-y-2">
              <h2 className="text-xl font-semibold">Authenticatie Probleem</h2>
              <p className="text-muted-foreground">
                Er is een probleem opgetreden met de authenticatie. Dit kan tijdelijk zijn.
              </p>
            </div>

            {process.env.NODE_ENV === 'development' && this.state.error && (
              <div className="text-left bg-muted p-3 rounded text-xs">
                <p className="font-mono text-destructive mb-1">
                  {this.state.error.message}
                </p>
                {this.state.error.stack && (
                  <details className="mt-2">
                    <summary className="cursor-pointer text-muted-foreground">
                      Stack trace
                    </summary>
                    <pre className="mt-1 whitespace-pre-wrap text-xs">
                      {this.state.error.stack}
                    </pre>
                  </details>
                )}
              </div>
            )}

            <div className="flex gap-2 justify-center">
              <Button 
                variant="outline" 
                onClick={this.handleRetry}
                className="gap-2"
              >
                <RefreshCw className="h-4 w-4" />
                Opnieuw proberen
              </Button>
              
              <Button 
                onClick={this.handleReload}
                className="gap-2"
              >
                Pagina herladen
              </Button>
            </div>

            <p className="text-xs text-muted-foreground">
              Als dit probleem aanhoudt, probeer dan je browser cache te legen.
            </p>
          </Card>
        </div>
      );
    }

    return this.props.children;
  }
}