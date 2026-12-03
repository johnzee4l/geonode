import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, CheckCircle2, FolderKanban, Plus } from 'lucide-react';
import { useI18n } from '@/i18n';
import { useSession } from '@/store/session';
import { useUi } from '@/store/ui';
import { getPlan, setPlanStatus, createProject } from '@/services/api/delivery';
import { getRecommendation } from '@/services/api/recommendations';
import { getProjects } from '@/services/api/delivery';
import { UNITS, MUNICIPALITIES } from '@/data/seed/geo';
import { dateTime, nf } from '@/lib/format';
import { Dialog } from '@/components/ui/Dialog';
import {
  Banner,
  Button,
  Chip,
  Field,
  Input,
  PageHead,
  Select,
  Skeleton,
  StatusChip,
  Trust,
} from '@/components/ui/primitives';

export default function PlanDetail() {
  const { id = '' } = useParams();
  const { t, c, language } = useI18n();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const user = useSession((s) => s.user);
  const toast = useUi((s) => s.toast);
  const plan = useQuery({ queryKey: ['plan', id], queryFn: () => getPlan(id) });
  const rec = useQuery({
    queryKey: ['recommendation', plan.data?.recommendationId],
    queryFn: () => getRecommendation(plan.data!.recommendationId),
    enabled: !!plan.data,
  });
  const projects = useQuery({ queryKey: ['projects'], queryFn: getProjects });
  const [projectOpen, setProjectOpen] = useState(false);
  const [projectName, setProjectName] = useState('');
  const [milestone, setMilestone] = useState('');
  const [saving, setSaving] = useState(false);
  const [moving, setMoving] = useState(false);

  const unit = UNITS.find((u) => u.id === plan.data?.unitId);
  const linked = (projects.data ?? []).filter((p) => p.planId === id);
  const canManage = !!user && (user.role === 'admin' || user.flags.includes('projectManager'));

  const advance = async () => {
    if (!plan.data || !user) return;
    const next = plan.data.status === 'Draft' ? 'InReview' : plan.data.status === 'InReview' ? 'Approved' : null;
    if (!next) return;
    setMoving(true);
    try {
      await setPlanStatus(plan.data.id, next, user.id);
      await plan.refetch();
      await queryClient.invalidateQueries({ queryKey: ['plans'] });
      toast(c('Plan moved and audited.', 'Nailipat ang plano at naitala.'), 'success');
    } catch {
      toast(c('The plan could not move forward.', 'Hindi umusad ang plano.'), 'error');
    } finally {
      setMoving(false);
    }
  };

  const create = async () => {
    const current = plan.data;
    if (!current || !user) return;
    if (!projectName.trim()) {
      toast(c('Enter a project name.', 'Maglagay ng pangalan ng proyekto.'), 'error');
      return;
    }
    setSaving(true);
    try {
      const project = await createProject({
        name: projectName,
        planId: current.id,
        municipalityId: UNITS.find((u) => u.id === current.unitId)?.municipalityIds[0] ?? 'boac',
        agencies: ['DENR-PENRO Marinduque'],
        status: 'Planned',
        budgetPhp: current.budgetPhp,
        milestones: [
          { title: milestone || c('Procurement and mobilization', 'Procurement at mobilization'), due: new Date(Date.now() + 90 * 864e5).toISOString() },
          { title: c('Construction and installation', 'Konstruksyon at pag-install'), due: new Date(Date.now() + 240 * 864e5).toISOString() },
          { title: c('Handover and monitoring', 'Handover at monitoring'), due: new Date(Date.now() + 365 * 864e5).toISOString() },
        ],
        actorId: user.id,
      });
      await queryClient.invalidateQueries({ queryKey: ['projects'] });
      toast(c('Project created from the approved plan.', 'Nagawa ang proyekto mula sa aprubadong plano.'), 'success');
      navigate(`/app/projects/${project.id}`);
    } catch {
      toast(c('The project could not be created.', 'Hindi nagawa ang proyekto.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  if (plan.isLoading) {
    return (
      <div className="page">
        <Skeleton height={320} />
      </div>
    );
  }
  if (!plan.data) {
    return (
      <div className="page">
        <Banner>{c('Plan not found.', 'Hindi mahanap ang plano.')}</Banner>
      </div>
    );
  }
  const item = plan.data;

  return (
    <div className="page stack-24">
      <div className="row-wrap">
        <Link to="/app/plans" className="btn btn-sm btn-ghost">
          <ArrowLeft size={13} /> {t('nav.plans')}
        </Link>
        <div className="right row-wrap">
          <StatusChip status={item.status} />
          {item.status !== 'Approved' && canManage && (
            <Button size="sm" variant="primary" loading={moving} onClick={() => void advance()}>
              <CheckCircle2 size={13} />{' '}
              {item.status === 'Draft' ? c('Move to review', 'Ilipat sa pagsusuri') : c('Approve plan', 'Aprubahan ang plano')}
            </Button>
          )}
          {item.status === 'Approved' && (
            <Button size="sm" variant="primary" onClick={() => setProjectOpen(true)}>
              <Plus size={13} /> {c('Create project', 'Gumawa ng proyekto')}
            </Button>
          )}
        </div>
      </div>
      <PageHead
        kicker={c('Plan', 'Plano')}
        title={item.name}
        subtitle={`${unit?.name ?? item.unitId} · ${dateTime(item.updatedAt, language)} · ₱${nf(item.budgetPhp)}`}
        actions={
          rec.data ? (
            <Link to={`/app/recommendations/${rec.data.id}`} className="btn btn-sm btn-ghost">
              {c('Source recommendation', 'Pinagmulang rekomendasyon')}
            </Link>
          ) : undefined
        }
      />

      {!canManage && item.status !== 'Approved' && (
        <Banner tone="accent">
          {c(
            'Only accounts with the project manager flag can approve a plan. You can read the plan and its linked project.',
            'Tanging project manager flag ang makakaaprubahan ng plano. Nababasa mo ang plano at kaugnay na proyekto.'
          )}
        </Banner>
      )}

      {item.status === 'Approved' && linked.length === 0 && (
        <Banner tone="accent">
          {c(
            'This plan is approved and ready for delivery. Creating a project copies its budget and records the starting baseline.',
            'Aprubado na ang plano at handa nang ipatupad. Ang paggawa ng proyekto ay kumokopya ng budget at nagtatala ng baseline.'
          )}
        </Banner>
      )}

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <section className="surface" style={{ padding: 20 }}>
          <h2>{c('Sequenced actions', 'Sunod-sunod na aksyon')}</h2>
          <div className="table-wrap" style={{ marginTop: 10 }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>{c('Action', 'Aksyon')}</th>
                  <th>{c('Agency', 'Ahensya')}</th>
                  <th>{c('Timeline', 'Timeline')}</th>
                  <th className="right">{c('Budget', 'Budget')}</th>
                </tr>
              </thead>
              <tbody>
                {item.actions.map((action) => (
                  <tr key={action.id}>
                    <td className="primary">{action.title}</td>
                    <td className="small muted">{action.agency}</td>
                    <td className="small muted">{action.timeline}</td>
                    <td className="num">₱{nf(action.budgetPhp)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="between" style={{ marginTop: 12 }}>
            <span className="label">{c('Total budget', 'Kabuuang budget')}</span>
            <span className="mono">₱{nf(item.budgetPhp)}</span>
          </div>
        </section>

        <div className="stack">
          <section className="surface" style={{ padding: 20 }}>
            <div className="label">{c('Source', 'Pinagmulan')}</div>
            {rec.data ? (
              <>
                <div style={{ marginTop: 6 }}>{rec.data.title}</div>
                <div className="small faint" style={{ marginTop: 3 }}>
                  {rec.data.rationale}
                </div>
                <div className="row-wrap" style={{ marginTop: 8 }}>
                  <StatusChip status={rec.data.status} />
                  <Chip tone="outline">{rec.data.confidence}</Chip>
                </div>
              </>
            ) : (
              <p className="small muted" style={{ marginTop: 6 }}>{c('Recommendation unavailable.', 'Walang rekomendasyon.')}</p>
            )}
          </section>
          <section className="surface" style={{ padding: 20 }}>
            <div className="between">
              <h2>{c('Projects from this plan', 'Proyekto mula sa planong ito')}</h2>
              <FolderKanban size={16} className="faint" />
            </div>
            {linked.map((project) => (
              <div key={project.id} className="list-row">
                <div className="grow">
                  <Link to={`/app/projects/${project.id}`} style={{ color: 'var(--text-primary)' }}>
                    {project.name}
                  </Link>
                  <div className="small faint">
                    {project.milestones.filter((m) => m.done).length}/{project.milestones.length}{' '}
                    {c('milestones', 'milestone')}
                  </div>
                </div>
                <StatusChip status={project.status} />
              </div>
            ))}
            {linked.length === 0 && (
              <p className="small muted" style={{ marginTop: 6 }}>
                {c('No project has been created yet.', 'Wala pang nagawang proyekto.')}
              </p>
            )}
          </section>
          <Banner tone="warn">
            {c(
              'Approved plans do not commit funds. A project requires its own budget line and procurement route.',
              'Ang aprubadong plano ay hindi commitment ng pondo. Kailangan ng proyekto ang sariling budget line at procurement route.'
            )}
          </Banner>
        </div>
      </div>

      <Trust source="DENR-PENRO planning register" date={dateTime(item.updatedAt, language)} cadence={c('Per status change', 'Kada pagbabago ng status')} />

      <Dialog
        open={projectOpen}
        onClose={() => setProjectOpen(false)}
        title={c('Create a project', 'Gumawa ng proyekto')}
        description={c(
          'The project copies the plan budget and records the current assessment as its baseline.',
          'Kinokopya ng proyekto ang budget ng plano at itinatala ang kasalukuyang pagtatasa bilang baseline.'
        )}
        actions={
          <>
            <Button variant="ghost" onClick={() => setProjectOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button variant="primary" loading={saving} onClick={() => void create()}>
              {c('Create project', 'Gumawa ng proyekto')}
            </Button>
          </>
        }
      >
        <div className="stack">
          <Field label={c('Project name', 'Pangalan ng proyekto')} htmlFor="project-name">
            <Input id="project-name" value={projectName} onChange={(event) => setProjectName(event.target.value)} />
          </Field>
          <Field label={c('First milestone', 'Unang milestone')} htmlFor="project-milestone">
            <Input
              id="project-milestone"
              value={milestone}
              onChange={(event) => setMilestone(event.target.value)}
              placeholder={c('Procurement and mobilization', 'Procurement at mobilization')}
            />
          </Field>
          <Field label={c('Municipality', 'Munisipyo')} htmlFor="project-municipality">
            <Select id="project-municipality" defaultValue={unit?.municipalityIds[0]}>
              {MUNICIPALITIES.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </Select>
          </Field>
        </div>
      </Dialog>
    </div>
  );
}
