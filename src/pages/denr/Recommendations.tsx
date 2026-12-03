import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowUpRight } from 'lucide-react';
import { useI18n } from '@/i18n';
import { getRecommendations } from '@/services/api/recommendations';
import { UNITS } from '@/data/seed/geo';
import { monthShort } from '@/lib/format';
import type { RecStatus } from '@/types/domain';
import {
  Chip,
  PageHead,
  Skeleton,
  StatusChip,
  Tabs,
  Trust,
} from '@/components/ui/primitives';
import { DataTable, type Column } from '@/components/ui/DataTable';
import type { Recommendation } from '@/types/domain';

type Filter = 'all' | RecStatus;

export default function Recommendations() {
  const { t, c, language } = useI18n();
  const navigate = useNavigate();
  const [filter, setFilter] = useState<Filter>('all');
  const recs = useQuery({ queryKey: ['recommendations'], queryFn: getRecommendations });

  const rows = useMemo(
    () => (recs.data ?? []).filter((r) => filter === 'all' || r.status === filter),
    [recs.data, filter]
  );

  const counts = (status: RecStatus) =>
    (recs.data ?? []).filter((r) => r.status === status).length;

  const columns: Column<Recommendation>[] = [
    {
      key: 'title',
      header: c('Recommendation', 'Rekomendasyon'),
      render: (row) => (
        <div>
          <div className="primary">{row.title}</div>
          <div className="small faint">{row.evidence[0]}</div>
        </div>
      ),
      sortValue: (row) => row.title,
    },
    {
      key: 'unit',
      header: c('Sub-watershed', 'Sub-watershed'),
      render: (row) => <span className="small muted">{UNITS.find((u) => u.id === row.unitId)?.name}</span>,
      sortValue: (row) => row.unitId,
    },
    {
      key: 'confidence',
      header: t('common.confidence'),
      render: (row) => <Chip tone="outline">{row.confidence}</Chip>,
      sortValue: (row) => row.confidence,
    },
    {
      key: 'agencies',
      header: c('Agencies', 'Ahensya'),
      render: (row) => <span className="small muted">{row.agencies.join(', ')}</span>,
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
      render: (row) => (
        <span className="small faint">{monthShort(row.updatedAt.slice(0, 7), language)}</span>
      ),
      sortValue: (row) => row.updatedAt,
    },
    {
      key: 'open',
      header: '',
      align: 'right',
      render: () => <ArrowUpRight size={14} className="faint" />,
    },
  ];

  return (
    <div className="page stack-24">
      <PageHead
        kicker={t('nav.priority')}
        title={t('nav.recommendations')}
        subtitle={c(
          'Every recommendation is generated from evidence and moves through review with a written note. Field validation can override the desk assessment.',
          'Bawat rekomendasyon ay mula sa ebidensya at dumadaan sa pagsusuri na may nakasulat na tala. Maaaring baguhin ng field validation ang desk assessment.'
        )}
        actions={<Chip tone="outline">{recs.data?.length ?? 0} {c('total', 'kabuuan')}</Chip>}
      />

      <Tabs
        items={[
          { id: 'all', label: c('All', 'Lahat'), count: recs.data?.length ?? 0 },
          { id: 'Suggested', label: t('status.Suggested'), count: counts('Suggested') },
          { id: 'Reviewed', label: t('status.Reviewed'), count: counts('Reviewed') },
          { id: 'Approved', label: t('status.Approved'), count: counts('Approved') },
          { id: 'Rejected', label: t('status.Rejected'), count: counts('Rejected') },
        ]}
        active={filter}
        onChange={(id) => setFilter(id as Filter)}
      />

      {recs.isLoading ? (
        <Skeleton height={300} />
      ) : (
        <DataTable
          rows={rows}
          columns={columns}
          rowKey={(row) => row.id}
          searchable
          getSearchText={(row) => `${row.title} ${row.type} ${row.agencies.join(' ')}`}
          csvName="recommendations"
          pageSize={12}
          initialSort={{ key: 'updated', dir: 'desc' }}
          onRowClick={(row) => navigate(`/app/recommendations/${row.id}`)}
          emptyTitle={c('Nothing in this status', 'Walang laman ang status na ito')}
        />
      )}

      <div className="grid-4">
        {[
          ['Suggested', c('Awaiting first review', 'Naghihintay ng unang pagsusuri')],
          ['Reviewed', c('Desk assessment complete', 'Tapos ang desk assessment')],
          ['Approved', c('Eligible for a plan', 'Puwede nang gawing plano')],
          ['Rejected', c('Not supported by evidence', 'Hindi sinusuportahan ng ebidensya')],
        ].map(([status, note]) => (
          <div key={status} className="surface" style={{ padding: 16 }}>
            <StatusChip status={status} />
            <div className="mono" style={{ fontSize: 24, marginTop: 8 }}>
              {counts(status as RecStatus)}
            </div>
            <div className="small faint">{note}</div>
          </div>
        ))}
      </div>

      <Trust
        source="GeoNode recommendation engine"
        date={c('Latest assessment', 'Pinakabagong pagtatasa')}
        cadence={c('On demand', 'Kapag kinakailangan')}
        confidence={c('Evidence attached to every entry', 'May ebidensya ang bawat entry')}
      />
    </div>
  );
}
