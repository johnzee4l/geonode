import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Megaphone, Plus, Send } from 'lucide-react';
import { useI18n } from '@/i18n';
import { useSession } from '@/store/session';
import { useUi } from '@/store/ui';
import {
  createAdvisory,
  getAdvisories,
  publishAdvisory,
} from '@/services/api/delivery';
import { MUNICIPALITIES } from '@/data/seed/geo';
import { dateTime, relativeTime } from '@/lib/format';
import type { Advisory } from '@/types/domain';
import { Dialog } from '@/components/ui/Dialog';
import {
  Banner,
  Button,
  Checkbox,
  Chip,
  Field,
  Input,
  PageHead,
  Select,
  Skeleton,
  Textarea,
  Trust,
} from '@/components/ui/primitives';

export default function Advisories() {
  const { t, c, language } = useI18n();
  const user = useSession((s) => s.user);
  const toast = useUi((s) => s.toast);
  const queryClient = useQueryClient();
  const advisories = useQuery({ queryKey: ['advisories'], queryFn: getAdvisories });
  const [open, setOpen] = useState(false);
  const [preview, setPreview] = useState<Advisory | null>(null);
  const [previewLanguage, setPreviewLanguage] = useState<'en' | 'tl'>('en');
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: '',
    titleTl: '',
    body: '',
    bodyTl: '',
    audience: 'Residents',
    municipalityIds: ['boac'] as string[],
    language: 'en' as 'en' | 'tl',
  });

  const save = async () => {
    if (!user) return;
    if (!form.title.trim() || !form.body.trim()) {
      toast(c('Add a title and body.', 'Maglagay ng pamagat at nilalaman.'), 'error');
      return;
    }
    setSaving(true);
    try {
      await createAdvisory(
        {
          title: form.title,
          titleTl: form.titleTl || form.title,
          body: form.body,
          bodyTl: form.bodyTl || form.body,
          audience: form.audience,
          municipalityIds: form.municipalityIds,
          language: form.language,
        },
        user.id
      );
      await queryClient.invalidateQueries({ queryKey: ['advisories'] });
      toast(c('Advisory drafted. Publish it when the wording is final.', 'Nagawa ang draft. Ilathala kapag final na ang salita.'), 'success');
      setOpen(false);
      setForm({
        title: '',
        titleTl: '',
        body: '',
        bodyTl: '',
        audience: 'Residents',
        municipalityIds: ['boac'],
        language: 'en',
      });
    } catch {
      toast(c('The advisory could not be drafted.', 'Hindi nagawa ang abiso.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const publish = async (advisory: Advisory) => {
    if (!user) return;
    await publishAdvisory(advisory.id, user.id);
    await queryClient.invalidateQueries({ queryKey: ['advisories'] });
    toast(c('Advisory published to the public surface.', 'Nailathala ang abiso sa pampublikong bahagi.'), 'success');
  };

  return (
    <div className="page stack-24">
      <PageHead
        kicker={t('nav.delivery')}
        title={t('nav.advisoryManagement')}
        subtitle={c(
          'Bilingual advisories for residents, farmers and fishers. A drafted advisory stays internal until it is published.',
          'Bilingual na abiso para sa residente, magsasaka at mangingisda. Nananatiling internal ang draft hangga’t hindi nailathala.'
        )}
        actions={
          <Button variant="primary" size="sm" onClick={() => setOpen(true)} icon={<Plus size={13} />}>
            {c('Draft advisory', 'Gumawa ng abiso')}
          </Button>
        }
      />

      {advisories.isLoading && <Skeleton height={280} />}
      <div className="stack">
        {(advisories.data ?? []).map((advisory) => (
          <div key={advisory.id} className="surface" style={{ padding: 20 }}>
            <div className="between">
              <div className="row-wrap">
                <Chip tone={advisory.publishedAt ? 'accent' : 'outline'}>
                  {advisory.publishedAt ? t('status.Published') : t('status.Draft')}
                </Chip>
                <Chip tone="outline">{advisory.audience}</Chip>
                {advisory.municipalityIds.map((id) => (
                  <Chip key={id} tone="outline">
                    {MUNICIPALITIES.find((m) => m.id === id)?.name ?? id}
                  </Chip>
                ))}
              </div>
              <span className="small faint">
                {advisory.publishedAt
                  ? `${c('Published', 'Nailathala')} ${relativeTime(advisory.publishedAt, language)}`
                  : c('Not published', 'Hindi pa nailalathala')}
              </span>
            </div>
            <h2 style={{ marginTop: 10 }}>{advisory.title}</h2>
            <p className="small muted" style={{ marginTop: 4 }}>
              {advisory.titleTl}
            </p>
            <p style={{ marginTop: 10, color: 'var(--text-secondary)' }}>
              {advisory.body.slice(0, 220)}
              {advisory.body.length > 220 ? '…' : ''}
            </p>
            <div className="row-wrap" style={{ marginTop: 14 }}>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setPreview(advisory);
                  setPreviewLanguage('en');
                }}
              >
                {c('Preview', 'Preview')}
              </Button>
              {!advisory.publishedAt && (
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() => void publish(advisory)}
                  icon={<Send size={13} />}
                >
                  {c('Publish', 'Ilathala')}
                </Button>
              )}
            </div>
          </div>
        ))}
        {!advisories.isLoading && (advisories.data ?? []).length === 0 && (
          <Banner>{c('No advisory on file.', 'Walang abiso sa file.')}</Banner>
        )}
      </div>

      <div className="surface" style={{ padding: 18 }}>
        <div className="row" style={{ gap: 8 }}>
          <Megaphone size={16} className="faint" />
          <span className="label">{c('Advisory standards', 'Pamantayan ng abiso')}</span>
        </div>
        <p className="small muted" style={{ marginTop: 6 }}>
          {c(
            'Every advisory is stored in English and Tagalog. The public page shows the reader’s language. Publication writes the actor and time to the audit log.',
            'Bawat abiso ay naka-save sa English at Tagalog. Ipinapakita ng pampublikong pahina ang wika ng mambabasa. Ang publikasyon ay nagtatala ng actor at oras sa audit log.'
          )}
        </p>
      </div>

      <Trust source="DENR-PENRO advisory desk" date={c('Live', 'Live')} cadence={c('As conditions change', 'Kapag nagbago ang kalagayan')} />

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        wide
        title={c('Draft an advisory', 'Gumawa ng abiso')}
        description={c(
          'Write both languages. If a translation is missing, the English text is used for Tagalog readers.',
          'Isulat sa dalawang wika. Kung kulang ang salin, English ang gagamitin para sa Tagalog na mambabasa.'
        )}
        actions={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button variant="primary" loading={saving} onClick={() => void save()}>
              {c('Save draft', 'I-save ang draft')}
            </Button>
          </>
        }
      >
        <div className="stack">
          <div className="field-row">
            <Field label={c('Title, English', 'Pamagat, English')} htmlFor="adv-title">
              <Input id="adv-title" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} />
            </Field>
            <Field label={c('Title, Tagalog', 'Pamagat, Tagalog')} htmlFor="adv-title-tl">
              <Input id="adv-title-tl" value={form.titleTl} onChange={(event) => setForm({ ...form, titleTl: event.target.value })} />
            </Field>
          </div>
          <Field label={c('Body, English', 'Nilalaman, English')} htmlFor="adv-body">
            <Textarea id="adv-body" rows={4} value={form.body} onChange={(event) => setForm({ ...form, body: event.target.value })} />
          </Field>
          <Field label={c('Body, Tagalog', 'Nilalaman, Tagalog')} htmlFor="adv-body-tl">
            <Textarea id="adv-body-tl" rows={4} value={form.bodyTl} onChange={(event) => setForm({ ...form, bodyTl: event.target.value })} />
          </Field>
          <div className="field-row">
            <Field label={c('Audience', 'Audience')} htmlFor="adv-audience">
              <Select id="adv-audience" value={form.audience} onChange={(event) => setForm({ ...form, audience: event.target.value })}>
                <option>Residents</option>
                <option>Farmers</option>
                <option>Fishers</option>
                <option>Barangay officials</option>
              </Select>
            </Field>
            <Field label={c('Primary language', 'Pangunahing wika')} htmlFor="adv-language">
              <Select id="adv-language" value={form.language} onChange={(event) => setForm({ ...form, language: event.target.value as 'en' | 'tl' })}>
                <option value="en">English</option>
                <option value="tl">Tagalog</option>
              </Select>
            </Field>
          </div>
          <div>
            <div className="label" style={{ marginBottom: 6 }}>{c('Municipalities', 'Mga munisipyo')}</div>
            <div className="grid-3">
              {MUNICIPALITIES.map((m) => (
                <Checkbox
                  key={m.id}
                  label={m.name}
                  checked={form.municipalityIds.includes(m.id)}
                  onChange={(value) =>
                    setForm({
                      ...form,
                      municipalityIds: value
                        ? [...form.municipalityIds, m.id]
                        : form.municipalityIds.filter((id) => id !== m.id),
                    })
                  }
                />
              ))}
            </div>
          </div>
        </div>
      </Dialog>

      <Dialog
        open={!!preview}
        onClose={() => setPreview(null)}
        wide
        title={preview?.title ?? ''}
        description={preview ? dateTime(preview.publishedAt ?? new Date().toISOString(), language) : ''}
        actions={
          <Button variant="ghost" onClick={() => setPreview(null)}>
            {t('common.close')}
          </Button>
        }
      >
        {preview && (
          <div className="stack">
            <div className="tabs" role="tablist">
              <button type="button" className={`tab${previewLanguage === 'en' ? ' active' : ''}`} onClick={() => setPreviewLanguage('en')}>
                English
              </button>
              <button type="button" className={`tab${previewLanguage === 'tl' ? ' active' : ''}`} onClick={() => setPreviewLanguage('tl')}>
                Tagalog
              </button>
            </div>
            <h3 style={{ fontSize: 20 }}>
              {previewLanguage === 'tl' ? preview.titleTl : preview.title}
            </h3>
            <p style={{ whiteSpace: 'pre-wrap', color: 'var(--text-secondary)' }}>
              {previewLanguage === 'tl' ? preview.bodyTl : preview.body}
            </p>
            <div className="row-wrap">
              {preview.municipalityIds.map((id) => (
                <Chip key={id} tone="outline">
                  {MUNICIPALITIES.find((m) => m.id === id)?.name ?? id}
                </Chip>
              ))}
            </div>
            <Banner tone="accent">
              {c('This is how the advisory appears to the public.', 'Ito ang hitsura ng abiso sa publiko.')}
            </Banner>
          </div>
        )}
      </Dialog>
    </div>
  );
}
