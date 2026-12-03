import { Link, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, CheckCircle2, Circle, MapPin } from 'lucide-react';
import { useI18n } from '@/i18n';
import { useSession } from '@/store/session';
import { useUi } from '@/store/ui';
import { getProject, getProjectImpact, getPlan, toggleMilestone } from '@/services/api/delivery';
import { getRecommendation } from '@/services/api/recommendations';
import { UNITS, MUNICIPALITY_BY_ID } from '@/data/seed/geo';
import { dateTime, nf } from '@/lib/format';
import {
  Banner,
  Chip,
  Delta,
  PageHead,
  ProgressBar,
  Skeleton,
  StatusChip,
  Trust,
} from '@/components/ui/primitives';

export default function ProjectDetail() {
  const { id = '' } = useParams();
  const { t, c, language } = useI18n();
  const user = useSession((s) => s.user);
  const toast = useUi((s) => s.toast);
  const queryClient = useQueryClient();
  const project = useQuery({ queryKey: ['project', id], queryFn: () => getProject(id) });
  const impact = useQuery({ queryKey: ['project-impact', id], queryFn: () => getProjectImpact(id) });
  const plan = useQuery({
    queryKey: ['plan', project.data?.planId],
    queryFn: () => getPlan(project.data!.planId),
    enabled: !!project.data,
  });
  const rec = useQuery({
    queryKey: ['recommendation', plan.data?.recommendationId],
    queryFn: () => getRecommendation(plan.data!.recommendationId),
    enabled: !!plan.data,
  });
  const canManage = !!user && (user.role === 'admin' || user.flags.includes('projectManager'));

  if (project.isLoading) {
    return (
      <div className="page">
        <Skeleton height={340} />
      </div>
    );
  }
  if (!project.data) {
    return (
      <div className="page">
        <Banner>{c('Project not found.', 'Hindi mahanap ang proyekto.')}</Banner>
      </div>
    );
  }
  const item = project.data;
  const done = item.milestones.filter((m) => m.done).length;
  const progress = (done / item.milestones.length) * 100;
  const overdue = item.milestones.filter((m) => !m.done && new Date(m.due) < new Date());

  const toggle = async (milestoneId: string, value: boolean) => {
    if (!user) return;
    await toggleMilestone(item.id, milestoneId, value, user.id);
    await project.refetch();
    await queryClient.invalidateQueries({ queryKey: ['projects'] });
    toast(c('Milestone updated.', 'Na-update ang milestone.'), 'success');
  };

  return (
    <div className="page stack-24">
      <div className="row-wrap">
        <Link to="/app/projects" className="btn btn-sm btn-ghost">
          <ArrowLeft size={13} /> {t('nav.projects')}
        </Link>
        <div className="right row-wrap">
          <StatusChip status={item.status} />
          {overdue.length > 0 && (
            <Chip tone="warn">
              {overdue.length} {c('overdue', 'overdue')}
            </Chip>
          )}
        </div>
      </div>
      <PageHead
        kicker={c('Project record', 'Record ng proyekto')}
        title={item.name}
        subtitle={`${MUNICIPALITY_BY_ID[item.municipalityId]?.name} · ${UNITS.find((u) => u.id === item.unitId)?.name} · ${dateTime(item.startedAt, language)}`}
        actions={<Chip tone="outline">₱{nf(item.budgetPhp)}</Chip>}
      />

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <div className="stack">
          <section className="surface" style={{ padding: 20 }}>
            <div className="between">
              <h2>{c('Milestones', 'Mga milestone')}</h2>
              <span className="mono small">{Math.round(progress)}%</span>
            </div>
            <div style={{ marginTop: 10 }}>
              <ProgressBar value={progress} />
            </div>
            <div className="stack" style={{ marginTop: 14 }}>
              {item.milestones.map((milestone) => {
                const late = !milestone.done && new Date(milestone.due) < new Date();
                return (
                  <div key={milestone.id} className="list-row" style={{ alignItems: 'flex-start' }}>
                    <button
                      type="button"
                      className="icon-btn"
                      aria-label={
                        milestone.done
                          ? c('Mark milestone open', 'Markahang bukas ang milestone')
                          : c('Mark milestone done', 'Markahang tapos ang milestone')
                      }
                      disabled={!canManage}
                      onClick={() => void toggle(milestone.id, !milestone.done)}
                      style={{ color: milestone.done ? 'var(--data-gain)' : 'var(--text-tertiary)' }}
                    >
                      {milestone.done ? <CheckCircle2 size={18} /> : <Circle size={18} />}
                    </button>
                    <div className="grow">
                      <div style={{ textDecoration: milestone.done ? 'line-through' : 'none' }}>
                        {milestone.title}
                      </div>
                      <div className={`small ${late ? 'warn-text' : 'faint'}`}>
                        {late ? c('Overdue', 'Overdue') : c('Due', 'Takda')}{' '}
                        {new Date(milestone.due).toLocaleDateString('en-PH', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </div>
                    </div>
                    {milestone.done && <Chip tone="gain">{c('Done', 'Tapos')}</Chip>}
                  </div>
                );
              })}
            </div>
            {!canManage && (
              <div className="small faint" style={{ marginTop: 8 }}>
                {c(
                  'Only a project manager or administrator can mark milestones.',
                  'Tanging project manager o administrator ang makakamarka ng milestone.'
                )}
              </div>
            )}
          </section>

          <section className="surface" style={{ padding: 20 }}>
            <div className="between">
              <h2>{c('Impact against baseline', 'Epekto kumpara sa baseline')}</h2>
              <Chip tone="outline">{c('Measured monthly', 'Sukat kada buwan')}</Chip>
            </div>
            {impact.data && (
              <>
                <div className="grid-2" style={{ marginTop: 12 }}>
                  <div className="surface" style={{ padding: 14 }}>
                    <div className="label">{c('WSVI now', 'WSVI ngayon')}</div>
                    <div className="row" style={{ gap: 8, alignItems: 'baseline' }}>
                      <span className="mono" style={{ fontSize: 22 }}>
                        {impact.data.current.wsvi.toFixed(1)}
                      </span>
                      <Delta value={impact.data.delta.wsvi} invert />
                    </div>
                    <div className="small faint">
                      {c('Baseline', 'Baseline')} {impact.data.baseline.wsvi.toFixed(1)}
                    </div>
                  </div>
                  <div className="surface" style={{ padding: 14 }}>
                    <div className="label">{c('NDVI now', 'NDVI ngayon')}</div>
                    <div className="row" style={{ gap: 8, alignItems: 'baseline' }}>
                      <span className="mono" style={{ fontSize: 22 }}>
                        {impact.data.current.ndvi.toFixed(2)}
                      </span>
                      <Delta value={impact.data.delta.ndvi * 100} />
                    </div>
                    <div className="small faint">
                      {c('Baseline', 'Baseline')} {impact.data.baseline.ndvi.toFixed(2)}
                    </div>
                  </div>
                  <div className="surface" style={{ padding: 14 }}>
                    <div className="label">{c('Soil moisture', 'Halumigmig ng lupa')}</div>
                    <div className="row" style={{ gap: 8, alignItems: 'baseline' }}>
                      <span className="mono" style={{ fontSize: 22 }}>
                        {impact.data.current.soilMoisture.toFixed(2)}
                      </span>
                      <Delta value={impact.data.delta.soilMoisture * 100} />
                    </div>
                    <div className="small faint">
                      {c('Baseline', 'Baseline')} {impact.data.baseline.soilMoisture.toFixed(2)}
                    </div>
                  </div>
                  <div className="surface" style={{ padding: 14 }}>
                    <div className="label">{c('Rainfall', 'Ulan')}</div>
                    <div className="row" style={{ gap: 8, alignItems: 'baseline' }}>
                      <span className="mono" style={{ fontSize: 22 }}>
                        {impact.data.current.rainfallMm} mm
                      </span>
                      <Delta value={impact.data.delta.rainfallMm} />
                    </div>
                    <div className="small faint">
                      {c('Baseline', 'Baseline')} {impact.data.baseline.rainfallMm} mm
                    </div>
                  </div>
                </div>
                <Banner tone="accent">
                  {c(
                    'A lower WSVI and higher NDVI are the intended direction. One month is not an outcome; read the trend across at least a full season.',
                    'Mas mababang WSVI at mas mataas na NDVI ang layunin. Ang isang buwan ay hindi outcome; tingnan ang takbo sa buong season.'
                  )}
                </Banner>
              </>
            )}
          </section>
        </div>

        <div className="stack">
          <section className="surface" style={{ padding: 20 }}>
            <div className="label">{c('Governance', 'Pamahalaan')}</div>
            <div className="stack" style={{ marginTop: 8 }}>
              <div className="between">
                <span className="small muted">{c('Plan', 'Plano')}</span>
                {plan.data ? (
                  <Link to={`/app/plans/${plan.data.id}`} style={{ color: 'var(--accent)' }}>
                    {plan.data.name}
                  </Link>
                ) : (
                  <span className="small faint">—</span>
                )}
              </div>
              <div className="between">
                <span className="small muted">{c('Recommendation', 'Rekomendasyon')}</span>
                {rec.data ? (
                  <Link to={`/app/recommendations/${rec.data.id}`} style={{ color: 'var(--accent)' }}>
                    {rec.data.type}
                  </Link>
                ) : (
                  <span className="small faint">—</span>
                )}
              </div>
              <div className="between">
                <span className="small muted">{c('Agencies', 'Ahensya')}</span>
                <span className="small right">{item.agencies.join(', ')}</span>
              </div>
              <div className="between">
                <span className="small muted">{c('Municipality', 'Munisipyo')}</span>
                <span className="small">{MUNICIPALITY_BY_ID[item.municipalityId]?.name}</span>
              </div>
            </div>
          </section>
          <section className="surface" style={{ padding: 20 }}>
            <div className="label">{c('Baseline at approval', 'Baseline sa approval')}</div>
            <div className="table-wrap" style={{ marginTop: 8 }}>
              <table className="data-table">
                <tbody>
                  <tr>
                    <td>{c('WSVI', 'WSVI')}</td>
                    <td className="num">{item.baseline.wsvi.toFixed(1)}</td>
                  </tr>
                  <tr>
                    <td>{c('NDVI', 'NDVI')}</td>
                    <td className="num">{item.baseline.ndvi.toFixed(2)}</td>
                  </tr>
                  <tr>
                    <td>{c('Soil moisture', 'Halumigmig ng lupa')}</td>
                    <td className="num">{item.baseline.soilMoisture.toFixed(2)}</td>
                  </tr>
                  <tr>
                    <td>{c('Rainfall', 'Ulan')}</td>
                    <td className="num">{item.baseline.rainfallMm} mm</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
          <div className="surface" style={{ padding: 16 }}>
            <div className="row" style={{ gap: 6 }}>
              <MapPin size={13} className="faint" />
              <span className="small faint">
                {c('Milestone completion and baseline edits are written to the audit log.', 'Ang milestone at baseline edit ay naitala sa audit log.')}
              </span>
            </div>
          </div>
        </div>
      </div>

      <Trust source="DENR-PENRO project register" date={dateTime(item.startedAt, language)} cadence={c('Per milestone', 'Kada milestone')} />
    </div>
  );
}
