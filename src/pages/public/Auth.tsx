import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, LockKeyhole, ShieldCheck } from 'lucide-react';
import { useI18n } from '@/i18n';
import { useSession } from '@/store/session';
import { SEEDED_ACCESS_PHRASE } from '@/data/seed/people';
import { ServiceError } from '@/services/api/client';
import { Button, Field, InlineError, Input } from '@/components/ui/primitives';

const WALKTHROUGH_ACCOUNT = 'marisol.revilla@denr.gov.ph';

function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer: React.ReactNode;
}) {
  const { t, c } = useI18n();
  return (
    <div className="page" style={{ maxWidth: 1040, paddingTop: 48 }}>
      <div className="grid-2" style={{ alignItems: 'stretch', gap: 48 }}>
        <div className="stack" style={{ alignSelf: 'center' }}>
          <Link to="/" className="row" style={{ gap: 8 }}>
            <span className="brand-mark" aria-hidden />
            <span style={{ fontWeight: 600 }}>{t('app.name')}</span>
          </Link>
          <h1 style={{ fontSize: 40, lineHeight: '46px', marginTop: 12 }}>
            {c('Water security intelligence for Marinduque.', 'Katalinuhan sa seguridad ng tubig para sa Marinduque.')}
          </h1>
          <p className="muted" style={{ maxWidth: '44ch' }}>
            {c(
              'One assessment behind every screen: vulnerability, rainfall, exposed communities and the interventions that should come first.',
              'Isang pagtatasa sa likod ng bawat screen: kahinaan, ulan, apektadong komunidad at ang mga interbensyong dapat unahin.'
            )}
          </p>
          <div className="stack" style={{ marginTop: 12 }}>
            <span className="small muted" style={{ display: 'block' }}>
              <ShieldCheck size={14} style={{ verticalAlign: -2, color: 'var(--accent)' }} />{' '}
              {c('DENR-PENRO Marinduque · Provincial Environment and Natural Resources Office', 'DENR-PENRO Marinduque · Provincial Environment and Natural Resources Office')}
            </span>
            <span className="small faint" style={{ display: 'block' }}>
              {c(
                'Public dashboards, maps, weather, advisories and published reports stay open without an account.',
                'Bukas ang public dashboard, mapa, panahon, abiso at nailathalang ulat kahit walang account.'
              )}
            </span>
          </div>
          <Link to="/" className="btn btn-sm btn-ghost" style={{ marginTop: 8, alignSelf: 'flex-start' }}>
            <ArrowLeft size={13} /> {c('Back to the dashboard', 'Bumalik sa dashboard')}
          </Link>
        </div>
        <div className="surface" style={{ padding: 28, alignSelf: 'center', width: '100%' }}>
          <div className="row" style={{ gap: 8, color: 'var(--accent)' }}>
            <LockKeyhole size={16} />
            <span className="label" style={{ color: 'var(--accent)' }}>
              {c('Secure access', 'Secure access')}
            </span>
          </div>
          <h2 style={{ marginTop: 8 }}>{title}</h2>
          <p className="small muted" style={{ marginTop: 4 }}>
            {subtitle}
          </p>
          <div style={{ marginTop: 20 }}>{children}</div>
          <div className="small faint" style={{ marginTop: 16 }}>
            {footer}
          </div>
        </div>
      </div>
    </div>
  );
}

export function Login() {
  const { t, c } = useI18n();
  const navigate = useNavigate();
  const location = useLocation();
  const signIn = useSession((s) => s.signIn);
  const [serverError, setServerError] = useState('');
  const [walkthroughLoading, setWalkthroughLoading] = useState(false);
  const from = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname;
  const destinationFor = (role: string) =>
    from ?? (role === 'denr' || role === 'admin' ? '/app' : '/');

  const schema = z.object({
    email: z.string().email(t('auth.invalidEmail')),
    password: z.string().min(8, t('auth.shortPassword')),
  });
  type Values = z.infer<typeof schema>;
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(schema) });

  const onSubmit = handleSubmit(async (values) => {
    setServerError('');
    try {
      const user = await signIn(values.email, values.password);
      navigate(destinationFor(user.role), { replace: true });
    } catch (error) {
      setServerError(
        error instanceof ServiceError ? error.message : c('Sign in failed. Try again.', 'Hindi nag-sign in. Subukan muli.')
      );
    }
  });

  const walkthroughSignIn = async () => {
    setServerError('');
    setWalkthroughLoading(true);
    try {
      const user = await signIn(WALKTHROUGH_ACCOUNT, SEEDED_ACCESS_PHRASE);
      navigate(destinationFor(user.role), { replace: true });
    } catch (error) {
      setServerError(
        error instanceof ServiceError ? error.message : c('Sign in failed. Try again.', 'Hindi nag-sign in. Subukan muli.')
      );
    } finally {
      setWalkthroughLoading(false);
    }
  };

  return (
    <AuthShell
      title={t('auth.loginTitle')}
      subtitle={t('auth.loginSubtitle')}
      footer={
        <>
          <div>{t('auth.legal')}</div>
          <div style={{ marginTop: 8 }}>
            {c(
              'Accounts are issued by the PENRO administrator. Public pages never need one.',
              'Ang account ay ibinibigay ng administrator ng PENRO. Hindi ito kailangan sa pampublikong pahina.'
            )}
          </div>
        </>
      }
    >
      <>
        <form onSubmit={onSubmit} className="stack">
          <Field label={t('common.email')} htmlFor="email" error={errors.email?.message}>
            <Input id="email" type="email" autoComplete="email" {...register('email')} />
          </Field>
          <Field label={t('common.password')} htmlFor="password" error={errors.password?.message}>
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              {...register('password')}
            />
          </Field>
          {serverError && <InlineError message={serverError} />}
          <Button type="submit" variant="primary" size="lg" loading={isSubmitting} className="btn-block">
            {isSubmitting ? t('auth.signingIn') : t('common.signIn')}
          </Button>
        </form>
        <div style={{ marginTop: 18 }}>
          <div className="sep" />
          <div className="label" style={{ marginTop: 14 }}>
            {c('Walkthrough access', 'Mabilis na pagpasok')}
          </div>
          <p className="small faint" style={{ marginTop: 4 }}>
            {c('Start a DENR session in one step.', 'Magsimula ng sesyon ng DENR sa isang hakbang.')}
          </p>
          <div style={{ marginTop: 10 }}>
            <Button
              variant="default"
              icon={<ShieldCheck size={14} />}
              loading={walkthroughLoading}
              disabled={walkthroughLoading}
              onClick={() => void walkthroughSignIn()}
            >
              {c('DENR officer', 'Opisyal ng DENR')}
            </Button>
          </div>
        </div>
      </>
    </AuthShell>
  );
}
