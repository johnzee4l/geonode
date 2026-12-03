import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Database, RefreshCw, Settings2 } from 'lucide-react';
import { useI18n } from '@/i18n';
import { useSession } from '@/store/session';
import { useUi } from '@/store/ui';
import { getDataSources, updateDataSource } from '@/services/api/admin';
import { dateTime } from '@/lib/format';
import type { DataSource } from '@/types/domain';
import {
  Banner,
  Button,
  Chip,
  Field,
  PageHead,
  Select,
  Skeleton,
  StatusChip,
  Trust,
} from '@/components/ui/primitives';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { Dialog } from '@/components/ui/Dialog';

export default function DataSources() {
  const { t, c, language } = useI18n();
  const user = useSession((s) => s.user);
  const toast = useUi((s) => s.toast);
  const queryClient = useQueryClient();
  const sources = useQuery({ queryKey: ['data-sources'], queryFn: getDataSources });
  const [editing, setEditing] = useState<DataSource | null>(null);
  const [status, setStatus] = useState<DataSource['status']>('Operational');
  const [cadence, setCadence] = useState('');
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!user || !editing) return;
    setSaving(true);
    try {
      await updateDataSource(editing.id, { status, cadence, lastUpdate: new Date().toISOString() }, user.id);
      await queryClient.invalidateQueries({ queryKey: ['data-sources'] });
      await sources.refetch();
      toast(c('Source updated and audited.', 'Na-update ang source at naitala.'), 'success');
      setEditing(null);
    } catch {
      toast(c('The source could not be updated.', 'Hindi na-update ang source.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const refreshNow = async (source: DataSource) => {
    if (!user) return;
    await updateDataSource(source.id, { lastUpdate: new Date().toISOString(), status: 'Operational' }, user.id);
    await sources.refetch();
    toast(c('Refresh recorded.', 'Naitala ang refresh.'), 'success');
  };

  const columns: Column<DataSource>[] = [
    {
      key: 'name',
      header: c('Source', 'Source'),
      render: (row) => (
        <div>
          <div className="primary">{row.name}</div>
          <div className="small faint">{row.layer}</div>
        </div>
      ),
      sortValue: (row) => row.name,
    },
    {
      key: 'provider',
      header: c('Provider', 'Provider'),
      render: (row) => <span className="small muted">{row.source}</span>,
      sortValue: (row) => row.source,
    },
    {
      key: 'cadence',
      header: t('common.cadence'),
      render: (row) => <span className="small muted">{row.cadence}</span>,
      sortValue: (row) => row.cadence,
    },
    {
      key: 'licence',
      header: c('Licence', 'Lisensya'),
      render: (row) => <Chip tone="outline">{row.licence}</Chip>,
      sortValue: (row) => row.licence,
    },
    {
      key: 'last',
      header: c('Last update', 'Huling update'),
      render: (row) => <span className="small faint">{dateTime(row.lastUpdate, language)}</span>,
      sortValue: (row) => row.lastUpdate,
    },
    {
      key: 'status',
      header: t('common.status'),
      render: (row) => <StatusChip status={row.status} />,
      sortValue: (row) => row.status,
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (row) => (
        <div className="row" style={{ gap: 4, justifyContent: 'flex-end' }}>
          <Button
            size="sm"
            variant="ghost"
            icon={<RefreshCw size={12} />}
            onClick={(event) => {
              event.stopPropagation();
              void refreshNow(row);
            }}
          >
            {c('Refresh', 'I-refresh')}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            icon={<Settings2 size={12} />}
            onClick={(event) => {
              event.stopPropagation();
              setEditing(row);
              setStatus(row.status);
              setCadence(row.cadence);
            }}
          >
            {c('Edit', 'I-edit')}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="page stack-24">
      <PageHead
        kicker={c('Administration', 'Administrasyon')}
        title={t('nav.dataSources')}
        subtitle={c(
          'The thirteen feeds behind the assessment. Status and cadence are operational metadata; they do not alter the seeded observations.',
          'Ang labintatlong feed sa likod ng pagtatasa. Ang status at cadence ay operational metadata; hindi nito binabago ang obserbasyon.'
        )}
        actions={<Chip tone="outline">{sources.data?.length ?? 0} {c('sources', 'source')}</Chip>}
      />

      {sources.isLoading && <Skeleton height={300} />}
      <DataTable
        rows={sources.data ?? []}
        columns={columns}
        rowKey={(row) => row.id}
        searchable
        getSearchText={(row) => `${row.name} ${row.layer} ${row.source} ${row.licence}`}
        csvName="data-sources"
        pageSize={13}
        initialSort={{ key: 'name', dir: 'asc' }}
        emptyTitle={c('No data source configured', 'Walang data source')}
      />

      <div className="grid-2">
        <div className="surface" style={{ padding: 18 }}>
          <div className="row" style={{ gap: 8 }}>
            <Database size={16} className="faint" />
            <span className="label">{c('Source health', 'Kalusugan ng source')}</span>
          </div>
          <div className="row-wrap" style={{ marginTop: 10, gap: 16 }}>
            {['Operational', 'Degraded', 'Scheduled'].map((state) => (
              <div key={state}>
                <div className="mono" style={{ fontSize: 20 }}>
                  {(sources.data ?? []).filter((s) => s.status === state).length}
                </div>
                <StatusChip status={state} />
              </div>
            ))}
          </div>
        </div>
        <Banner tone="warn">
          {c(
            'Marking a source refreshed records the time and actor in the audit log. It does not fabricate new observations.',
            'Ang pagmarka ng source na refreshed ay nagtatala ng oras at actor sa audit log. Hindi ito gumagawa ng bagong obserbasyon.'
          )}
        </Banner>
      </div>

      <Trust source="Workspace data registry" date={c('Live', 'Live')} cadence={c('Per change', 'Kada pagbabago')} />

      <Dialog
        open={!!editing}
        onClose={() => setEditing(null)}
        title={c('Edit data source', 'I-edit ang data source')}
        description={editing?.name}
        actions={
          <>
            <Button variant="ghost" onClick={() => setEditing(null)}>
              {t('common.cancel')}
            </Button>
            <Button variant="primary" loading={saving} onClick={() => void save()}>
              {t('common.save')}
            </Button>
          </>
        }
      >
        <div className="stack">
          <Field label={t('common.status')} htmlFor="source-status">
            <Select
              id="source-status"
              value={status}
              onChange={(event) => setStatus(event.target.value as DataSource['status'])}
            >
              <option>Operational</option>
              <option>Degraded</option>
              <option>Scheduled</option>
            </Select>
          </Field>
          <Field label={t('common.cadence')} htmlFor="source-cadence">
            <Select id="source-cadence" value={cadence} onChange={(event) => setCadence(event.target.value)}>
              <option>Daily</option>
              <option>Weekly</option>
              <option>Monthly</option>
              <option>Seasonal</option>
              <option>Annual</option>
              <option>As available</option>
            </Select>
          </Field>
          <div className="small faint">
            {editing && `${c('Provider', 'Provider')}: ${editing.source} · ${c('Licence', 'Lisensya')}: ${editing.licence}`}
          </div>
        </div>
      </Dialog>
    </div>
  );
}
