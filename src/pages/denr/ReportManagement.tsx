import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { FileText, Plus } from 'lucide-react';
import { useI18n } from '@/i18n';
import { getReports } from '@/services/api/reports';
import { getUsers } from '@/services/api/admin';
import { dateTime } from '@/lib/format';
import type { Report, ReportStatus } from '@/types/domain';
import {
  Chip,
  PageHead,
  Skeleton,
  StatusChip,
  Tabs,
  Trust,
} from '@/components/ui/primitives';
import { DataTable, type Column } from '@/components/ui/DataTable';

type Filter = 'all' | ReportStatus;

export default function ReportManagement() {
  const { t, c, language } = useI18n();
  const navigate = useNavigate();
  const [filter, setFilter] = useState<Filter>('all');
  const reports = useQuery({ queryKey: ['reports'], queryFn: getReports });
  const users = useQuery({ queryKey: ['users'], queryFn: getUsers });

  const rows = useMemo(
    () => (reports.data ?? []).filter((r) => filter === 'all' || r.status === filter),
    [reports.data, filter]
  );
  const count = (status: ReportStatus) =>
    (reports.data ?? []).filter((r) => r.status === status).length;

  const columns: Column<Report>[] = [
    {
      key: 'title',
      header: c('Report', 'Ulat'),
      render: (row) => (
        <div>
          <div className="primary">
            {row.type} — {row.scopeName}
          </div>
          <div className="small faint">
            {row.scope === 'municipality' ? c('Municipality', 'Munisipyo') : c('Sub-watershed', 'Sub-watershed')} ·{' '}
            {row.period}
          </div>
        </div>
      ),
      sortValue: (row) => `${row.type} ${row.scopeName}`,
    },
    {
      key: 'confidence',
      header: t('common.confidence'),
      render: (row) => <Chip tone="outline">{row.confidence}</Chip>,
      sortValue: (row) => row.confidence,
    },
    {
      key: 'author',
      header: c('Prepared by', 'Inihanda ni'),
      render: (row) => (
        <span className="small muted">
          {(users.data ?? []).find((u) => u.id === row.authorId)?.name ?? row.authorId}
        </span>
      ),
      sortValue: (row) => row.authorId,
    },
    {
      key: 'status',
      header: t('common.status'),
      render: (row) => <StatusChip status={row.status} />,
      sortValue: (row) => row.status,
    },
    {
      key: 'generated',
      header: c('Generated', 'Nagawa'),
      render: (row) => <span className="small faint">{dateTime(row.generatedAt, language)}</span>,
      sortValue: (row) => row.generatedAt,
    },
  ];

  return (
    <div className="page stack-24">
      <PageHead
        kicker={t('nav.delivery')}
        title={t('nav.reportManagement')}
        subtitle={c(
          'Reviews and publications. A report is generated into review and cannot be edited; only an approved report can be published to the public surface, and every transition is audited.',
          'Pagsusuri at publikasyon. Ang ulat ay napupunta sa pagsusuri at hindi mae-edit; tanging aprubadong ulat ang mailalathala sa pampublikong bahagi, at bawat transition ay naitala.'
        )}
        actions={
          <Link to="/app/reports/new" className="btn btn-primary btn-sm">
            <Plus size={13} /> {c('Generate report', 'Gumawa ng ulat')}
          </Link>
        }
      />

      <Tabs
        items={[
          { id: 'all', label: c('All', 'Lahat'), count: reports.data?.length ?? 0 },
          { id: 'InReview', label: c('In review', 'Sinusuri'), count: count('InReview') },
          { id: 'Approved', label: t('status.Approved'), count: count('Approved') },
          { id: 'Published', label: t('status.Published'), count: count('Published') },
        ]}
        active={filter}
        onChange={(id) => setFilter(id as Filter)}
      />

      {reports.isLoading && <Skeleton height={280} />}
      <DataTable
        rows={rows}
        columns={columns}
        rowKey={(row) => row.id}
        searchable
        getSearchText={(row) => `${row.type} ${row.scopeName} ${row.period} ${row.status}`}
        csvName="reports"
        pageSize={10}
        initialSort={{ key: 'generated', dir: 'desc' }}
        onRowClick={(row) => navigate(`/app/reports/${row.id}`)}
        emptyTitle={c('No report in this state', 'Walang ulat sa status na ito')}
      />

      <div className="grid-3">
        {[
          ['InReview', c('Generated, read-only, awaiting approval', 'Nagawa, read-only, hinihintay ang approval')],
          ['Approved', c('Ready to publish', 'Handa nang ilathala')],
          ['Published', c('Visible to the public', 'Nakikita ng publiko')],
        ].map(([status, note]) => (
          <div key={status} className="surface" style={{ padding: 16 }}>
            <StatusChip status={status} />
            <div className="mono" style={{ fontSize: 24, marginTop: 8 }}>
              {count(status as ReportStatus)}
            </div>
            <div className="small faint">{note}</div>
          </div>
        ))}
      </div>

      <div className="surface" style={{ padding: 18 }}>
        <div className="row" style={{ gap: 8 }}>
          <FileText size={16} className="faint" />
          <span className="label">{c('Publication rules', 'Patakaran sa publikasyon')}</span>
        </div>
        <p className="small muted" style={{ marginTop: 6 }}>
          {c(
            'In review → Approved → Published. Reports are generated into review, never edited, and a published report can only return to Approved. Every move records the actor and target in the audit log.',
            'In review → Approved → Published. Ang ulat ay napupunta sa pagsusuri, hindi kailanman ine-edit, at ang nailathalang ulat ay babalik lamang sa Approved. Ang bawat hakbang ay may actor at target sa audit log.'
          )}
        </p>
      </div>

      <Trust
        source="DENR-PENRO document register"
        date={c('Live', 'Live')}
        cadence={c('Per transition', 'Kada transition')}
      />
    </div>
  );
}
