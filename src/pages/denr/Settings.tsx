import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { LogOut, Moon, Sun, SlidersHorizontal } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useI18n } from '@/i18n';
import { useSession } from '@/store/session';
import { useUi } from '@/store/ui';
import { updateProfile } from '@/services/api/auth';
import { currentWeights } from '@/services/api/wsvi';
import { DRIVER_LABELS } from '@/services/engine/wsvi';
import type { DriverKey } from '@/types/domain';
import {
  Banner,
  Button,
  Chip,
  Field,
  Input,
  PageHead,
  Select,
  Switch,
  Trust,
} from '@/components/ui/primitives';
import { WeightsButton, WeightsDrawer } from '@/components/denr/WeightsDrawer';

export default function Settings() {
  const { t, c } = useI18n();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const user = useSession((s) => s.user);
  const updateUser = useSession((s) => s.updateUser);
  const signOut = useSession((s) => s.signOut);
  const toast = useUi((s) => s.toast);
  const theme = useUi((s) => s.theme);
  const setTheme = useUi((s) => s.setTheme);
  const reducedMotion = useUi((s) => s.reducedMotion);
  const setReducedMotion = useUi((s) => s.setReducedMotion);
  const language = useUi((s) => s.language);
  const setLanguage = useUi((s) => s.setLanguage);
  const [name, setName] = useState(user?.name ?? '');
  const [weightsOpen, setWeightsOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [alerts, setAlerts] = useState(true);
  const [review, setReview] = useState(true);
  const [sensor, setSensor] = useState(false);
  const weights = currentWeights();

  const saveProfile = async () => {
    if (!user) return;
    setSaving(true);
    try {
      await updateProfile(user.id, { name: name.trim(), language });
      updateUser({ name: name.trim(), language });
      toast(c('Profile saved.', 'Na-save ang profile.'), 'success');
    } catch {
      toast(c('The profile could not be saved.', 'Hindi na-save ang profile.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page stack-24" style={{ maxWidth: 980 }}>
      <PageHead
        kicker={t('nav.settings')}
        title={c('Workspace settings', 'Settings ng workspace')}
        subtitle={c(
          'Profile, language, appearance and the assessment weights. Changes to weights recompute every score immediately.',
          'Profile, wika, hitsura at timbang ng pagtatasa. Ang pagbabago ng timbang ay agad na nagkuwenta muli ng lahat ng iskor.'
        )}
      />

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <div className="stack">
          <section className="surface" style={{ padding: 20 }}>
            <h2>{c('Profile', 'Profile')}</h2>
            <div className="stack" style={{ marginTop: 12 }}>
              <Field label={t('common.fullName')} htmlFor="settings-name">
                <Input id="settings-name" value={name} onChange={(event) => setName(event.target.value)} />
              </Field>
              <Field label={t('common.email')} htmlFor="settings-email" hint={c('Government email is managed by the administrator.', 'Ang government email ay pinamamahalaan ng administrator.')}>
                <Input id="settings-email" value={user?.email ?? ''} readOnly />
              </Field>
              <div className="row-wrap">
                <Chip tone="outline">{user ? t(`role.${user.role}`) : ''}</Chip>
                {(user?.flags ?? []).map((flag) => (
                  <Chip key={flag} tone="accent">
                    {flag}
                  </Chip>
                ))}
                {user?.office && <Chip tone="outline">{user.office}</Chip>}
              </div>
              <Button variant="primary" loading={saving} onClick={() => void saveProfile()}>
                {t('common.save')}
              </Button>
            </div>
          </section>

          <section className="surface" style={{ padding: 20 }}>
            <h2>{c('Language and appearance', 'Wika at hitsura')}</h2>
            <div className="stack" style={{ marginTop: 12 }}>
              <Field label={c('Interface language', 'Wika ng interface')} htmlFor="settings-language">
                <Select
                  id="settings-language"
                  value={language}
                  onChange={(event) => {
                    setLanguage(event.target.value as 'en' | 'tl');
                    queryClient.invalidateQueries();
                  }}
                >
                  <option value="en">English</option>
                  <option value="tl">Tagalog</option>
                </Select>
              </Field>
              <div className="between">
                <span className="small">{c('Dark surface', 'Madilim na surface')}</span>
                <div className="row" style={{ gap: 6 }}>
                  <Button size="sm" variant={theme === 'dark' ? 'primary' : 'ghost'} onClick={() => setTheme('dark')} icon={<Moon size={13} />}>
                    Dark
                  </Button>
                  <Button size="sm" variant={theme === 'light' ? 'primary' : 'ghost'} onClick={() => setTheme('light')} icon={<Sun size={13} />}>
                    Light
                  </Button>
                </div>
              </div>
              <div className="between">
                <div>
                  <div className="small">{c('Reduced motion', 'Bawasang galaw')}</div>
                  <div className="small faint">
                    {c('Removes transitions and chart animation.', 'Inaalis ang transition at animation ng chart.')}
                  </div>
                </div>
                <Switch checked={reducedMotion} onChange={setReducedMotion} label={c('Reduced motion', 'Bawasang galaw')} />
              </div>
            </div>
          </section>
        </div>

        <div className="stack">
          <section className="surface" style={{ padding: 20 }}>
            <div className="between">
              <h2>{c('Assessment weights', 'Timbang ng pagtatasa')}</h2>
              <WeightsButton onOpen={() => setWeightsOpen(true)} />
            </div>
            <div className="small faint" style={{ marginTop: 4 }}>
              {c('Active set', 'Aktibong set')}: {weights.sets.find((s) => s.id === weights.setId)?.name}
            </div>
            <div style={{ marginTop: 12 }}>
              {(Object.keys(DRIVER_LABELS) as DriverKey[]).map((key) => (
                <div key={key} className="between" style={{ padding: '4px 0' }}>
                  <span className="small muted">{DRIVER_LABELS[key]}</span>
                  <span className="mono small">{(weights.weights[key] * 100).toFixed(1)}%</span>
                </div>
              ))}
            </div>
            <Banner tone="accent">
              {c(
                'Weights are provincial, not per-unit. Changing them changes the classes and priority ranking everywhere, including the public dashboard.',
                'Ang timbang ay provincial, hindi per-unit. Ang pagbabago ay nagbabago ng kategorya at ranking sa lahat, kasama ang public dashboard.'
              )}
            </Banner>
          </section>

          <section className="surface" style={{ padding: 20 }}>
            <h2>{c('Notifications', 'Mga abiso')}</h2>
            <div className="stack" style={{ marginTop: 10 }}>
              <div className="between">
                <span className="small">{c('New advisory published', 'Bagong abisong nailathala')}</span>
                <Switch checked={alerts} onChange={setAlerts} label={c('Advisory alerts', 'Alerto sa abiso')} />
              </div>
              <div className="between">
                <span className="small">{c('Review assigned to me', 'Review na itinalaga sa akin')}</span>
                <Switch checked={review} onChange={setReview} label={c('Review alerts', 'Alerto sa review')} />
              </div>
              <div className="between">
                <span className="small">{c('Station offline', 'Offline na station')}</span>
                <Switch checked={sensor} onChange={setSensor} label={c('Station alerts', 'Alerto sa station')} />
              </div>
            </div>
            <div className="small faint" style={{ marginTop: 8 }}>
              {c(
                'Notification preferences are held in this browser. They do not change the audit log or the record of who was notified.',
                'Ang notification preference ay nasa browser na ito. Hindi nito binabago ang audit log o ang record ng naabisuhan.'
              )}
            </div>
          </section>

          <section className="surface" style={{ padding: 20 }}>
            <div className="between">
              <div>
                <h2>{c('Session', 'Session')}</h2>
                <div className="small faint" style={{ marginTop: 4 }}>
                  {c('Signed in as', 'Naka-sign in bilang')} {user?.name}
                </div>
              </div>
              <Button
                size="sm"
                variant="danger"
                icon={<LogOut size={13} />}
                onClick={async () => {
                  await signOut();
                  navigate('/');
                }}
              >
                {t('common.signOut')}
              </Button>
            </div>
          </section>
        </div>
      </div>

      <div className="surface" style={{ padding: 16 }}>
        <div className="row" style={{ gap: 8 }}>
          <SlidersHorizontal size={15} className="faint" />
          <span className="small faint">
            {c(
              'Every weight change records the actor and the active set in the audit log.',
              'Bawat pagbabago ng timbang ay nagtatala ng actor at aktibong set sa audit log.'
            )}
          </span>
        </div>
      </div>

      <Trust source="GeoNode workspace" date={c('Current session', 'Kasalukuyang session')} cadence={c('Per change', 'Kada pagbabago')} />

      <WeightsDrawer open={weightsOpen} onClose={() => setWeightsOpen(false)} />
    </div>
  );
}
