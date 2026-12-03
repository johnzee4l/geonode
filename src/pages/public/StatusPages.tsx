import { Link } from 'react-router-dom';
import { ArrowLeft, Lock, MapPinOff } from 'lucide-react';
import { useI18n } from '@/i18n';
import { useSession } from '@/store/session';

export function NotFound() {
  const { t, c } = useI18n();
  return (
    <div className="page" style={{ maxWidth: 720, paddingTop: 96 }}>
      <div className="row" style={{ gap: 10, color: 'var(--text-tertiary)' }}>
        <MapPinOff size={22} />
        <span className="label">404</span>
      </div>
      <h1 style={{ marginTop: 14 }}>{c('This page does not exist', 'Wala ang pahinang ito')}</h1>
      <p className="muted" style={{ marginTop: 8, maxWidth: '52ch' }}>
        {c(
          'The address may be mistyped, or the page may have moved. The dashboard, map and published advisories are always available.',
          'Maaaring mali ang address, o nailipat ang pahina. Laging available ang dashboard, mapa at mga nailathalang abiso.'
        )}
      </p>
      <div className="row-wrap" style={{ marginTop: 20 }}>
        <Link to="/" className="btn btn-primary">
          <ArrowLeft size={14} /> {c('Back to the dashboard', 'Bumalik sa dashboard')}
        </Link>
        <Link to="/map" className="btn btn-ghost">
          {t('nav.map')}
        </Link>
        <Link to="/advisories" className="btn btn-ghost">
          {t('nav.advisories')}
        </Link>
      </div>
    </div>
  );
}

export function NoAccess() {
  const { t, c } = useI18n();
  const user = useSession((s) => s.user);
  return (
    <div className="page" style={{ maxWidth: 720, paddingTop: 96 }}>
      <div className="row" style={{ gap: 10, color: 'var(--text-tertiary)' }}>
        <Lock size={22} />
        <span className="label">{c('Access restricted', 'Limitadong access')}</span>
      </div>
      <h1 style={{ marginTop: 14 }}>{c('You do not have access to this page', 'Wala kang access sa pahinang ito')}</h1>
      <p className="muted" style={{ marginTop: 8, maxWidth: '56ch' }}>
        {c(
          'This surface is limited to DENR personnel and administrators. Your account is signed in with a different role.',
          'Ang bahaging ito ay para lamang sa mga kawani ng DENR at administrator. Iba ang role ng naka-sign in na account mo.'
        )}
      </p>
      <div className="surface" style={{ padding: 16, marginTop: 20, maxWidth: 420 }}>
        <div className="label">{c('Signed in as', 'Naka-sign in bilang')}</div>
        <div style={{ marginTop: 4 }}>{user?.name}</div>
        <div className="small faint">{user?.email}</div>
        <span className="chip chip-outline" style={{ marginTop: 8 }}>
          {user ? t(`role.${user.role}`) : ''}
        </span>
      </div>
      <p className="small faint" style={{ marginTop: 14, maxWidth: '54ch' }}>
        {c(
          'Government accounts are created by an administrator only. Ask the PENRO administrator to assign the right role or DENR flags.',
          'Ang account ng gobyerno ay nililikha lamang ng administrator. Hilingin sa administrator ng PENRO ang tamang role o DENR flag.'
        )}
      </p>
      <div className="row-wrap" style={{ marginTop: 18 }}>
        <Link to="/" className="btn btn-primary">
          <ArrowLeft size={14} /> {c('Back to the dashboard', 'Bumalik sa dashboard')}
        </Link>
        <Link to="/map" className="btn btn-ghost">
          {t('nav.map')}
        </Link>
      </div>
    </div>
  );
}
