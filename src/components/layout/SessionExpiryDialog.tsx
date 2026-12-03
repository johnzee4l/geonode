import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSession } from '@/store/session';
import { useI18n } from '@/i18n';
import { Dialog } from '@/components/ui/Dialog';
import { Button, Field, InlineError, Input } from '@/components/ui/primitives';

export function SessionExpiryDialog() {
  const { c, t } = useI18n();
  const navigate = useNavigate();
  const { user, expired, reauth, signOut } = useSession();
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!expired) {
      setPassword('');
      setError('');
    }
  }, [expired]);

  useEffect(() => {
    if (!expired) return;
    const handler = (event: KeyboardEvent) => {
      if (event.key === 'Enter' && password) {
        void submit();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  });

  const submit = async () => {
    setLoading(true);
    setError('');
    try {
      await reauth(password);
      setPassword('');
    } catch {
      setError(t('auth.invalidCredentials'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog
      open={expired}
      onClose={() => {
        void signOut().then(() => navigate('/'));
      }}
      title={c('Your session has expired', 'Nag-expire na ang session mo')}
      description={c(
        'Sign in again to continue where you left off. Your page stays open.',
        'Mag-sign in muli upang magpatuloy. Bukas pa rin ang pahina mo.'
      )}
      actions={
        <>
          <Button
            variant="ghost"
            onClick={() => {
              void signOut().then(() => navigate('/'));
            }}
          >
            {t('common.signOut')}
          </Button>
          <Button variant="primary" onClick={submit} loading={loading} disabled={!password}>
            {t('common.signIn')}
          </Button>
        </>
      }
    >
      <div className="stack">
        <div>
          <div className="label">{t('common.email')}</div>
          <div className="mono" style={{ marginTop: 4 }}>
            {user?.email ?? ''}
          </div>
        </div>
        <Field label={t('common.password')} htmlFor="session-password">
          <Input
            id="session-password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') void submit();
            }}
          />
        </Field>
        {error && <InlineError message={error} />}
      </div>
    </Dialog>
  );
}
