import { NavLink } from 'react-router-dom';
import clsx from 'clsx';
import { ShieldCheck } from 'lucide-react';
import { ADMIN_NAV, DENR_NAV_GROUPS } from '@/app/nav';
import { useI18n } from '@/i18n';
import { useSession } from '@/store/session';

export function SideNav() {
  const { t } = useI18n();
  const user = useSession((s) => s.user);
  return (
    <nav className="sidenav" aria-label="DENR navigation">
      {DENR_NAV_GROUPS.map((group) => (
        <div className="nav-group" key={group.titleKey}>
          <div className="label nav-group-label">
            {group.titleKey === 'nav.overview' ? t('nav.denrSurface') : t(group.titleKey)}
          </div>
          {group.items.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end}>
              <item.icon size={16} />
              {t(item.labelKey)}
            </NavLink>
          ))}
        </div>
      ))}
      {user?.role === 'admin' && (
        <div className="nav-group">
          <div className="label nav-group-label">{t('nav.administration')}</div>
          {ADMIN_NAV.map((item) => (
            <NavLink key={item.to} to={item.to}>
              <item.icon size={16} />
              {t(item.labelKey)}
            </NavLink>
          ))}
        </div>
      )}
      <div className="nav-group">
        <NavLink to="/" className="faint">
          <ShieldCheck size={16} />
          {t('nav.publicSurface')}
        </NavLink>
      </div>
    </nav>
  );
}

export function MobileNav() {
  const { t } = useI18n();
  const items = DENR_NAV_GROUPS.flatMap((g) => g.items);
  return (
    <nav className="mobile-nav" aria-label="DENR navigation">
      {items.map((item) => (
        <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => clsx(isActive && 'active')}>
          {t(item.labelKey)}
        </NavLink>
      ))}
    </nav>
  );
}
