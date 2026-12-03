import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowUpRight, Layers } from 'lucide-react';
import { useI18n } from '@/i18n';
import { getLatestWsvi } from '@/services/api/wsvi';
import { getTrends } from '@/services/api/indicators';
import { UNITS, MUNICIPALITY_BY_ID } from '@/data/seed/geo';
import { monthShort } from '@/lib/format';
import { Chip, PageHead, Skeleton, StatusChip, Tabs } from '@/components/ui/primitives';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { Sparkline } from '@/components/ui/charts';
import { MapCanvas } from '@/components/map/MapCanvas';

interface UnitRow {
  id: string;
  name: string;
  municipalities: string;
  score: number;
  klass: string;
  trend: string;
  significance: string;
  areaKm2: number;
  topDriver: string;
  history: number[];
}

const TREND_LABEL: Record<string, string> = {
  rising: 'Rising',
  declining: 'Declining',
  stable: 'Stable',
};

export default function Watersheds() {
  const { t, c } = useI18n();
  const navigate = useNavigate();
  const [view, setView] = useState<'table' | 'map'>('table');
  const latest = useQuery({ queryKey: ['latest-wsvi'], queryFn: getLatestWsvi });
  const trends = useQuery({ queryKey: ['trends'], queryFn: getTrends });

  const rows: UnitRow[] = useMemo(() => {
    if (!latest.data) return [];
    return UNITS.map((unit) => {
      const result = latest.data.byUnit[unit.id];
      const trend = trends.data?.find((x) => x.unitId === unit.id);
      return {
        id: unit.id,
        name: unit.name,
        municipalities: unit.municipalityIds
          .map((id) => MUNICIPALITY_BY_ID[id]?.name ?? id)
          .join(', '),
        score: result?.score ?? 0,
        klass: result?.class ?? 'Low',
        trend: trend?.wsviTrend.direction ?? 'stable',
        significance: trend?.wsviTrend.significance ?? 'Low',
        areaKm2: unit.areaKm2,
        topDriver: result?.drivers[0]?.key ?? '',
        history: [],
      };
    });
  }, [latest.data, trends.data]);

  const columns: Column<UnitRow>[] = [
    {
      key: 'name',
      header: c('Sub-watershed', 'Sub-watershed'),
      render: (row) => (
        <div>
          <div className="primary">{row.name}</div>
          <div className="small faint">
            {row.municipalities} · {row.areaKm2} km²
          </div>
        </div>
      ),
      sortValue: (row) => row.name,
    },
    {
      key: 'score',
      header: c('WSVI', 'WSVI'),
      align: 'right',
      render: (row) => <span className="mono">{row.score.toFixed(1)}</span>,
      sortValue: (row) => row.score,
    },
    {
      key: 'class',
      header: c('Class', 'Kategorya'),
      render: (row) => <StatusChip status={row.klass} />,
      sortValue: (row) => row.score,
    },
    {
      key: 'trend',
      header: c('Trend', 'Takbo'),
      render: (row) => (
        <span className={`delta ${row.trend === 'rising' ? 'down' : row.trend === 'declining' ? 'up' : 'flat'}`}>
          {row.trend === 'rising' ? '▲' : row.trend === 'declining' ? '▼' : '—'} {TREND_LABEL[row.trend]}
        </span>
      ),
      sortValue: (row) => row.trend,
    },
    {
      key: 'confidence',
      header: c('Significance', 'Kahalagahan'),
      render: (row) => <span className="small muted">{row.significance}</span>,
      sortValue: (row) => row.significance,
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
        kicker={t('nav.analysis')}
        title={t('nav.watersheds')}
        subtitle={c(
          'Eleven assessed sub-watersheds with monthly vulnerability, trend direction and significance.',
          'Labing-isang sinuring sub-watershed na may buwanang kahinaan, takbo at kahalagahan.'
        )}
        actions={
          <>
            <Chip tone="outline">{latest.data ? monthShort(latest.data.month) : ''}</Chip>
            <Tabs
              items={[
                { id: 'table', label: c('Table', 'Talahanayan') },
                { id: 'map', label: c('Map', 'Mapa') },
              ]}
              active={view}
              onChange={(id) => setView(id as 'table' | 'map')}
            />
          </>
        }
      />

      {view === 'map' && (
        <div className="surface" style={{ padding: 8, height: 460 }}>
          <div style={{ height: '100%' }}>
            <MapCanvas
              mode="denr"
              className="embedded"
              showRail={false}
              showLegend={false}
              showScrubber={false}
              showInspector={false}
            />
          </div>
        </div>
      )}

      {latest.isLoading && <Skeleton height={280} />}

      <DataTable
        rows={rows}
        columns={columns}
        rowKey={(row) => row.id}
        searchable
        getSearchText={(row) => `${row.name} ${row.municipalities} ${row.klass}`}
        onRowClick={(row) => navigate(`/app/watersheds/${row.id}`)}
        initialSort={{ key: 'score', dir: 'desc' }}
        csvName="sub-watersheds"
        pageSize={11}
        emptyTitle={c('No sub-watershed in this view', 'Walang sub-watershed sa view na ito')}
      />

      <div className="grid-2">
        <div className="surface" style={{ padding: 18 }}>
          <div className="row" style={{ gap: 8 }}>
            <Layers size={16} className="faint" />
            <span className="label">{c('Reading the table', 'Pagbasa ng talahanayan')}</span>
          </div>
          <p className="small muted" style={{ marginTop: 6 }}>
            {c(
              'WSVI rises with hazard, sensitivity and exposure. Trend is the direction of the last twelve monthly scores; significance is the fit of that trend, not its size.',
              'Tumataas ang WSVI sa hazard, sensitivity at exposure. Ang trend ay direksyon ng huling labindalawang buwanang iskor; ang significance ay fit ng trend, hindi ang laki nito.'
            )}
          </p>
        </div>
        <div className="surface" style={{ padding: 18 }}>
          <div className="row" style={{ gap: 8 }}>
            <Layers size={16} className="faint" />
            <span className="label">{c('Class distribution', 'Distribusyon ng kategorya')}</span>
          </div>
          <div className="row" style={{ gap: 16, marginTop: 8 }}>
            {['Low', 'Moderate', 'High', 'Critical'].map((klass) => (
              <div key={klass}>
                <div className="mono" style={{ fontSize: 20 }}>
                  {rows.filter((r) => r.klass === klass).length}
                </div>
                <div className="small faint">{t(`status.${klass}` as never, klass)}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
