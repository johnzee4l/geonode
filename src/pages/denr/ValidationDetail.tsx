import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, MapPin } from 'lucide-react';
import { useI18n } from '@/i18n';
import { getValidation } from '@/services/api/validations';
import { getRecommendations } from '@/services/api/recommendations';
import { getPrioritySites } from '@/services/api/priority';
import { getUsers } from '@/services/api/admin';
import { UNITS } from '@/data/seed/geo';
import { dateTime } from '@/lib/format';
import {
  Banner,
  Chip,
  PageHead,
  Skeleton,
  StatusChip,
  Trust,
} from '@/components/ui/primitives';

export default function ValidationDetail() {
  const { id = '' } = useParams();
  const { t, c, language } = useI18n();
  const validation = useQuery({ queryKey: ['validation', id], queryFn: () => getValidation(id) });
  const recs = useQuery({ queryKey: ['recommendations'], queryFn: getRecommendations });
  const sites = useQuery({ queryKey: ['priority-sites'], queryFn: () => getPrioritySites() });
  const users = useQuery({ queryKey: ['users'], queryFn: getUsers });

  if (validation.isLoading) {
    return (
      <div className="page">
        <Skeleton height={300} />
      </div>
    );
  }
  if (!validation.data) {
    return (
      <div className="page">
        <Banner>{c('Validation not found.', 'Hindi mahanap ang validation.')}</Banner>
      </div>
    );
  }
  const item = validation.data;
  const rec = (recs.data ?? []).find((r) => r.id === item.targetId);
  const site = (sites.data ?? []).find((s) => s.id === item.targetId);
  const unitId = rec?.unitId ?? site?.unitId;
  const validator = (users.data ?? []).find((u) => u.id === item.validatorId);

  return (
    <div className="page stack-24" style={{ maxWidth: 900 }}>
      <Link to="/app/validations" className="btn btn-sm btn-ghost">
        <ArrowLeft size={13} /> {t('nav.validations')}
      </Link>
      <PageHead
        kicker={c('Field validation record', 'Record ng field validation')}
        title={rec?.title ?? site?.name ?? item.targetId}
        subtitle={`${c('Visit', 'Pagbisita')} ${dateTime(item.visitDate, language)} · ${
          validator?.name ?? item.validatorId
        } · ${UNITS.find((u) => u.id === unitId)?.name ?? ''}`}
        actions={
          <Chip tone={item.outcome === 'Supports' ? 'gain' : item.outcome === 'DoesNotSupport' ? 'loss' : 'warn'}>
            {item.outcome === 'Supports'
              ? c('Supports', 'Sinusuportahan')
              : item.outcome === 'Partly'
                ? c('Partly', 'Bahagya')
                : c('Does not support', 'Hindi sinusuportahan')}
          </Chip>
        }
      />

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <section className="surface" style={{ padding: 20 }}>
          <h2>{c('Checklist', 'Checklist')}</h2>
          <div className="stack" style={{ marginTop: 10 }}>
            {Object.entries(item.checklist).map(([key, value]) => (
              <div key={key} className="between" style={{ padding: '6px 0' }}>
                <span className="small">{key.replace(/([A-Z])/g, ' $1')}</span>
                <Chip tone={value ? 'gain' : 'loss'}>{value ? '✓' : '✕'}</Chip>
              </div>
            ))}
          </div>
          <div className="section-title" style={{ marginTop: 16 }}>
            <h3 style={{ fontSize: 13 }}>{c('Field notes', 'Field notes')}</h3>
          </div>
          <p style={{ color: 'var(--text-secondary)' }}>{item.notes}</p>
          {item.followUp && (
            <Banner tone="warn">
              {c('A follow-up visit is required before this record can be closed.', 'Kailangan ng follow-up visit bago maisara ang record.')}
            </Banner>
          )}
        </section>
        <div className="stack">
          <section className="surface" style={{ padding: 20 }}>
            <div className="label">{c('Linked record', 'Kaugnay na record')}</div>
            <div style={{ marginTop: 6 }}>
              {rec ? (
                <Link to={`/app/recommendations/${rec.id}`} style={{ color: 'var(--accent)' }}>
                  {rec.title}
                </Link>
              ) : (
                site?.name ?? item.targetId
              )}
            </div>
            <div className="small faint" style={{ marginTop: 4 }}>
              {item.targetType === 'recommendation'
                ? c('Recommendation', 'Rekomendasyon')
                : c('Priority site', 'Priority site')}{' '}
              · {UNITS.find((u) => u.id === unitId)?.name}
            </div>
            <div className="row-wrap" style={{ marginTop: 10 }}>
              {rec && <StatusChip status={rec.status} />}
              {site && <Chip tone="outline">{site.recommendedType}</Chip>}
            </div>
            <div className="row small faint" style={{ marginTop: 12, gap: 6 }}>
              <MapPin size={12} /> {c('Marinduque field station', 'Field station sa Marinduque')}
            </div>
          </section>
          <Banner tone="accent">
            {c(
              'Field validation is written once and cannot be edited from this screen. A correction requires a new visit.',
              'Ang field validation ay naisusulat nang isang beses at hindi na ma-edit dito. Kailangan ng bagong pagbisita para sa correction.'
            )}
          </Banner>
        </div>
      </div>

      <Trust
        source="DENR-PENRO Marinduque field records"
        date={dateTime(item.visitDate, language)}
        cadence={c('Per visit', 'Kada pagbisita')}
        confidence={c('Verified field record', 'Beripikadong field record')}
      />
    </div>
  );
}
