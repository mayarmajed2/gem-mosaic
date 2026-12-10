import { useEffect, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ErrorBoundary, type ErrorFallbackProps } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import { Route, Switch, useLocation, Router as WouterRouter } from 'wouter';
import { Shell } from '@/components/gem-ui';
import { LanguageProvider, useI18n } from '@/lib/i18n';
import { ComfortProvider } from '@/lib/comfort';
import Home from '@/pages/home';
import Discover from '@/pages/discover';
import Plan from '@/pages/plan';
import JourneyPage from '@/pages/journey';
import Keepsake from '@/pages/keepsake';
import Explore from '@/pages/explore';
import Insights from '@/pages/insights';
import JuryDemoPage from '@/pages/jury';

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } } });

function LocalizedErrorFallback({ error, resetError }: ErrorFallbackProps) {
  const { t } = useI18n();
  return (
    <div className="min-h-[60vh] w-full flex items-center justify-center p-6">
      <div className="max-w-lg w-full text-center rounded-3xl bg-card border border-card-border p-8 shadow-lg">
        <h1 className="text-2xl font-display text-foreground">{t('err.unexpectedTitle')}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{t('err.unexpectedDesc')}</p>
        {import.meta.env.DEV ? (
          <pre className="mt-4 overflow-x-auto rounded-xl bg-secondary p-3 text-start text-xs text-foreground">
            {error.message || String(error)}
          </pre>
        ) : null}
        <button
          type="button"
          onClick={resetError}
          className="mt-5 rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:opacity-90 transition-opacity"
        >
          {t('err.retry')}
        </button>
      </div>
    </div>
  );
}

function Router() {
  return (
    <Shell>
      <RoutedErrorBoundary>
        <Switch>
          <Route path="/" component={Home} />
          <Route path="/discover" component={Discover} />
          <Route path="/plan" component={Plan} />
          <Route path="/journey/:id" component={JourneyPage} />
          <Route path="/keepsake/:id" component={Keepsake} />
          <Route path="/explore" component={Explore} />
          <Route path="/insights" component={Insights} />
          <Route path="/jury" component={JuryDemoPage} />
          <Route component={NotFound} />
        </Switch>
      </RoutedErrorBoundary>
    </Shell>
  );
}

function RoutedErrorBoundary({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
  }, [location]);
  return (
    <ErrorBoundary resetKey={location} FallbackComponent={LocalizedErrorFallback}>
      {children}
    </ErrorBoundary>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>
        <ComfortProvider>
          <TooltipProvider>
            <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
              <Router />
            </WouterRouter>
            <Toaster />
          </TooltipProvider>
        </ComfortProvider>
      </LanguageProvider>
    </QueryClientProvider>
  );
}

export default App;
