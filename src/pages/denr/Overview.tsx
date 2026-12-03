import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  ArrowUpRight,
  Check,
  ClipboardList,
  FileText,
  FolderKanban,
  ShieldAlert,
  Target,
  X,
} from 'lucide-react';
import { useI18n } from '@/i18n';
import { useSession } from '@/store/session';
import { useUi } from '@/store/ui';
import { getOverview, getIslandSeries } from '@/services/api/wsvi';
import {
  acknowledgeAnomaly,
  dismissAnomaly,
  getAnomalies,
} from '@/services/api/indicators';
import { getPrioritySites } from '@/services/api/priority';
import { getRecommendations } from '@/services/api/recommendations';
import { getReports } from '@/services/api/reports';
import { getProjects } from '@/services/api/delivery';
import { UNITS } from '@/data/seed/geo';
import { MONTHS } from '@/data/seed/series';
import { monthShort, relativeTime } from '@/lib/format';
import {
  Banner,
  Button,
  Chip,
  PageHead,
  ProgressBar,
  Skeleton,
  StatusChip,
  Tabs,
} from '@/components/ui/primitives';
import { Ring } from '@/components/ui/Ring';
import { LineTrend } from '@/components/ui/charts';
import { CLASS_COLORS } from '@/components/map/layers';
import { INDICATOR_LABEL } from '@/services/engine/anomalies';

