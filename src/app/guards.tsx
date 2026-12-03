import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import type { Role } from '@/types/domain';
import { useSession } from '@/store/session';
import { useI18n } from '@/i18n';
import { TopBar } from '@/components/layout/TopBar';
import { NoAccess } from '@/pages/public/StatusPages';

export function RequireRole({
  roles,
  children,
}: {
  roles: Role[];
  children: ReactNode;
}) {
  const { user, hydrated } = useSession();
  const location = useLocation();
  const { t } = useI18n();

  if (!hydrated) {
    return (
      <div
        style={{
          minHeight: '100dvh',
          display: 'grid',
          placeItems: 'center',
          background: 'var(--surface-0)',
        }}
        role="status"
        aria-live="polite"
      >
        <div className="stack" style={{ alignItems: 'center' }}>
          <span className="brand-mark" aria-hidden />
          <span className="small muted">{t('common.loading')}</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (!roles.includes(user.role)) {
    return (
      <>
        <TopBar />
        <main className="workspace">
          <NoAccess />
        </main>
      </>
    );
  }

  return <>{children}</>;
}
