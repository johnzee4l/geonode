import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ClipboardCheck } from 'lucide-react';
import { useI18n } from '@/i18n';
import { useSession } from '@/store/session';
import { useUi } from '@/store/ui';
import { createValidation } from '@/services/api/validations';
import { getRecommendations } from '@/services/api/recommendations';
import { getPrioritySites } from '@/services/api/priority';
import {
  Banner,
  Button,
  Checkbox,
  Chip,
  Field,
  Input,
  PageHead,
  Select,
  Textarea,
} from '@/components/ui/primitives';

const CHECKS = [
  { key: 'access', en: 'Site is reachable and access was granted', tl: 'Naabot ang site at pinayagan ang access' },
  { key: 'waterPresent', en: 'Water is present as described in the assessment', tl: 'May tubig tulad ng inilarawan sa pagtatasa' },
  { key: 'communityConfirm', en: 'Community representatives confirmed the condition', tl: 'Kinumpirma ng mga kinatawan ng komunidad ang kalagayan' },
  { key: 'infrastructure', en: 'Proposed infrastructure is technically feasible', tl: 'Teknikal na posible ang iminungkahing imprastraktura' },
];

export default function ValidationNew() {
  const { t, c } = useI18n();
  const navigate = useNavigate();
  const user = useSession((s) => s.user);
  const toast = useUi((s) => s.toast);
  const recs = useQuery({ queryKey: ['recommendations'], queryFn: getRecommendations });
  const sites = useQuery({ queryKey: ['priority-sites'], queryFn: () => getPrioritySites() });
  const [targetType, setTargetType] = useState<'recommendation' | 'site'>('recommendation');
  const [targetId, setTargetId] = useState('');
  const [visitDate, setVisitDate] = useState(new Date().toISOString().slice(0, 10));
  const [outcome, setOutcome] = useState<'Supports' | 'Partly' | 'DoesNotSupport'>('Supports');
  const [notes, setNotes] = useState('');
  const [followUp, setFollowUp] = useState(false);
  const [checklist, setChecklist] = useState<Record<string, boolean>>({
    access: false,
    waterPresent: false,
    communityConfirm: false,
    infrastructure: false,
  });
  const [saving, setSaving] = useState(false);

  const targets =
    targetType === 'recommendation'
      ? (recs.data ?? []).map((r) => ({ id: r.id, label: `${r.title} · ${r.status}` }))
      : (sites.data ?? []).map((s) => ({ id: s.id, label: `${s.name} · ${s.recommendedType}` }));

  const canRecord = !!user && (user.role === 'admin' || user.flags.includes('fieldValidator'));

  const submit = async () => {
    if (!user || !canRecord) return;
    if (!targetId) {
      toast(c('Choose a recommendation or site.', 'Pumili ng rekomendasyon o site.'), 'error');
      return;
    }
    if (!notes.trim()) {
      toast(c('Field notes are required.', 'Kailangan ang field notes.'), 'error');
      return;
    }
    setSaving(true);
    try {
      const validation = await createValidation(
        {
          targetId,
          targetType,
          visitDate: new Date(visitDate).toISOString(),
          checklist,
          outcome,
          notes,
          followUp,
        },
        user.id
      );
      await Promise.all([
        recs.refetch(),
        sites.refetch(),
      ]);
      toast(c('Field validation recorded.', 'Naitala ang field validation.'), 'success');
      navigate(`/app/validations/${validation.id}`);
    } catch {
      toast(c('The validation could not be recorded.', 'Hindi naitala ang validation.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page stack-24" style={{ maxWidth: 900 }}>
      <Link to="/app/validations" className="btn btn-sm btn-ghost">
        <ArrowLeft size={13} /> {t('nav.validations')}
      </Link>
      <PageHead
        kicker={c('Field validation', 'Field validation')}
        title={c('Record a site visit', 'Magtala ng pagbisita sa site')}
        subtitle={c(
          'Complete the checklist, state whether the visit supports the desk assessment, and leave usable notes for the next reviewer.',
          'Kumpletuhin ang checklist, sabihin kung sinusuportahan ng pagbisita ang desk assessment, at mag-iwan ng tala para sa susunod na reviewer.'
        )}
      />

      {!canRecord && (
        <Banner tone="warn">
          {c(
            'Recording a validation requires the field validator flag. Ask the administrator to assign it to your account.',
            'Ang pagtatala ng validation ay nangangailangan ng field validator flag. Hilingin sa administrator na ilagay ito sa account mo.'
          )}
        </Banner>
      )}

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <div className="surface" style={{ padding: 22 }}>
          <div className="stack">
            <Field label={c('Target type', 'Uri ng target')} htmlFor="target-type">
              <Select
                id="target-type"
                value={targetType}
                onChange={(event) => {
                  setTargetType(event.target.value as 'recommendation' | 'site');
                  setTargetId('');
                }}
              >
                <option value="recommendation">{c('Recommendation', 'Rekomendasyon')}</option>
                <option value="site">{c('Priority site', 'Priority site')}</option>
              </Select>
            </Field>
            <Field label={c('Target', 'Target')} htmlFor="target-id">
              <Select id="target-id" value={targetId} onChange={(event) => setTargetId(event.target.value)}>
                <option value="">{c('Choose one', 'Pumili ng isa')}</option>
                {targets.map((target) => (
                  <option key={target.id} value={target.id}>
                    {target.label}
                  </option>
                ))}
              </Select>
            </Field>
            <div className="field-row">
              <Field label={c('Visit date', 'Petsa ng pagbisita')} htmlFor="visit-date">
                <Input
                  id="visit-date"
                  type="date"
                  value={visitDate}
                  onChange={(event) => setVisitDate(event.target.value)}
                />
              </Field>
              <Field label={c('Outcome', 'Resulta')} htmlFor="outcome">
                <Select
                  id="outcome"
                  value={outcome}
                  onChange={(event) => setOutcome(event.target.value as typeof outcome)}
                >
                  <option value="Supports">{c('Supports the assessment', 'Sinusuportahan ang pagtatasa')}</option>
                  <option value="Partly">{c('Partly supports', 'Bahagyang sinusuportahan')}</option>
                  <option value="DoesNotSupport">{c('Does not support', 'Hindi sinusuportahan')}</option>
                </Select>
              </Field>
            </div>
            <Field
              label={c('Field notes', 'Field notes')}
              htmlFor="field-notes"
              hint={c('Record what you saw, who you spoke with and what remains uncertain.', 'Itala ang nakita, kausap at hindi pa tiyak.')}
            >
              <Textarea
                id="field-notes"
                rows={6}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
              />
            </Field>
            <Checkbox
              label={c('Follow-up visit required', 'Kailangan ng follow-up visit')}
              checked={followUp}
              onChange={setFollowUp}
            />
            <Button variant="primary" loading={saving} disabled={!canRecord} onClick={() => void submit()}>
              <ClipboardCheck size={14} /> {c('Save validation', 'I-save ang validation')}
            </Button>
          </div>
        </div>

        <div className="stack">
          <div className="surface" style={{ padding: 22 }}>
            <div className="label">{c('Checklist', 'Checklist')}</div>
            <div className="stack" style={{ marginTop: 10 }}>
              {CHECKS.map((check) => (
                <Checkbox
                  key={check.key}
                  label={c(check.en, check.tl)}
                  checked={!!checklist[check.key]}
                  onChange={(value) => setChecklist((prev) => ({ ...prev, [check.key]: value }))}
                />
              ))}
            </div>
            <div className="row-wrap" style={{ marginTop: 12 }}>
              {Object.entries(checklist).map(([key, value]) => (
                <Chip key={key} tone={value ? 'gain' : 'outline'}>
                  {value ? '✓' : '○'} {key}
                </Chip>
              ))}
            </div>
          </div>
          <Banner tone="accent">
            {c(
              'A validation on a recommendation immediately moves it to Reviewed, or Rejected when the outcome is “does not support”. The visit is written to the audit log.',
              'Ang validation sa rekomendasyon ay agad na naglilipat dito sa Reviewed, o Rejected kapag “does not support”. Naitala ang pagbisita sa audit log.'
            )}
          </Banner>
        </div>
      </div>
    </div>
  );
}