export default function Overview() {
  const { t, c, language } = useI18n();
  const user = useSession((s) => s.user);
  const toast = useUi((s) => s.toast);
  const queryClient = useQueryClient();
  const [feed, setFeed] = useState<'alerts' | 'sites'>('alerts');
  const overview = useQuery({ queryKey: ['overview'], queryFn: getOverview });
  const island = useQuery({ queryKey: ['island-series'], queryFn: getIslandSeries });
  const anomalies = useQuery({ queryKey: ['anomalies'], queryFn: getAnomalies });
  const sites = useQuery({ queryKey: ['priority-sites'], queryFn: () => getPrioritySites() });
  const recommendations = useQuery({ queryKey: ['recommendations'], queryFn: getRecommendations });
  const reports = useQuery({ queryKey: ['reports'], queryFn: getReports });
  const projects = useQuery({ queryKey: ['projects'], queryFn: getProjects });

  const mean = overview.data?.mean ?? 0;
  const klass =
    mean >= 75 ? 'Critical' : mean >= 50 ? 'High' : mean >= 25 ? 'Moderate' : 'Low';
  const openRecs = (recommendations.data ?? []).filter((r) => r.status === 'Suggested');
  const inReview = (reports.data ?? []).filter((r) => r.status === 'InReview');
  const unacknowledged = (anomalies.data ?? []).filter((a) => !a.acknowledged).slice(0, 6);
  const activeProjects = (projects.data ?? []).filter((p) => p.status === 'Ongoing');
  const series = (island.data ?? []).slice(-12).map((row) => ({
    month: monthShort(row.month, language),
    mean: row.mean,
    highCritical: row.highCritical,
  }));
  const trend = overview.data?.trend ?? 'stable';

  const handleAcknowledge = async (id: string) => {
    if (!user) return;
    await acknowledgeAnomaly(id, user.id);
    await anomalies.refetch();
    toast(c('Anomaly acknowledged and written to the audit log.', 'Kinilala ang anomaly at naitala sa audit log.'), 'success');
  };

  const handleDismiss = async (id: string) => {
    if (!user) return;
    await dismissAnomaly(id, user.id);
    await anomalies.refetch();
    toast(c('Anomaly dismissed.', 'Na-dismiss ang anomaly.'), 'info');
  };

  return (
    <div className="page stack-24">
      <PageHead
        kicker={t('nav.denrSurface')}
        title={t('nav.overview')}
        subtitle={c(
          'The operational picture for Marinduque: severity, review queues, priority sites and the outlook.',
          'Ang operational na kalagayan ng Marinduque: tindi, review queue, priority site at pananaw.'
        )}
        actions={
          <>
            <Chip tone={klass === 'Critical' ? 'critical' : klass === 'High' ? 'high' : 'gain'} dot>
              {t(`status.${klass}` as never, klass)}
            </Chip>
            <span className="small faint">
              {monthShort(overview.data?.month ?? MONTHS[MONTHS.length - 1], language)}
            </span>
            <Link to="/app/priority" className="btn btn-sm">
              <Target size={13} /> {t('nav.priority')}
            </Link>
          </>
        }
      />

      {overview.isLoading && <Skeleton height={140} />}

      <div className="grid-4">
        <div className="canvas-section" style={{ padding: 20 }}>
          <div className="kpi-metric">
            <Ring
              size="M"
              value={mean}
              tone={CLASS_COLORS[klass as 'Low']}
              ariaLabel={`Mean water security vulnerability ${mean}`}
            />
            <div>
              <h3 className="kpi-title">{c('Island vulnerability', 'Kahinaan ng isla')}</h3>
              <div className="row" style={{ gap: 6, marginTop: 4 }}>
                <span className={`delta ${trend === 'rising' ? 'down' : trend === 'declining' ? 'up' : 'flat'}`}>
                  {trend === 'rising' ? '▲' : trend === 'declining' ? '▼' : '—'}{' '}
                  {trend}
                </span>
              </div>
              <div className="small faint" style={{ marginTop: 4 }}>
                {overview.data?.unitCount ?? 0} {c('units assessed', 'yunit ang sinuri')}
              </div>
            </div>
          </div>
        </div>
        <div className="canvas-section" style={{ padding: 20 }}>
          <div className="kpi-metric">
            <Ring
              size="M"
              value={overview.data?.highCriticalShare ?? 0}
              unit="%"
              tone="var(--sev-high)"
              ariaLabel={`Area High or Critical ${overview.data?.highCriticalShare ?? 0} percent`}
            />
            <div>
              <h3 className="kpi-title">{c('Area at elevated risk', 'Lugar na may mataas na panganib')}</h3>
              <div className="small muted" style={{ marginTop: 4 }}>
                {c('Share of sub-watershed area in the top two classes.', 'Bahagi ng sub-watershed sa dalawang pinakamataas na kategorya.')}
              </div>
            </div>
          </div>
        </div>
        <div className="canvas-section" style={{ padding: 20 }}>
          <div className="kpi-metric">
            <Ring
              size="M"
              value={openRecs.length}
              max={20}
              tone="var(--accent)"
              ariaLabel={`Open recommendations ${openRecs.length}`}
            />
            <div>
              <h3 className="kpi-title">{c('Review queue', 'Review queue')}</h3>
              <div className="small muted" style={{ marginTop: 4 }}>
                {openRecs.length} {c('awaiting review', 'naghihintay ng pagsusuri')}
              </div>
              <Link to="/app/recommendations" className="btn-link small" style={{ marginTop: 6 }}>
                {c('Open queue', 'Buksan ang queue')} <ArrowUpRight size={11} />
              </Link>
            </div>
          </div>
        </div>
        <div className="canvas-section" style={{ padding: 20 }}>
          <div className="kpi-metric">
            <Ring
              size="M"
              value={unacknowledged.length}
              max={Math.max(1, (anomalies.data ?? []).length)}
              tone="var(--sev-critical)"
              ariaLabel={`New anomalies ${unacknowledged.length}`}
            />
            <div>
              <h3 className="kpi-title">{c('Alert feed', 'Alert feed')}</h3>
              <div className="small muted" style={{ marginTop: 4 }}>
                {(anomalies.data ?? []).length} {c('flags this cycle', 'flag sa cycle na ito')}
              </div>
              <Link to="/app/analytics/anomalies" className="btn-link small" style={{ marginTop: 6 }}>
                {c('All anomalies', 'Lahat ng anomaly')} <ArrowUpRight size={11} />
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <section>
          <div className="section-title">
            <h2>{c('Operations feed', 'Feed ng operasyon')}</h2>
            <Tabs
              items={[
                { id: 'alerts', label: c('Alerts', 'Alerto'), count: unacknowledged.length },
                { id: 'sites', label: c('Priority sites', 'Priority site'), count: (sites.data ?? []).length },
              ]}
              active={feed}
              onChange={(value) => setFeed(value as 'alerts' | 'sites')}
            />
          </div>
          <div className="canvas-section" style={{ padding: 18 }}>
            {feed === 'alerts' ? (
              <>
                {unacknowledged.map((anomaly) => (
                  <div key={anomaly.id} className="list-row">
                    <div className={`chip chip-${anomaly.severity === 'Severe' ? 'critical' : anomaly.severity === 'Elevated' ? 'high' : 'warn'}`}>
                      <span className="dot" />
                      {t(`status.${anomaly.severity}` as never, anomaly.severity)}
                    </div>
                    <div className="grow">
                      <div style={{ fontSize: 13 }}>
                        {UNITS.find((u) => u.id === anomaly.unitId)?.name} ·{' '}
                        {INDICATOR_LABEL[anomaly.indicator] ?? anomaly.indicator}
                      </div>
                      <div className="small faint">
                        {monthShort(anomaly.period, language)} · z = {anomaly.z}
                      </div>
                    </div>
                    <div className="row" style={{ gap: 2 }}>
                      <button
                        type="button"
                        className="icon-btn"
                        aria-label={c('Acknowledge', 'Kilalanin')}
                        title={c('Acknowledge', 'Kilalanin')}
                        onClick={() => void handleAcknowledge(anomaly.id)}
                      >
                        <Check size={14} />
                      </button>
                      <button
                        type="button"
                        className="icon-btn"
                        aria-label={c('Dismiss', 'I-dismiss')}
                        title={c('Dismiss', 'I-dismiss')}
                        onClick={() => void handleDismiss(anomaly.id)}
                      >
                        <X size={14} />
                      </button>
                    </div>
                  </div>
                ))}
                {unacknowledged.length === 0 && (
                  <p className="small muted">{c('No unacknowledged anomalies.', 'Walang hindi pa kinikilalang anomaly.')}</p>
                )}
              </>
            ) : (
              (sites.data ?? []).slice(0, 6).map((site, index) => (
                <div key={site.id} className="list-row">
                  <span className="mono faint" style={{ width: 22 }}>
                    {index + 1}
                  </span>
                  <div className="grow">
                    <div style={{ fontSize: 13 }}>{site.name}</div>
                    <div className="small faint">
                      {site.unitName} · {site.municipalityName}
                    </div>
                  </div>
                  <span className="mono small">{site.score.toFixed(1)}</span>
                  <StatusChip status={site.klass} />
                </div>
              ))
            )}
          </div>
        </section>

        <section>
          <div className="section-title">
            <h2>{c('Review queue', 'Review queue')}</h2>
            <span className="small faint">{c('Needs a decision', 'Kailangan ng desisyon')}</span>
          </div>
          <div className="canvas-section" style={{ padding: 18 }}>
            <Link to="/app/recommendations" className="list-row" style={{ color: 'inherit' }}>
              <ShieldAlert size={16} className="faint" />
              <div className="grow">
                <div style={{ fontSize: 13 }}>{c('Recommendations to review', 'Rekomendasyong susuriin')}</div>
                <div className="small faint">{c('Status changes require a note', 'Kailangan ng tala ang pagbabago ng status')}</div>
              </div>
              <span className="mono">{openRecs.length}</span>
            </Link>
            <Link to="/app/reports" className="list-row" style={{ color: 'inherit' }}>
              <FileText size={16} className="faint" />
              <div className="grow">
                <div style={{ fontSize: 13 }}>{c('Reports in review', 'Ulat na sinusuri')}</div>
                <div className="small faint">{c('Approved reports can be published', 'Aprubadong ulat ang maaaring ilathala')}</div>
              </div>
              <span className="mono">{inReview.length}</span>
            </Link>
            <Link to="/app/validations" className="list-row" style={{ color: 'inherit' }}>
              <ClipboardList size={16} className="faint" />
              <div className="grow">
                <div style={{ fontSize: 13 }}>{c('Field validations recorded', 'Naitalang field validation')}</div>
                <div className="small faint">{c('Updates the linked recommendation', 'Nagbabago sa kaugnay na rekomendasyon')}</div>
              </div>
              <span className="mono">{c('Open', 'Buksan')}</span>
            </Link>
          </div>
        </section>
      </div>

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <section className="canvas-section" style={{ padding: 20 }}>
          <div className="section-title">
            <div>
              <h2>{c('Twelve-month vulnerability', 'Labindalawang buwang kahinaan')}</h2>
              <p className="small faint">
                {c('Island mean WSVI and count of High or Critical units', 'Karaniwang WSVI ng isla at bilang ng Mataas o Kritikal na yunit')}
              </p>
            </div>
            <Activity size={17} className="faint" />
          </div>
          <LineTrend
            data={series}
            xKey="month"
            height={230}
            series={[{ key: 'mean', label: c('Mean WSVI', 'Karaniwang WSVI') }]}
          />
          <Banner tone="accent">
            {c(
              'Outlook is presented as a range, never a guarantee. Confidence narrows the near term and widens with lead time.',
              'Ang pananaw ay saklaw, hindi garantiya. Mas makitid ang kumpiyansa sa malapit na buwan at lumalaki sa mas matagal na panahon.'
            )}
          </Banner>
          <div className="row-wrap" style={{ marginTop: 10 }}>
            <Link to="/app/analytics/outlook" className="btn btn-sm btn-ghost">
              {c('Open trend and outlook', 'Buksan ang takbo at pananaw')}
            </Link>
          </div>
        </section>

        <section>
          <div className="section-title">
            <h2>{c('Active projects', 'Aktibong proyekto')}</h2>
            <FolderKanban size={17} className="faint" />
          </div>
          <div className="canvas-section" style={{ padding: 18 }}>
            {activeProjects.map((project) => {
              const done = project.milestones.filter((m) => m.done).length;
              const progress = (done / project.milestones.length) * 100;
              return (
                <div key={project.id} className="list-row" style={{ alignItems: 'flex-start' }}>
                  <div className="grow">
                    <Link to={`/app/projects/${project.id}`} style={{ fontSize: 13, color: 'var(--text-primary)' }}>
                      {project.name}
                    </Link>
                    <div className="small faint">
                      {done}/{project.milestones.length} {c('milestones', 'milestone')} ·{' '}
                      {c('next', 'susunod')} {project.milestones.find((m) => !m.done)?.title ?? '—'}
                    </div>
                    <div style={{ marginTop: 8 }}>
                      <ProgressBar value={progress} />
                    </div>
                  </div>
                  <StatusChip status={project.status} />
                </div>
              );
            })}
            {activeProjects.length === 0 && (
              <p className="small muted">{c('No active project at the moment.', 'Walang aktibong proyekto sa ngayon.')}</p>
            )}
            <Link to="/app/projects" className="btn btn-sm btn-ghost" style={{ marginTop: 8 }}>
              {t('common.viewAll')}
            </Link>
          </div>
          <Banner tone="warn">
            {c(
              'Projects can only be created from approved plans. Overdue milestones are highlighted in the project list.',
              'Ang proyekto ay mula lamang sa aprubadong plano. Naka-highlight ang overdue milestone sa listahan ng proyekto.'
            )}
          </Banner>
        </section>
      </div>

      <div className="grid-2">
        <div className="canvas-section" style={{ padding: 18 }}>
          <div className="between">
            <div>
              <div className="label">{c('Latest advisory', 'Pinakabagong abiso')}</div>
              <div className="small muted" style={{ marginTop: 3 }}>
                {c('Published advisories appear on the public surface immediately.', 'Ang nailathalang abiso ay agad lumalabas sa pampublikong bahagi.')}
              </div>
            </div>
            <Link to="/app/advisories" className="btn btn-sm btn-ghost">
              {c('Manage', 'Pamahalaan')}
            </Link>
          </div>
        </div>
      </div>

      <div className="trust">
        {c('Last assessment', 'Huling pagtatasa')} {relativeTime(new Date().toISOString(), language)}
      </div>
    </div>
  );
}
