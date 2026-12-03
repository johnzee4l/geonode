import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, FolderKanban } from 'lucide-react';
import { useI18n } from '@/i18n';
import { getProjects } from '@/services/api/delivery';
import { getPlans } from '@/services/api/delivery';
import { useSession } from '@/store/session';
import { UNITS, MUNICIPALITY_BY_ID } from '@/data/seed/geo';
import { nf } from '@/lib/format';
import type { Project, ProjectStatus } from '@/types/domain';
import {
  Chip,
  PageHead,
  Skeleton,
  StatusChip,
  Tabs,
  Trust,
} from '@/components/ui/primitives';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { ProgressBar } from '@/components/ui/primitives';

export default function Projects() {
  const { t, c } = useI18n();
  const navigate = useNavigate();
  const user = useSession((s) => s.user);
  const [filter, setFilter] = useState('all');
  const projects = useQuery({ queryKey: ['projects'], queryFn: getProjects });
  const plans = useQuery({ queryKey: ['plans'], queryFn: getPlans });

  const rows = useMemo(
    () => (projects.data ?? []).filter((p) => filter === 'all' || p.status === filter),
    [projects.data, filter]
  );
  const isOverdue = (project: Project) =>
    project.milestones.some((m) => !m.done && new Date(m.due) < new Date());
  const count = (status: ProjectStatus) =>
    (projects.data ?? []).filter((p) => p.status === status).length;

  const columns: Column<Project>[] = [
    {
      key: 'name',
      header: c('Project', 'Proyekto'),
      render: (row) => (
        <div>
          <div className="primary">{row.name}</div>
          <div className="small faint">
            {MUNICIPALITY_BY_ID[row.municipalityId]?.name} ·{' '}
            {UNITS.find((u) => u.id === row.unitId)?.name}
          </div>
        </div>
      ),
      sortValue: (row) => row.name,
    },
    {
      key: 'plan',
      header: c('Plan', 'Plano'),
      render: (row) => (
        <span className="small muted">
          {(plans.data ?? []).find((p) => p.id === row.planId)?.name ?? row.planId}
        </span>
      ),
      sortValue: (row) => row.planId,
    },
    {
      key: 'progress',
      header: c('Progress', 'Progreso'),
      render: (row) => {
        const done = row.milestones.filter((m) => m.done).length;
        return (
          <div style={{ minWidth: 90 }}>
            <ProgressBar value={(done / row.milestones.length) * 100} />
            <div className="small faint" style={{ marginTop: 3 }}>
              {done}/{row.milestones.length} {c('milestones', 'milestone')}
            </div>
          </div>
        );
      },
      sortValue: (row) =>
        row.milestones.filter((m) => m.done).length / row.milestones.length,
    },
    {
      key: 'due',
      header: c('Next milestone', 'Susunod na milestone'),
      render: (row) => {
        const next = row.milestones.find((m) => !m.done);
        if (!next) return <span className="small faint">{c('Complete', 'Tapos')}</span>;
        const overdue = new Date(next.due) < new Date();
        return (
          <div>
            <div className="small">{next.title}</div>
            <div className={`small ${overdue ? 'warn-text' : 'faint'}`}>
              {overdue && <AlertTriangle size={10} style={{ verticalAlign: -1 }} />}{' '}
              {new Date(next.due).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' })}
            </div>
          </div>
        );
      },
      sortValue: (row) => row.milestones.find((m) => !m.done)?.due ?? '',
    },
    {
      key: 'budget',
      header: c('Budget', 'Budget'),
      align: 'right',
      render: (row) => <span className="mono">₱{nf(row.budgetPhp)}</span>,
      sortValue: (row) => row.budgetPhp,
    },
    {
      key: 'status',
      header: t('common.status'),
      render: (row) => <StatusChip status={row.status} />,
      sortValue: (row) => row.status,
    },
    {
      key: 'flag',
      header: '',
      render: (row) =>
        isOverdue(row) ? <Chip tone="warn">{c('Overdue', 'Overdue')}</Chip> : null,
    },
  ];

  return (
    <div className="page stack-24">
      <PageHead
        kicker={t('nav.delivery')}
        title={t('nav.projects')}
        subtitle={c(
          'Delivery records with milestones, baseline measurements and progress. Projects exist only under an approved plan.',
          'Mga record ng paghahatid na may milestone, baseline at progreso. Ang proyekto ay sa ilalim lamang ng aprubadong plano.'
        )}
        actions={<Chip tone="outline">{projects.data?.length ?? 0} {c('projects', 'proyekto')}</Chip>}
      />

      <Tabs
        items={[
          { id: 'all', label: c('All', 'Lahat'), count: projects.data?.length ?? 0 },
          { id: 'Planned', label: t('status.Planned'), count: count('Planned') },
          { id: 'Ongoing', label: t('status.Ongoing'), count: count('Ongoing') },
          { id: 'Completed', label: t('status.Completed'), count: count('Completed') },
          { id: 'OnHold', label: t('status.OnHold'), count: count('OnHold') },
        ]}
        active={filter}
        onChange={setFilter}
      />

      {projects.isLoading && <Skeleton height={280} />}
      <DataTable
        rows={rows}
        columns={columns}
        rowKey={(row) => row.id}
        searchable
        getSearchText={(row) =>
          `${row.name} ${MUNICIPALITY_BY_ID[row.municipalityId]?.name ?? ''} ${row.agencies.join(' ')}`
        }
        csvName="projects"
        pageSize={10}
        initialSort={{ key: 'due', dir: 'asc' }}
        onRowClick={(row) => navigate(`/app/projects/${row.id}`)}
        emptyTitle={c('No project in this state', 'Walang proyekto sa status na ito')}
        emptyDescription={c(
          'Approve a plan, then create a project from the plan record.',
          'Aprubahan ang plano, pagkatapos gumawa ng proyekto mula sa record ng plano.'
        )}
      />

      {user && (
        <div className="surface" style={{ padding: 18 }}>
          <div className="row" style={{ gap: 8 }}>
            <FolderKanban size={16} className="faint" />
            <span className="label">{c('Delivery rules', 'Patakaran sa paghahatid')}</span>
          </div>
          <p className="small muted" style={{ marginTop: 6 }}>
            {c(
              'Milestones can only be marked by a project manager or administrator. Marking a milestone writes the actor and project to the audit log.',
              'Tanging project manager o administrator ang makakamarka ng milestone. Ang pagmarka ay nagtatala ng actor at proyekto sa audit log.'
            )}
          </p>
        </div>
      )}

      <Trust source="DENR-PENRO project register" date={c('Live', 'Live')} cadence={c('Per milestone', 'Kada milestone')} />
    </div>
  );
}
