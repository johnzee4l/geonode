import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ClipboardList } from 'lucide-react';
import { useI18n } from '@/i18n';
import { getPlans } from '@/services/api/delivery';
import { getRecommendations } from '@/services/api/recommendations';
import { UNITS } from '@/data/seed/geo';
import { dateTime, nf } from '@/lib/format';
import type { Plan } from '@/types/domain';
import {
  Chip,
  PageHead,
  Skeleton,
  StatusChip,
  Tabs,
  Trust,
} from '@/components/ui/primitives';
import { DataTable, type Column } from '@/components/ui/DataTable';

export default function Plans() {
  const { t, c, language } = useI18n();
  const navigate = useNavigate();
  const [filter, setFilter] = useState('all');
  const plans = useQuery({ queryKey: ['plans'], queryFn: getPlans });
  const recs = useQuery({ queryKey: ['recommendations'], queryFn: getRecommendations });

  const rows = useMemo(
    () => (plans.data ?? []).filter((p) => filter === 'all' || p.status === filter),
    [plans.data, filter]
  );

  const columns: Column<Plan>[] = [
    {
      key: 'name',
      header: c('Plan', 'Plano'),
      render: (row) => (
        <div>
          <div className="primary">{row.name}</div>
          <div className="small faint">{UNITS.find((u) => u.id === row.unitId)?.name}</div>
        </div>
      ),
      sortValue: (row) => row.name,
    },
    {
      key: 'recommendation',
      header: c('From recommendation', 'Mula sa rekomendasyon'),
      render: (row) => (
        <span className="small muted">
          {(recs.data ?? []).find((r) => r.id === row.recommendationId)?.type ?? row.recommendationId}
        </span>
      ),
      sortValue: (row) => row.recommendationId,
    },
    {
      key: 'actions',
      header: c('Actions', 'Aksyon'),
      align: 'right',
      render: (row) => <span className="mono">{row.actions.length}</span>,
      sortValue: (row) => row.actions.length,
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
      key: 'updated',
      header: t('common.updated'),
      render: (row) => <span className="small faint">{dateTime(row.updatedAt, language)}</span>,
      sortValue: (row) => row.updatedAt,
    },
  ];

  return (
    <div className="page stack-24">
      <PageHead
        kicker={t('nav.delivery')}
        title={t('nav.plans')}
        subtitle={c(
          'Plans sequence an approved recommendation into actions, agencies and a budget. A plan cannot exist without an approved recommendation.',
          'Ang plano ay nagsasaayos ng aprubadong rekomendasyon sa aksyon, ahensya at budget. Walang planong mabubuo nang walang aprubadong rekomendasyon.'
        )}
        actions={<Chip tone="outline">{plans.data?.length ?? 0} {c('plans', 'plano')}</Chip>}
      />

      <Tabs
        items={[
          { id: 'all', label: c('All', 'Lahat'), count: plans.data?.length ?? 0 },
          { id: 'Draft', label: t('status.Draft'), count: (plans.data ?? []).filter((p) => p.status === 'Draft').length },
          { id: 'InReview', label: c('In review', 'Sinusuri'), count: (plans.data ?? []).filter((p) => p.status === 'InReview').length },
          { id: 'Approved', label: t('status.Approved'), count: (plans.data ?? []).filter((p) => p.status === 'Approved').length },
        ]}
        active={filter}
        onChange={setFilter}
      />

      {plans.isLoading && <Skeleton height={260} />}
      <DataTable
        rows={rows}
        columns={columns}
        rowKey={(row) => row.id}
        searchable
        getSearchText={(row) => `${row.name} ${UNITS.find((u) => u.id === row.unitId)?.name ?? ''}`}
        csvName="plans"
        pageSize={10}
        initialSort={{ key: 'updated', dir: 'desc' }}
        onRowClick={(row) => navigate(`/app/plans/${row.id}`)}
        emptyTitle={c('No plan in this state', 'Walang plano sa status na ito')}
        emptyDescription={c(
          'Open an approved recommendation and create a plan from it.',
          'Buksan ang aprubadong rekomendasyon at gumawa ng plano mula rito.'
        )}
      />

      <div className="surface" style={{ padding: 18 }}>
        <div className="row" style={{ gap: 8 }}>
          <ClipboardList size={16} className="faint" />
          <span className="label">{c('Plan rules', 'Patakaran sa plano')}</span>
        </div>
        <p className="small muted" style={{ marginTop: 6 }}>
          {c(
            'Only accounts with the project manager flag can approve a plan. Approval is required before any project can be created, and the plan’s budget must be reflected in the project record.',
            'Tanging project manager flag ang makakaaprubahan ng plano. Kailangan ang approval bago gumawa ng proyekto, at dapat maipakita ang budget ng plano sa record ng proyekto.'
          )}
        </p>
      </div>

      <Trust source="DENR-PENRO planning register" date={c('Live', 'Live')} cadence={c('Per status change', 'Kada pagbabago ng status')} />
    </div>
  );
}
