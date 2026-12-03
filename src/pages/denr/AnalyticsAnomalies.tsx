import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Activity, Check, X } from 'lucide-react';
import { useI18n } from '@/i18n';
import { useSession } from '@/store/session';
import { useUi } from '@/store/ui';
import {
  acknowledgeAnomaly,
  dismissAnomaly,
  getAnomalies,
  getIndicators,
  getSeasonalBaseline,
} from '@/services/api/indicators';
import { UNITS } from '@/data/seed/geo';
import { monthShort } from '@/lib/format';
import type { Anomaly } from '@/types/domain';
import {
  Banner,
  Button,
  Chip,
  PageHead,
  Select,
  Skeleton,
  StatusChip,
  Trust,
} from '@/components/ui/primitives';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { LineTrend } from '@/components/ui/charts';
import { INDICATOR_LABEL } from '@/services/engine/anomalies';

export default function Anomalies() {
  const { t, c, language } = useI18n();
  const user = useSession((s) => s.user);
  const toast = useUi((s) => s.toast);
  const anomalies = useQuery({ queryKey: ['anomalies'], queryFn: getAnomalies });
  const [severity, setSeverity] = useState('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = (anomalies.data ?? []).find((a) => a.id === selectedId) ?? null;
  const indicators = useQuery({
    queryKey: ['indicators', selected?.unitId],
    queryFn: () => getIndicators(selected!.unitId),
    enabled: !!selected,
  });
  const baseline = useQuery({
    queryKey: ['baseline', selected?.unitId],
    queryFn: () => getSeasonalBaseline(selected!.unitId),
    enabled: !!selected,
  });

  const rows = (anomalies.data ?? []).filter(
    (a) => severity === 'all' || a.severity === severity
  );

  const act = async (id: string, kind: 'ack' | 'dismiss') => {
    if (!user) return;
    if (kind === 'ack') await acknowledgeAnomaly(id, user.id);
    else await dismissAnomaly(id, user.id);
    await anomalies.refetch();
    toast(
      kind === 'ack'
        ? c('Anomaly acknowledged.', 'Kinilala ang anomaly.')
        : c('Anomaly dismissed.', 'Na-dismiss ang anomaly.'),
      'success'
    );
  };

  const columns: Column<Anomaly>[] = [
    {
      key: 'severity',
      header: t('common.severity'),
      render: (row) => <StatusChip status={row.severity} />,
      sortValue: (row) => ['Severe', 'Elevated', 'Watch'].indexOf(row.severity),
    },
    {
      key: 'unit',
      header: c('Sub-watershed', 'Sub-watershed'),
      render: (row) => UNITS.find((u) => u.id === row.unitId)?.name ?? row.unitId,
      sortValue: (row) => row.unitId,
    },
    {
      key: 'indicator',
      header: c('Indicator', 'Indicator'),
      render: (row) => INDICATOR_LABEL[row.indicator] ?? row.indicator,
      sortValue: (row) => row.indicator,
    },
    {
      key: 'period',
      header: c('Period', 'Panahon'),
      render: (row) => <span className="small muted">{monthShort(row.period, language)}</span>,
      sortValue: (row) => row.period,
    },
    {
      key: 'z',
      header: 'z',
      align: 'right',
      render: (row) => <span className="mono">{row.z}</span>,
      sortValue: (row) => row.z,
    },
    {
      key: 'state',
      header: t('common.status'),
      render: (row) =>
        row.acknowledged ? (
          <Chip tone="accent">{c('Acknowledged', 'Kinilala')}</Chip>
        ) : (
          <Chip tone="outline">{c('New', 'Bago')}</Chip>
        ),
      sortValue: (row) => (row.acknowledged ? 1 : 0),
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (row) => (
        <div className="row" style={{ gap: 2, justifyContent: 'flex-end' }} onClick={(event) => event.stopPropagation()}>
          <button
            type="button"
            className="icon-btn"
            aria-label={c('Acknowledge', 'Kilalanin')}
            title={c('Acknowledge', 'Kilalanin')}
            onClick={() => void act(row.id, 'ack')}
          >
            <Check size={14} />
          </button>
          <button
            type="button"
            className="icon-btn"
            aria-label={c('Dismiss', 'I-dismiss')}
            title={c('Dismiss', 'I-dismiss')}
            onClick={() => void act(row.id, 'dismiss')}
          >
            <X size={14} />
          </button>
        </div>
      ),
    },
  ];

  const metricKey =
    selected?.indicator === 'rainfallMm'
      ? 'rainfallMm'
      : selected?.indicator === 'mndwi'
        ? 'mndwi'
        : selected?.indicator === 'ndmi'
          ? 'ndmi'
          : 'ndvi';
  const base = baseline.data?.[
    metricKey === 'rainfallMm' ? 'rainfall' : metricKey === 'mndwi' ? 'water' : (metricKey as 'ndvi' | 'ndmi')
  ];
  const chart = (base ?? []).slice(-24).map((row) => ({
    month: monthShort(row.month, language),
    value: row.value,
    baseline: row.baseline,
  }));

  return (
    <div className="page stack-24">
      <PageHead
        kicker={t('nav.analysis')}
        title={t('nav.anomalies')}
        subtitle={c(
          'Indicators outside their seasonal band, ranked by severity. Acknowledging or dismissing writes to the audit log.',
          'Mga indicator na labas sa seasonal band, niraranggo ayon sa tindi. Ang pagkilala o pag-dismiss ay naitala sa audit log.'
        )}
        actions={
          <Select value={severity} onChange={(event) => setSeverity(event.target.value)} aria-label={t('common.severity')}>
            <option value="all">{c('All severities', 'Lahat ng tindi')}</option>
            <option value="Severe">{c('Severe', 'Matindi')}</option>
            <option value="Elevated">{c('Elevated', 'Mataas')}</option>
            <option value="Watch">{c('Watch', 'Bantayan')}</option>
          </Select>
        }
      />

      <div className="grid-4">
        {['Severe', 'Elevated', 'Watch'].map((level) => (
          <div key={level} className="surface" style={{ padding: 16 }}>
            <div className="label">{t(`status.${level}` as never, level)}</div>
            <div className="mono" style={{ fontSize: 26, marginTop: 4 }}>
              {(anomalies.data ?? []).filter((a) => a.severity === level).length}
            </div>
            <div className="small faint">
              {(anomalies.data ?? []).filter((a) => a.severity === level && !a.acknowledged).length}{' '}
              {c('new', 'bago')}
            </div>
          </div>
        ))}
        <div className="surface" style={{ padding: 16 }}>
          <div className="label">{c('Total flagged', 'Kabuuang na-flag')}</div>
          <div className="mono" style={{ fontSize: 26, marginTop: 4 }}>
            {(anomalies.data ?? []).length}
          </div>
          <div className="small faint">{c('across 36 months', 'sa 36 na buwan')}</div>
        </div>
      </div>

      {anomalies.isLoading && <Skeleton height={240} />}
      <DataTable
        rows={rows}
        columns={columns}
        rowKey={(row) => row.id}
        searchable
        getSearchText={(row) =>
          `${UNITS.find((u) => u.id === row.unitId)?.name ?? ''} ${row.indicator} ${row.severity}`
        }
        csvName="anomalies"
        pageSize={12}
        onRowClick={(row) => setSelectedId(row.id)}
        initialSort={{ key: 'severity', dir: 'asc' }}
        emptyTitle={c('No anomaly matches this filter', 'Walang anomaly sa filter na ito')}
      />

      {selected && (
        <section className="surface" style={{ padding: 20 }}>
          <div className="between">
            <div>
              <div className="section-title" style={{ marginBottom: 2 }}>
                <h2>
                  {UNITS.find((u) => u.id === selected.unitId)?.name} ·{' '}
                  {INDICATOR_LABEL[selected.indicator] ?? selected.indicator}
                </h2>
              </div>
              <div className="small faint">
                {monthShort(selected.period, language)} · z = {selected.z} ·{' '}
                {selected.acknowledged ? c('acknowledged', 'kinilala') : c('new', 'bago')}
              </div>
            </div>
            <div className="row" style={{ gap: 8 }}>
              <StatusChip status={selected.severity} />
              <Button size="sm" variant="ghost" onClick={() => setSelectedId(null)}>
                {t('common.close')}
              </Button>
            </div>
          </div>
          {indicators.isLoading && <Skeleton height={200} />}
          {chart.length > 0 && (
            <LineTrend
              data={chart}
              xKey="month"
              height={240}
              series={[
                { key: 'value', label: c('Observed', 'Naobserbahan') },
                { key: 'baseline', label: c('Seasonal baseline', 'Seasonal baseline'), dashed: true },
              ]}
            />
          )}
          <Banner tone="accent">
            {c(
              'The baseline is the same calendar month across the record, not a rolling average. A gap between the lines is a seasonal deviation, not a forecast.',
              'Ang baseline ay parehong buwan sa buong record, hindi rolling average. Ang agwat ng mga linya ay seasonal deviation, hindi forecast.'
            )}
          </Banner>
        </section>
      )}

      <div className="grid-2">
        <div className="surface" style={{ padding: 18 }}>
          <div className="row" style={{ gap: 8 }}>
            <Activity size={16} className="faint" />
            <span className="label">{c('Method', 'Paraan')}</span>
          </div>
          <p className="small muted" style={{ marginTop: 6 }}>
            {c(
              'A z-score compares the month against the same calendar month in earlier years. Severe is beyond 1.5 standard deviations from that seasonal mean; Elevated beyond 1.0; Watch beyond 0.75.',
              'Ang z-score ay naghahambing ng buwan sa parehong buwan ng mga nakaraang taon. Severe ay lampas 1.5 standard deviations; Elevated lampas 1.0; Watch lampas 0.75.'
            )}
          </p>
        </div>
        <div className="surface" style={{ padding: 18 }}>
          <div className="label">{c('Dismissal rules', 'Patakaran sa pag-dismiss')}</div>
          <p className="small muted" style={{ marginTop: 6 }}>
            {c(
              'Dismissed anomalies are removed from the operational feed but remain in the audit history. Review notes are kept for every action.',
              'Ang na-dismiss na anomaly ay inaalis sa operational feed ngunit nananatili sa audit history. Naka-save ang review note sa bawat aksyon.'
            )}
          </p>
        </div>
      </div>

      <Trust
        source="CHIRPS · Sentinel-2 · ERA5-Land"
        date={monthShort('2026-11', language)}
        resolution={c('Seasonal z-score', 'Seasonal z-score')}
        confidence={c('Screening signal', 'Screening signal')}
      />
    </div>
  );
}
