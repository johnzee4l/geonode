import { useEffect, useMemo } from 'react';
import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useLocation } from 'react-router-dom';
import { useSession } from '@/store/session';
import { applyStoredPreferences } from '@/store/ui';
import { ToastHost } from '@/components/ui/ToastHost';
import { CommandPalette } from '@/components/ui/CommandPalette';
import { SessionExpiryDialog } from '@/components/layout/SessionExpiryDialog';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [pathname]);
  return null;
}

export function AppProviders({ children }: { children: ReactNode }) {
  const client = useMemo(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            refetchOnWindowFocus: false,
            retry: 1,
          },
        },
      }),
    []
  );
  const bootstrap = useSession((s) => s.bootstrap);
  const session = useSession((s) => s.session);
  const expire = useSession((s) => s.expire);

  useEffect(() => {
    bootstrap();
    applyStoredPreferences();
  }, [bootstrap]);

  useEffect(() => {
    if (!session) return;
    const check = () => {
      if (Date.now() >= session.expiresAt) expire();
    };
    check();
    const timer = window.setInterval(check, 20_000);
    return () => window.clearInterval(timer);
  }, [session, expire]);

  return (
    <QueryClientProvider client={client}>
      <ScrollToTop />
      {children}
      <ToastHost />
      <CommandPalette />
      <SessionExpiryDialog />
    </QueryClientProvider>
  );
}
