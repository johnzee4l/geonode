import { Outlet } from 'react-router-dom';
import { TopBar } from './TopBar';
import { MobileNav, SideNav } from './SideNav';
import { ADMIN_NAV } from '@/app/nav';
import { NavLink } from 'react-router-dom';
import { useI18n } from '@/i18n';

export function PublicLayout() {
  return (
    <>
      <TopBar />
      <main className="workspace">
        <Outlet />
      </main>
    </>
  );
}

export function MapLayout() {
  return (
    <>
      <TopBar />
      <main>
        <Outlet />
      </main>
    </>
  );
}

export function DenrLayout() {
  return (
    <>
      <TopBar />
      <div className="shell">
        <SideNav />
        <div className="shell-main">
          <MobileNav />
          <Outlet />
        </div>
      </div>
    </>
  );
}

export function AdminLayout() {
  return (
    <>
      <TopBar />
      <div className="shell">
        <SideNav />
        <div className="shell-main">
          <AdminNav />
          <Outlet />
        </div>
      </div>
    </>
  );
}

function AdminNav() {
  const { t } = useI18n();
  return (
    <nav className="mobile-nav" aria-label="Administration" style={{ display: 'flex', background: 'transparent' }}>
      {ADMIN_NAV.map((item) => (
        <NavLink key={item.to} to={item.to}>
          {t(item.labelKey)}
        </NavLink>
      ))}
    </nav>
  );
}