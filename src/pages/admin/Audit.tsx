import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ScrollText } from 'lucide-react';
import { useI18n } from '@/i18n';
import { getAuditLog, getUsers } from '@/services/api/admin';
import { dateTime } from '@/lib/format';
import type { AuditEntry } from '@/types/domain';
import {
  Banner,
  Chip,
  PageHead,
  Select,
  Skeleton,
  Trust,
} from '@/components/ui/primitives';
import { DataTable, type Column } from '@/components/ui/DataTable';

export default function Audit() {
  const { t, c, language } = useI18n();
  const audit = useQuery({ queryKey: ['audit'], queryFn: getAuditLog });
  const users = useQuery({ queryKey: ['users'], queryFn: getUsers });
  const actors = users.data ?? [];
  const [actor, setActor] = useState('all');
  const [action, setAction] = useState('all');

  const actions = useMemo(
    () => [...new Set((audit.data ?? []).map((entry) => entry.action))].sort(),
    [audit.data]
  );
  const rows = useMemo(
    () =>
      (audit.data ?? []).filter(
        (entry) =>
          (actor === 'all' || entry.actorId === actor) &&
          (action === 'all' || entry.action === action)
      ),
    [audit.data, actor, action]
  );

  const columns: Column<AuditEntry>[] = [
    {
      key: 'at',
      header: t('common.time'),
      render: (row) => <span className="small faint">{dateTime(row.at, language)}</span>,
      sortValue: (row) => row.at,
    },
    {
      key: 'actor',
      header: c('Actor', 'Actor'),
      render: (row) => (
        <div>
          <div className="primary">
            {(users.data ?? []).find((u) => u.id === row.actorId)?.name ?? row.actorId}
          </div>
          <div className="small faint">
            {(users.data ?? []).find((u) => u.id === row.actorId)?.email ?? ''}
          </div>
        </div>
      ),
      sortValue: (row) => row.actorId,
    },
    {
      key: 'action',
      header: c('Action', 'Aksyon'),
      render: (row) => <span className="small">{row.action}</span>,
      sortValue: (row) => row.action,
    },
    {
      key: 'target',
      header: c('Target', 'Target'),
      render: (row) => <span className="small muted">{row.target}</span>,
    },
    {
      key: 'id',
      header: c('Record', 'Record'),
      render: (row) => <span className="mono small faint">{row.id}</span>,
    },
  ];

  return (
    <div className="page stack-24">
      <PageHead
        kicker={c('Administration', 'Administrasyon')}
        title={t('nav.audit')}
        subtitle={c(
          'Every write in the workspace records an actor, an action, a target and a timestamp. The register is append-only.',
          'Bawat write sa workspace ay may actor, aksyon, target at oras. Ang register ay append-only.'
        )}
        actions={<Chip tone="outline">{audit.data?.length ?? 0} {c('entries', 'entry')}</Chip>}
      />

      <div className="row-wrap" style={{ gap: 10 }}>
        <Select value={actor} onChange={(event) => setActor(event.target.value)} aria-label={c('Actor', 'Actor')}>
          <option value="all">{c('All actors', 'Lahat ng actor')}</option>
          {actors.map((u) => (
            <option key={u.id} value={u.id}>
              {u.name}
            </option>
          ))}
        </Select>
        <Select value={action} onChange={(event) => setAction(event.target.value)} aria-label={c('Action', 'Aksyon')}>
          <option value="all">{c('All actions', 'Lahat ng aksyon')}</option>
          {actions.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </Select>
        <span className="small faint">
          {rows.length} {c('matching entries', 'tugmang entry')}
        </span>
      </div>

      {audit.isLoading && <Skeleton height={320} />}
      <DataTable
        rows={rows}
        columns={columns}
        rowKey={(row) => row.id}
        searchable
        getSearchText={(row) => `${row.action} ${row.target} ${row.actorId} ${row.id}`}
        csvName="audit-log"
        pageSize={15}
        initialSort={{ key: 'at', dir: 'desc' }}
        emptyTitle={c('No entry matches this filter', 'Walang entry sa filter na ito')}
      />

      <div className="grid-2">
        <div className="surface" style={{ padding: 18 }}>
          <div className="row" style={{ gap: 8 }}>
            <ScrollText size={16} className="faint" />
            <span className="label">{c('What is recorded', 'Ano ang naitala')}</span>
          </div>
          <p className="small muted" style={{ marginTop: 6 }}>
            {c(
              'Sign-in, session expiry, recommendation status, weight changes, report transitions, plan approvals, project milestones and account permissions all write here.',
              'Sign-in, session expiry, status ng rekomendasyon, pagbabago ng timbang, report transition, plan approval, project milestone at account permission ay naitala dito.'
            )}
          </p>
        </div>
        <div className="surface" style={{ padding: 18 }}>
          <div className="label">{c('Retention', 'Retention')}</div>
          <p className="small muted" style={{ marginTop: 6 }}>
            {c(
              'Entries are not editable and are not removed by deactivating an account. The register is exported as CSV for records requests.',
              'Hindi nae-edit ang entry at hindi inaalis sa pag-deactivate ng account. Maaaring i-export ang register bilang CSV para sa records request.'
            )}
          </p>
        </div>
      </div>

      <Banner tone="accent">
        {c(
          'The audit log is not a monitoring feed. It exists so a decision can be reconstructed after the fact, with the same figures the actor saw.',
          'Ang audit log ay hindi monitoring feed. Ginagawa ito upang masuri ang desisyon pagkatapos, gamit ang parehong figure na nakita ng actor.'
        )}
      </Banner>

      <Trust source="Workspace audit register" date={c('Append-only', 'Append-only')} cadence={c('Per write', 'Kada write')} />
    </div>
  );
}
