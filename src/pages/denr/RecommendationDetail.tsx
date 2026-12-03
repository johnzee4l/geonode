import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  ClipboardList,
  MapPin,
  XCircle,
} from 'lucide-react';
import { useI18n } from '@/i18n';
import { useSession } from '@/store/session';
import { useUi } from '@/store/ui';
import { getRecommendation, updateRecommendationStatus } from '@/services/api/recommendations';
import { getPrioritySites } from '@/services/api/priority';
import { getValidations } from '@/services/api/validations';
import { createPlanFromRecommendation } from '@/services/api/delivery';
import { UNITS } from '@/data/seed/geo';
import { dateTime } from '@/lib/format';
import type { RecStatus } from '@/types/domain';
import { Dialog } from '@/components/ui/Dialog';
import {
  Banner,
  Button,
  Chip,
  Field,
  Input,
  PageHead,
  Skeleton,
  StatusChip,
  Textarea,
  Trust,
} from '@/components/ui/primitives';

export default function RecommendationDetail() {
  const { id = '' } = useParams();
  const { t, c, language } = useI18n();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const user = useSession((s) => s.user);
  const toast = useUi((s) => s.toast);
  const rec = useQuery({ queryKey: ['recommendation', id], queryFn: () => getRecommendation(id) });
  const sites = useQuery({ queryKey: ['priority-sites'], queryFn: () => getPrioritySites() });
  const validations = useQuery({ queryKey: ['validations'], queryFn: getValidations });
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [planOpen, setPlanOpen] = useState(false);
  const [planName, setPlanName] = useState('');
  const [planSaving, setPlanSaving] = useState(false);

  if (rec.isLoading) {
    return (
      <div className="page">
        <Skeleton height={320} />
      </div>
    );
  }
  if (!rec.data) {
    return (
      <div className="page">
        <Banner>{c('Recommendation not found.', 'Hindi mahanap ang rekomendasyon.')}</Banner>
      </div>
    );
  }
  const item = rec.data;
  const unit = UNITS.find((u) => u.id === item.unitId);
  const site = (sites.data ?? []).find((s) => s.id === item.siteId);
  const linked = (validations.data ?? []).filter((v) => v.targetId === item.id);
  const canManage = user?.role === 'admin' || user?.role === 'denr';
  const canPlan =
    item.status === 'Approved' &&
    !!user &&
    (user.role === 'admin' || user.flags.includes('projectManager'));

  const change = async (status: RecStatus) => {
    if (!user) return;
    if (!note.trim()) {
      toast(c('A review note is required.', 'Kailangan ang review note.'), 'error');
      return;
    }
    setBusy(true);
    try {
      await updateRecommendationStatus(item.id, status, note, user.id);
      await rec.refetch();
      await queryClient.invalidateQueries({ queryKey: ['recommendations'] });
      await queryClient.invalidateQueries({ queryKey: ['overview'] });
      toast(c('Status updated and audited.', 'Na-update ang status at naitala.'), 'success');
      setNote('');
    } catch {
      toast(c('The status could not be updated.', 'Hindi na-update ang status.'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const createPlan = async () => {
    if (!user) return;
    if (!planName.trim()) {
      toast(c('Enter a plan name.', 'Maglagay ng pangalan ng plano.'), 'error');
      return;
    }
    setPlanSaving(true);
    try {
      const plan = await createPlanFromRecommendation(item.id, planName, user.id);
      await queryClient.invalidateQueries({ queryKey: ['plans'] });
      toast(c('Plan drafted from the approved recommendation.', 'May planong nagawa mula sa aprubadong rekomendasyon.'), 'success');
      navigate(`/app/plans/${plan.id}`);
    } catch {
      toast(c('The plan could not be created.', 'Hindi nagawa ang plano.'), 'error');
    } finally {
      setPlanSaving(false);
    }
  };

  return (
    <div className="page stack-24">
      <div className="row-wrap">
        <Link to="/app/recommendations" className="btn btn-sm btn-ghost">
          <ArrowLeft size={13} /> {t('nav.recommendations')}
        </Link>
        <div className="right row-wrap">
          <StatusChip status={item.status} />
          {canPlan && (
            <Button size="sm" variant="primary" onClick={() => setPlanOpen(true)}>
              <ClipboardList size={13} /> {c('Create plan', 'Gumawa ng plano')}
            </Button>
          )}
        </div>
      </div>

      <PageHead
        kicker={c('Recommendation', 'Rekomendasyon')}
        title={item.title}
        subtitle={`${unit?.name ?? item.unitId} · ${c('confidence', 'kumpiyansa')} ${item.confidence} · ${dateTime(item.updatedAt, language)}`}
        actions={<Chip tone="outline">{item.agencies.join(' · ')}</Chip>}
      />

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <div className="stack">
          <section className="surface" style={{ padding: 20 }}>
            <h2>{c('Rationale', 'Rasyonal')}</h2>
            <p style={{ marginTop: 8, color: 'var(--text-secondary)' }}>{item.rationale}</p>
            <div className="section-title" style={{ marginTop: 18 }}>
              <h3 style={{ fontSize: 13 }}>{c('Evidence', 'Ebidensya')}</h3>
            </div>
            <ul className="bullets">
              {item.evidence.map((ev) => (
                <li key={ev}>{ev}</li>
              ))}
            </ul>
            {site && (
              <div className="surface" style={{ padding: 14, marginTop: 12 }}>
                <div className="between">
                  <div>
                    <div className="label">{c('Linked priority site', 'Kaugnay na priority site')}</div>
                    <div style={{ marginTop: 4 }}>{site.name}</div>
                    <div className="small faint">
                      {site.barangayName} · {site.municipalityName}
                    </div>
                  </div>
                  <div className="right">
                    <span className="mono">{site.score.toFixed(1)}</span>
                    <div className="small faint">{c('priority score', 'priority score')}</div>
                  </div>
                </div>
              </div>
            )}
            <div className="row-wrap" style={{ marginTop: 12 }}>
              <Link to="/app/priority" className="btn btn-sm btn-ghost">
                <MapPin size={13} /> {c('Open priority ranking', 'Buksan ang ranking')}
              </Link>
              <Link to="/app/validations" className="btn btn-sm btn-ghost">
                <ClipboardList size={13} /> {c('Field validations', 'Field validation')}
              </Link>
            </div>
          </section>

          <section className="surface" style={{ padding: 20 }}>
            <div className="between">
              <h2>{c('Field validation', 'Field validation')}</h2>
              <Chip tone="outline">{linked.length}</Chip>
            </div>
            {linked.map((v) => (
              <div key={v.id} className="list-row" style={{ alignItems: 'flex-start' }}>
                <CheckCircle2
                  size={16}
                  style={{
                    color:
                      v.outcome === 'Supports'
                        ? 'var(--data-gain)'
                        : v.outcome === 'DoesNotSupport'
                          ? 'var(--data-loss)'
                          : 'var(--data-warn)',
                    marginTop: 2,
                  }}
                />
                <div className="grow">
                  <div className="small">
                    {v.outcome === 'DoesNotSupport'
                      ? c('Does not support', 'Hindi sinusuportahan')
                      : v.outcome === 'Partly'
                        ? c('Partly supports', 'Bahagyang sinusuportahan')
                        : c('Supports', 'Sinusuportahan')}
                    {v.followUp ? ` · ${c('follow-up required', 'kailangan ng follow-up')}` : ''}
                  </div>
                  <div className="small faint" style={{ marginTop: 3 }}>
                    {v.notes}
                  </div>
                </div>
                <Link to={`/app/validations/${v.id}`} className="btn-link small">
                  {c('View', 'Tingnan')} <ArrowUpRight size={10} />
                </Link>
              </div>
            ))}
            {linked.length === 0 && (
              <p className="small muted" style={{ marginTop: 6 }}>
                {c(
                  'No field validation recorded yet. The desk assessment is unconfirmed until a field validator visits the site.',
                  'Wala pang field validation. Hindi pa kumpirmado ang desk assessment hangga’t walang bumisita sa site.'
                )}
              </p>
            )}
          </section>
        </div>

        <div className="stack">
          <section className="surface" style={{ padding: 20 }}>
            <h2>{c('Review decision', 'Desisyon sa pagsusuri')}</h2>
            <p className="small muted" style={{ marginTop: 4 }}>
              {c(
                'Every status change requires a written note and is written to the audit log. Rejection is final until new evidence is added.',
                'Bawat pagbabago ng status ay may nakasulat na tala at naitala sa audit log. Ang rejection ay final hangga’t may bagong ebidensya.'
              )}
            </p>
            {item.reviewNote && (
              <Banner tone="accent">
                <strong>{c('Last note', 'Huling tala')}:</strong> {item.reviewNote}
              </Banner>
            )}
            {canManage ? (
              <div className="stack" style={{ marginTop: 14 }}>
                <Field label={c('Review note', 'Tala sa pagsusuri')} htmlFor="review-note">
                  <Textarea
                    id="review-note"
                    rows={4}
                    value={note}
                    onChange={(event) => setNote(event.target.value)}
                    placeholder={c(
                      'What did you check, and why does the status change?',
                      'Ano ang sinuri mo, at bakit nagbabago ang status?'
                    )}
                  />
                </Field>
                <div className="row-wrap">
                  <Button
                    size="sm"
                    variant="primary"
                    loading={busy}
                    onClick={() => void change('Approved')}
                    icon={<CheckCircle2 size={14} />}
                  >
                    {c('Approve', 'Aprubahan')}
                  </Button>
                  <Button size="sm" loading={busy} onClick={() => void change('Reviewed')}>
                    {c('Mark reviewed', 'Markahang sinuri')}
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    loading={busy}
                    onClick={() => void change('Rejected')}
                    icon={<XCircle size={14} />}
                  >
                    {c('Reject', 'Tanggihan')}
                  </Button>
                </div>
              </div>
            ) : (
              <Banner tone="warn">
                {c('Only DENR accounts can change a recommendation.', 'Tanging DENR account ang makakabago ng rekomendasyon.')}
              </Banner>
            )}
          </section>

          <section className="surface" style={{ padding: 20 }}>
            <div className="label">{c('Status path', 'Landas ng status')}</div>
            <ol className="steps" style={{ marginTop: 10 }}>
              {['Suggested', 'Reviewed', 'Approved'].map((status) => {
                const order = ['Suggested', 'Reviewed', 'Approved'];
                const currentIndex = order.indexOf(item.status);
                const index = order.indexOf(status);
                const reached = item.status === 'Rejected' ? index === 0 : index <= Math.max(0, currentIndex);
                return (
                  <li key={status} className={reached ? 'done' : ''}>
                    <span className="small">{t(`status.${status}` as never, status)}</span>
                  </li>
                );
              })}
            </ol>
            {item.status === 'Rejected' && (
              <p className="small muted" style={{ marginTop: 8 }}>
                {c('Rejected by review. The record remains in the register.', 'Tinanggihan sa pagsusuri. Nananatili ang record sa rehistro.')}
              </p>
            )}
          </section>

          <Banner tone="warn">
            {c(
              'Approval is not procurement authority. A project still requires an approved plan, a budget line and a field-validated site.',
              'Ang approval ay hindi procurement authority. Kailangan pa rin ng proyekto ang aprubadong plano, budget line at field-validated na site.'
            )}
          </Banner>
        </div>
      </div>

      <Trust
        source="GeoNode recommendation engine"
        date={dateTime(item.updatedAt, language)}
        cadence={c('Reviewed by DENR-PENRO', 'Sinuri ng DENR-PENRO')}
      />

      <Dialog
        open={planOpen}
        onClose={() => setPlanOpen(false)}
        title={c('Create a plan', 'Gumawa ng plano')}
        description={c(
          'A plan turns this approved recommendation into sequenced actions, agencies and a budget.',
          'Ginagawang sunod-sunod na aksyon, ahensya at budget ng plano ang aprubadong rekomendasyon.'
        )}
        actions={
          <>
            <Button variant="ghost" onClick={() => setPlanOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button variant="primary" onClick={() => void createPlan()} loading={planSaving}>
              {c('Create plan', 'Gumawa ng plano')}
            </Button>
          </>
        }
      >
        <Field label={c('Plan name', 'Pangalan ng plano')} htmlFor="plan-name">
          <Input
            id="plan-name"
            value={planName}
            onChange={(event) => setPlanName(event.target.value)}
            placeholder={`${item.type} — ${unit?.name ?? ''}`}
          />
        </Field>
      </Dialog>
    </div>
  );
}
