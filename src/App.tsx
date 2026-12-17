import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { ThemeToolbar } from './components/ThemeToolbar';
import { Toast, type ToastItem } from './components/Toast';
import {
  loadRecentPlans,
  loadTheme,
  saveRecentPlan,
  saveTheme,
} from './lib/storage';
import { HomePage } from './pages/HomePage';
import { navigate, parseRoute, type Route } from './router';
import { THEMES } from './themes';
import type { RecentPlan, ThemeId } from './types';

const PlanPage = lazy(() =>
  import('./pages/PlanPage').then((m) => ({ default: m.PlanPage }))
);

function AppContent() {
  const [route, setRoute] = useState<Route>(() => parseRoute());
  const [theme, setTheme] = useState<ThemeId>(() => loadTheme());
  const [recentPlans, setRecentPlans] = useState<RecentPlan[]>(() => loadRecentPlans());
  const [toast, setToast] = useState<ToastItem | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    import('./lib/firebase').then((m) => m.testConnection()).catch(() => {});
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseRoute());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const showToast = useCallback(
    (text: string, tone: 'success' | 'error' | 'info' = 'success') => {
      const id = Date.now();
      setToast({ id, text, tone });
      window.setTimeout(() => {
        setToast((cur) => (cur && cur.id === id ? null : cur));
      }, 3000);
    },
    []
  );

  const handleChangeTheme = useCallback(
    (next: ThemeId) => {
      setTheme(next);
      saveTheme(next);
      showToast(
        next === 'chai'
          ? 'Switched to Chai theme (چائے)'
          : 'Switched to Truck Art theme (ٹرک آرٹ)',
        'info'
      );
    },
    [showToast]
  );

  const handleRememberPlan = useCallback((p: RecentPlan) => {
    setRecentPlans(saveRecentPlan(p));
  }, []);

  const handleScrollHowItWorks = useCallback(() => {
    if (route.name !== 'home') {
      navigate('/');
      setTimeout(() => {
        document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' });
      }, 80);
    } else {
      document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [route.name]);

  const copy = THEMES[theme];

  return (
    <div className="min-h-screen flex flex-col">
      <Header
        onNewPlan={() => navigate('/')}
        onScrollHowItWorks={handleScrollHowItWorks}
      />

      <ThemeToolbar
        theme={theme}
        onChangeTheme={handleChangeTheme}
        urduTagline={copy.taglineUrdu}
        englishHint={copy.taglineSub}
      />

      <div className="flex-1">
        {route.name === 'home' && (
          <HomePage
            theme={theme}
            recentPlans={recentPlans}
            onPlanCreated={handleRememberPlan}
            onToast={showToast}
          />
        )}

        {(route.name === 'plan' || route.name === 'demo' || route.name === 'legacy') && (
          <Suspense
            fallback={
              <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
                <div className="surface-panel p-8 animate-pulse space-y-4">
                  <div className="h-6 w-48 rounded" style={{ backgroundColor: 'var(--bg-subtle)' }} />
                  <div className="h-64 rounded-xl" style={{ backgroundColor: 'var(--bg-subtle)' }} />
                </div>
              </main>
            }
          >
            {route.name === 'plan' && (
              <PlanPage
                mode="db"
                planId={route.id}
                theme={theme}
                onRememberPlan={handleRememberPlan}
                onToast={showToast}
              />
            )}

            {route.name === 'demo' && (
              <PlanPage
                mode="demo"
                variant={route.variant}
                theme={theme}
                onRememberPlan={handleRememberPlan}
                onToast={showToast}
              />
            )}

            {route.name === 'legacy' && (
              <PlanPage
                mode="legacy"
                payload={route.payload}
                theme={theme}
                onRememberPlan={handleRememberPlan}
                onToast={showToast}
              />
            )}
          </Suspense>
        )}

        {route.name === 'notfound' && (
          <main className="max-w-xl mx-auto px-4 py-14">
            <div className="surface-panel p-8 text-center space-y-4">
              <p className="font-urdu text-xl font-bold" lang="ur" dir="rtl" style={{ color: 'var(--accent)' }}>
                راستہ بھٹک گئے؟
              </p>
              <h1 className="font-display text-2xl font-extrabold">Page not found</h1>
              <p className="text-sm" style={{ color: 'var(--muted)' }}>
                That Fursat link doesn’t match a plan. Head back home to create one.
              </p>
              <button
                type="button"
                onClick={() => navigate('/')}
                className="btn-primary px-6 py-3 text-sm font-bold cursor-pointer"
              >
                Go to Fursat home
              </button>
            </div>
          </main>
        )}
      </div>

      {/* Quiet Website Footer */}
      <footer
        className="mt-16 border-t py-6 px-4 sm:px-6 lg:px-8"
        style={{ borderColor: 'rgba(120, 100, 80, 0.2)' }}
      >
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs" style={{ color: 'var(--muted)' }}>
          <p>
            <strong style={{ color: 'var(--ink)' }}>Fursat</strong> · All times are local wall-clock hours; built for groups in one city.
          </p>
          <div className="flex items-center gap-5">
            <a
              href="#/"
              onClick={(e) => {
                e.preventDefault();
                navigate('/');
              }}
              className="hover:underline"
            >
              Create Plan
            </a>
            <a
              href="#/demo"
              onClick={(e) => {
                e.preventDefault();
                navigate('/demo');
              }}
              className="hover:underline"
            >
              Quiz Demo
            </a>
            <a
              href="#/demo-247"
              onClick={(e) => {
                e.preventDefault();
                navigate('/demo-247');
              }}
              className="hover:underline"
            >
              24/7 Chai Demo
            </a>
          </div>
        </div>
      </footer>

      <Toast toast={toast} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
}
