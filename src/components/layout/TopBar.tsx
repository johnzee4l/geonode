import { useEffect, useRef, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import clsx from 'clsx';
import {
  Bell,
  Check,
  ChevronDown,
  Languages,
  LogIn,
  LogOut,
  Moon,
  Search,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import { PUBLIC_NAV, STAFF_NAV } from '@/app/nav';
import { useI18n } from '@/i18n';
import { useSession } from '@/store/session';
import { useUi } from '@/store/ui';
import { getNotifications, markNotificationsRead } from '@/services/api/admin';
import { updateProfile } from '@/services/api/auth';
import { LATEST_MONTH } from '@/data/seed/series';
import { initials, monthShort, relativeTime } from '@/lib/format';
import { IconButton } from '@/components/ui/primitives';

const OVER_MAP = ['/', '/map', '/app/map'];

export function TopBar() {
  const { t, c, language, setLanguage } = useI18n();
  const location = useLocation();
  const navigate = useNavigate();
  const user = useSession((s) => s.user);
  const signOut = useSession((s) => s.signOut);
  const openCommand = useUi((s) => s.openCommand);
  const theme = useUi((s) => s.theme);
  const toggleTheme = useUi((s) => s.toggleTheme);
  const [accountOpen, setAccountOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);
  const bellRef = useRef<HTMLDivElement>(null);

  const notifications = useQuery({
    queryKey: ['notifications', user?.id],
    queryFn: () => getNotifications(user!.id),
    enabled: !!user,
  });

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        openCommand();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [openCommand]);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (accountRef.current && !accountRef.current.contains(event.target as Node)) {
        setAccountOpen(false);
      }
      if (bellRef.current && !bellRef.current.contains(event.target as Node)) {
        setBellOpen(false);
      }
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  useEffect(() => {
    setAccountOpen(false);
    setBellOpen(false);
  }, [location.pathname]);

  const unread = (notifications.data ?? []).filter((n) => !n.read).length;
  const isStaff = !!user && (user.role === 'denr' || user.role === 'admin');
  const navItems = isStaff ? STAFF_NAV : PUBLIC_NAV;
  const overMap = OVER_MAP.some((path) =>
    path === '/' ? location.pathname === '/' : location.pathname.startsWith(path)
  );

  const switchLanguage = () => {
    const next = language === 'en' ? 'tl' : 'en';
    setLanguage(next);
    if (user) {
      void updateProfile(user.id, { language: next });
    }
  };

  return (
    <header className={clsx('topbar', overMap && 'over-map')}>
      <NavLink to={isStaff ? '/app' : '/'} className="brand">
        <span className="brand-mark" aria-hidden />
        <span>{t('app.name')}</span>
      </NavLink>
      <span className="small faint topbar-region" style={{ marginLeft: -4 }}>
        {t('app.region')}
      </span>

      <nav className="topnav" aria-label={t('nav.publicSurface')}>
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) => clsx(isActive && 'active')}
          >
            {t(item.labelKey)}
          </NavLink>
        ))}
      </nav>

      <div className="right row" style={{ gap: 6 }}>
        <span
          className="small faint data-fresh"
          style={{ marginRight: 4 }}
          title={`${c('Data through', 'Datos hanggang')} ${monthShort(LATEST_MONTH, language)}`}
        >
          <span className="data-label">{c('Data through', 'Datos hanggang')}</span>
          {monthShort(LATEST_MONTH, language)}
        </span>
        <button type="button" className="search-trigger" onClick={openCommand}>
          <Search size={14} />
          <span>{t('common.search')}</span>
          <kbd>⌘K</kbd>
        </button>
        <IconButton label={t('common.language')} onClick={switchLanguage}>
          <Languages size={17} />
        </IconButton>
        <span className="mono faint" aria-hidden style={{ fontSize: 10 }}>
          {language.toUpperCase()}
        </span>
        <IconButton label={t('common.theme')} onClick={toggleTheme}>
          {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
        </IconButton>

        {user && (
          <div style={{ position: 'relative' }} ref={bellRef}>
            <IconButton
              label={t('common.notifications')}
              onClick={() => {
                setBellOpen((open) => !open);
                if (!bellOpen && unread > 0) {
                  void markNotificationsRead(user.id).then(() => notifications.refetch());
                }
              }}
            >
              <Bell size={17} />
              {unread > 0 && <span className="dot-badge" />}
            </IconButton>
            {bellOpen && (
              <div className="popover" style={{ right: 0, top: 'calc(100% + 8px)', width: 340 }}>
                <div className="label" style={{ padding: '2px 4px 8px' }}>
                  {t('common.notifications')}
                </div>
                {notifications.isLoading && <div className="small faint">Loading…</div>}
                {notifications.data?.length === 0 && (
                  <div className="small faint" style={{ padding: 8 }}>
                    {c('No notifications yet.', 'Wala pang abiso.')}
                  </div>
                )}
                <div style={{ maxHeight: 320, overflowY: 'auto' }}>
                  {(notifications.data ?? []).map((note) => (
                    <button
                      key={note.id}
                      type="button"
                      onClick={() => {
                        setBellOpen(false);
                        if (note.href) navigate(note.href);
                      }}
                      style={{
                        display: 'block',
                        width: '100%',
                        textAlign: 'left',
                        background: 'transparent',
                        border: 0,
                        padding: '9px 8px',
                        borderRadius: 8,
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--surface-2)')}
                      onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                    >
                      <div className="row" style={{ gap: 6 }}>
                        <span
                          className="status-dot"
                          style={{ color: note.read ? 'var(--text-tertiary)' : 'var(--accent)' }}
                        />
                        <strong style={{ fontSize: 13, fontWeight: 500 }}>{note.title}</strong>
                      </div>
                      <div className="small muted" style={{ marginTop: 2 }}>
                        {note.body}
                      </div>
                      <div className="mono faint" style={{ fontSize: 10, marginTop: 3 }}>
                        {relativeTime(note.at, language)}
                      </div>
                    </button>
                  ))}
                </div>
                <div className="sep" />
                <button
                  type="button"
                  className="small"
                  style={{ display: 'flex', gap: 6, alignItems: 'center', padding: '6px 8px', background: 'none', border: 0, color: 'var(--text-secondary)' }}
                  onClick={() => {
                    setBellOpen(false);
                    navigate('/app');
                  }}
                >
                  <Check size={13} /> {c('Mark all as read', 'Markahan lahat bilang nabasa')}
                </button>
              </div>
            )}
          </div>
        )}

        {user ? (
          <div style={{ position: 'relative' }} ref={accountRef}>
            <button
              type="button"
              onClick={() => setAccountOpen((open) => !open)}
              aria-expanded={accountOpen}
              aria-haspopup="menu"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 7,
                background: 'transparent',
                border: 0,
                padding: 2,
                color: 'var(--text-primary)',
              }}
            >
              <span
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: '50%',
                  background: 'var(--surface-3)',
                  display: 'grid',
                  placeItems: 'center',
                  fontSize: 11,
                  fontWeight: 600,
                  letterSpacing: '0.02em',
                }}
              >
                {initials(user.name)}
              </span>
              <ChevronDown size={13} style={{ color: 'var(--text-tertiary)' }} />
            </button>
            {accountOpen && (
              <div className="menu" role="menu">
                <div style={{ padding: '8px 10px 10px' }}>
                  <div style={{ fontSize: 13, fontWeight: 500 }}>{user.name}</div>
                  <div className="small faint">{user.email}</div>
                  <div className="row" style={{ marginTop: 6, gap: 6 }}>
                    <span className="chip chip-accent">{t(`role.${user.role}`)}</span>
                    {user.office && (
                      <span className="small faint truncate" style={{ maxWidth: 170 }}>
                        {user.office}
                      </span>
                    )}
                  </div>
                </div>
                <div className="sep" />
                {(user.role === 'denr' || user.role === 'admin') && (
                  <button type="button" onClick={() => navigate('/app')}>
                    <ShieldCheck size={14} /> {t('nav.denrSurface')}
                  </button>
                )}
                {user.role === 'admin' && (
                  <button type="button" onClick={() => navigate('/admin/users')}>
                    <ShieldCheck size={14} /> {t('nav.administration')}
                  </button>
                )}
                <div className="sep" />
                <button
                  type="button"
                  onClick={() => {
                    setAccountOpen(false);
                    void signOut().then(() => navigate('/'));
                  }}
                >
                  <LogOut size={14} /> {t('common.signOut')}
                </button>
              </div>
            )}
          </div>
        ) : (
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => navigate('/login')}
            style={{ marginLeft: 4 }}
          >
            <LogIn size={14} /> {t('common.signIn')}
          </button>
        )}
      </div>
    </header>
  );
}
